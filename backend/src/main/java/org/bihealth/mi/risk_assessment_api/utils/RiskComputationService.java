package org.bihealth.mi.risk_assessment_api.utils;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.enums.IncompleteReason;
import org.bihealth.mi.risk_assessment_api.enums.RatioState;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;
import org.bihealth.mi.risk_assessment_api.model.configuration.*;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Answer;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.DATASET_PHASE;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.IMPACT_CATEGORY;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.RECIPIENT_PHASE;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.UNKNOWN_BAND;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.bandLabel;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.isInPhase;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.isUsableProbability;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.normalizeKey;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.normalizedConditions;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.sortedBands;

/**
 * Core risk engine for the REA anonymization recommendation.
 *
 * <p>The engine deliberately separates the calculation into three concepts:</p>
 *
 * <p>1. Dataset impact, represented by the IMPACT category. This decides T, the
 * acceptable re-identification threshold for the dataset.</p>
 *
 * <p>2. Release context. For a non-public release, the LIKELIHOOD and CONTROLS
 * categories decide P_attack through the configured risk matrix. For public and
 * semi-public releases, P_attack is always 1.0 and recipient answers are
 * ignored.</p>
 *
 * <p>3. Final recommended anonymization threshold:
 * R_anonymization = min(1.0, T / P_attack).</p>
 *
 * <p>T, P_attack, and R_anonymization are fractions greater than 0 and at most 1.
 * P_attack is a questionnaire-based estimate of a deliberate insider attack. It
 * does not cover inadvertent recognition or data breaches. The result is an upper
 * limit for the risk that may remain in the anonymized data, not a measurement of
 * the actual risk.</p>
 *
 * <p>The formula is intentionally kept here. Variation in results must come from
 * correct question scoring, category banding, threshold mapping, and risk-matrix
 * configuration rather than hard-coded final values. Missing or invalid inputs
 * lead to an incomplete result and are never replaced by default numbers.</p>
 */
@Service
public class RiskComputationService {

    // Attack probability if REA cannot assume that recipient safeguards apply.
    private static final double FIXED_ATTACK_PROBABILITY = 1.0;

    // Decimal places kept for T and P_attack. This removes binary noise such as
    // 0.07999999999999999, which could otherwise move k across an integer boundary.
    private static final int INPUT_SCALE = 12;

    // Bands are configured on a normalized scale from 0 to 100.
    private static final double HIGHEST_NORMALIZED_SCORE = 100.0;

    /**
     * Calculates the recommended anonymization threshold for one data-sharing activity.
     *
     * <p>The caller passes the combined dataset and recipient answers, plus the two
     * configurations used to create those assessments. Dataset configuration is used
     * to resolve the IMPACT threshold T. Recipient configuration is used to resolve
     * the context-risk matrix value P_attack.</p>
     *
     * @param answers all answers from the dataset assessment and recipient assessment
     * @param datasetConfigVersion configuration version that owns the dataset IMPACT thresholds;
     *                             null if there is no dataset assessment
     * @param recipientConfigVersion configuration version that owns the recipient risk matrix;
     *                               null if there is no recipient assessment
     * @param manualThreshold optional override for T; if null, T is derived from IMPACT
     * @param releaseModel release model; null if it was never recorded
     * @param attributeRatingsMissing true if columns of the dataset still have to be rated.
     *                                The ratings do not influence the values, but without them
     *                                the assessment is not complete.
     * @return result object containing final threshold, context risk, bands, and diagnostics;
     *         it lists the reasons instead of a final threshold if inputs are missing or invalid
     */
    public GenericCalculationResult calculateTotalRisk(
            List<Answer> answers,
            ConfigurationVersion datasetConfigVersion,
            ConfigurationVersion recipientConfigVersion,
            Double manualThreshold,
            ReleaseModel releaseModel,
            boolean attributeRatingsMissing
    ) {
        // STEP 0: Classify every category that is relevant for the release model.
        Map<String, CategoryResult> categories = classifyCategories(selectUsedAnswers(answers, releaseModel));
        Set<IncompleteReason> incompleteReasons = new LinkedHashSet<>(findAssessmentProblems(
                answers, categories, datasetConfigVersion, recipientConfigVersion, releaseModel));
        if (attributeRatingsMissing) {
            incompleteReasons.add(IncompleteReason.ATTRIBUTE_RATINGS_MISSING);
        }

        /*
         * STEP 1: Resolve T, the acceptable re-identification threshold.
         *
         * The IMPACT category is the only category allowed to choose T. For example,
         * IMPACT=LOW may map to T=0.09, while IMPACT=HIGH may map to T=0.05.
         * A manual threshold can override the configured lookup when explicitly passed.
         */
        String impactBand = effectiveBandLabel(categories.get(IMPACT_CATEGORY));
        ParameterLookup configuredThreshold = lookUpThreshold(datasetConfigVersion, impactBand);
        Double threshold = manualThreshold != null ? manualThreshold : configuredThreshold.getValue();

        if (manualThreshold != null && !isUsableProbability(manualThreshold)) {
            incompleteReasons.add(IncompleteReason.MANUAL_THRESHOLD_INVALID);
        } else if (UNKNOWN_BAND.equals(impactBand)) {
            // Without an impact classification, a manual threshold has no basis either.
            // A missing dataset assessment is already reported by findAssessmentProblems.
            if (datasetConfigVersion != null) {
                incompleteReasons.add(IncompleteReason.IMPACT_CLASSIFICATION_MISSING);
            }
        } else if (manualThreshold == null && configuredThreshold.getProblem() != null) {
            incompleteReasons.add(configuredThreshold.getProblem());
        }

        /*
         * STEP 2: Resolve P_attack, called contextRisk in the code.
         *
         * The release model decides whether recipient safeguards may lower it. For
         * non-public releases, the configured risk matrix maps category band
         * combinations to an attack probability. For example:
         *   CONTROLS=HIGH + LIKELIHOOD=LOW  -> low P_attack
         *   CONTROLS=LOW  + LIKELIHOOD=HIGH -> high P_attack
         */
        ParameterLookup attackProbability = resolveAttackProbability(releaseModel, recipientConfigVersion, categories);
        if (attackProbability.getProblem() != null) {
            incompleteReasons.add(attackProbability.getProblem());
        }

        /*
         * STEP 3: Apply the R_anonymization formula:
         *
         * R_anonymization = min(1.0, T / P_attack)
         *
         * A smaller context risk means a more trusted/controlled recipient context
         * and can permit a higher anonymization threshold. A larger context risk
         * means stronger anonymization is recommended.
         */
        AnonymizationThreshold anonymizationThreshold = incompleteReasons.isEmpty()
                ? calculateAnonymizationThreshold(threshold, attackProbability.getValue())
                : null;

        // Final qualitative classification maps directly to the strict Dataset Impact band
        return new GenericCalculationResult(
                anonymizationThreshold,
                impactBand,
                attackProbability.getValue(),
                attackProbability.getConditions(),
                categories.values().stream().anyMatch(CategoryResult::isHighRiskTriggered),
                categories,
                configuredThreshold.getValue(),
                threshold,
                manualThreshold != null,
                List.copyOf(incompleteReasons)
        );
    }

    /**
     * Tells whether P_attack is fixed at 1.0 for a release model.
     *
     * <p>Anyone can access a public release, so an attack attempt is assumed to
     * occur. Semi-public releases can require registration or terms of use, but the
     * questionnaire does not assess such conditions. REA therefore applies the same
     * value to them as a conservative policy and never treats them like a controlled
     * non-public release.</p>
     */
    public boolean usesFixedAttackProbability(ReleaseModel releaseModel) {
        return releaseModel == ReleaseModel.PUBLIC || releaseModel == ReleaseModel.SEMI_PUBLIC;
    }

    /**
     * Applies R_anonymization = min(1.0, T / P_attack) to one pair of inputs.
     *
     * <p>The calculation uses decimal arithmetic. Both inputs are rounded to
     * INPUT_SCALE decimal places, which only removes binary noise; the result is not
     * rounded.</p>
     *
     * <p>The equivalent k is ceil(1 / R_anonymization), i.e. the smallest group size
     * whose maximum individual risk 1/k stays within the threshold. It follows the
     * exact inequality, whereas published guidance often quotes rounded cell sizes.</p>
     *
     * @param threshold overall risk threshold T, greater than 0 and at most 1
     * @param attackProbability P_attack, greater than 0 and at most 1
     * @return the calculated threshold, or null if either input is missing or invalid
     */
    public AnonymizationThreshold calculateAnonymizationThreshold(Double threshold, Double attackProbability) {
        if (!isUsableProbability(threshold) || !isUsableProbability(attackProbability)) {
            return null;
        }

        BigDecimal t = toDecimal(threshold);
        BigDecimal p = toDecimal(attackProbability);
        BigDecimal uncappedRatio = t.divide(p, MathContext.DECIMAL128);

        // 1 / min(1, T / P) equals max(1, P / T), which avoids a second rounding step.
        long equivalentK = Math.max(1L, p.divide(t, 0, RoundingMode.CEILING).longValueExact());

        return new AnonymizationThreshold(
                uncappedRatio.min(BigDecimal.ONE).stripTrailingZeros(),
                uncappedRatio,
                compareRatioToOne(t, p),
                equivalentK
        );
    }

    /**
     * Looks up T in the dataset configuration's re-identification threshold table.
     *
     * <p>The lookup key is the matched IMPACT band label. A missing or contradictory
     * entry is reported as a problem so that no value has to be guessed.</p>
     */
    public ParameterLookup lookUpThreshold(ConfigurationVersion datasetConfigVersion, String impactBandLabel) {
        if (datasetConfigVersion == null) {
            return ParameterLookup.failed(IncompleteReason.DATASET_ASSESSMENT_MISSING);
        }

        List<Double> values = datasetConfigVersion.getReidThresholds().stream()
                .filter(threshold -> normalizeKey(threshold.getRiskClassification()).equals(normalizeKey(impactBandLabel)))
                .map(ReidentificationThreshold::getThresholdValue)
                .distinct()
                .toList();
        if (values.isEmpty()) {
            return ParameterLookup.failed(IncompleteReason.RISK_THRESHOLD_MISSING);
        }
        if (values.size() > 1) {
            return ParameterLookup.failed(IncompleteReason.RISK_THRESHOLD_DUPLICATED);
        }
        return isUsableProbability(values.get(0))
                ? ParameterLookup.found(values.get(0), null)
                : ParameterLookup.failed(IncompleteReason.RISK_THRESHOLD_INVALID);
    }

    /**
     * Looks up P_attack in the context-risk matrix.
     *
     * <p>A row may name only some of the categories, so several rows can match. The
     * first one decides. Only rows with the same conditions must agree on the value,
     * because any choice between them would be a guess.</p>
     *
     * @param bandLabels classified band label for each category code
     */
    public ParameterLookup lookUpAttackProbability(
            ConfigurationVersion recipientConfigVersion,
            Map<String, String> bandLabels
    ) {
        Map<String, String> labelsByCategory = new HashMap<>();
        bandLabels.forEach((code, label) -> labelsByCategory.put(normalizeKey(code), normalizeKey(label)));

        List<RiskMatrix> matchingRows = recipientConfigVersion.getRiskMatrices().stream()
                .filter(row -> matchesMatrix(row, labelsByCategory))
                .toList();
        if (matchingRows.isEmpty()) {
            return ParameterLookup.failed(IncompleteReason.ATTACK_PROBABILITY_MISSING);
        }

        RiskMatrix firstRow = matchingRows.get(0);
        boolean contradictory = matchingRows.stream()
                .filter(row -> normalizedConditions(row).equals(normalizedConditions(firstRow)))
                .anyMatch(row -> !Objects.equals(row.getContextRisk(), firstRow.getContextRisk()));
        if (contradictory) {
            return ParameterLookup.failed(IncompleteReason.ATTACK_PROBABILITY_DUPLICATED);
        }
        return isUsableProbability(firstRow.getContextRisk())
                ? ParameterLookup.found(firstRow.getContextRisk(), firstRow.getConditions())
                : ParameterLookup.failed(IncompleteReason.ATTACK_PROBABILITY_INVALID);
    }

    /**
     * Checks whether required questions of one assessment phase have no answer.
     *
     * <p>Unanswered questions would silently drop out of the score and could hide a
     * high-risk trigger. Conditional questions are skipped because they may
     * legitimately stay unanswered.</p>
     */
    private boolean hasUnansweredRequiredQuestions(ConfigurationVersion version, String phase, List<Answer> answers) {
        if (version == null || version.getQuestions() == null) {
            return false;
        }

        Set<Long> answeredQuestionIds = answers.stream()
                .filter(a -> a.getQuestion() != null && a.getSelectedOption() != null)
                .map(a -> a.getQuestion().getId())
                .collect(Collectors.toSet());

        return RiskModelRules.hasUnansweredRequiredQuestions(version, phase, answeredQuestionIds);
    }

    /**
     * Leaves out the recipient answers if the release model fixes P_attack, because they
     * must not reduce the context risk. No later step of the calculation sees them.
     */
    private List<Answer> selectUsedAnswers(List<Answer> answers, ReleaseModel releaseModel) {
        boolean ignoreRecipient = usesFixedAttackProbability(releaseModel);
        return answers.stream()
                .filter(answer -> !ignoreRecipient || !isRecipientAnswer(answer))
                .toList();
    }

    private boolean isRecipientAnswer(Answer answer) {
        return hasCategory(answer) && isInPhase(answer.getQuestion().getCategory(), RECIPIENT_PHASE);
    }

    private boolean hasCategory(Answer answer) {
        return answer.getQuestion() != null && answer.getQuestion().getCategory() != null;
    }

    /**
     * Groups the answers by risk category and classifies each category.
     *
     * <p>Examples:</p>
     * <ul>
     *   <li>IMPACT answers describe how sensitive or identifying the dataset is.</li>
     *   <li>LIKELIHOOD answers describe recipient motivation/opportunity.</li>
     *   <li>CONTROLS answers describe contractual, technical, and organizational safeguards.</li>
     * </ul>
     *
     * <p>Answers without a question/category are ignored because they cannot
     * contribute to a configured band.</p>
     *
     * <p>The release model does not matter here. The calculation only passes the answers
     * that it may use, while reports also describe a recipient that it does not use.</p>
     */
    public Map<String, CategoryResult> classifyCategories(List<Answer> answers) {
        Map<String, List<Answer>> answersByCategory = answers.stream()
                .filter(this::hasCategory)
                .collect(Collectors.groupingBy(answer -> normalizeKey(answer.getQuestion().getCategoryCode())));

        Map<String, CategoryResult> categories = new HashMap<>();
        answersByCategory.forEach((code, categoryAnswers) -> categories.put(code, classifyCategory(categoryAnswers)));
        return categories;
    }

    /**
     * Determines the band of one category from its answers.
     *
     * <p>The normalized score decides the band unless an answer activates a high-risk
     * trigger. A trigger replaces only the band of its own category; it does not set
     * P_attack or the final result directly. Both bands are kept so that the
     * override stays visible.</p>
     */
    private CategoryResult classifyCategory(List<Answer> answers) {
        RiskCategory category = answers.get(0).getQuestion().getCategory();
        // The database returns answers in no particular order, reports list them like
        // the questionnaire.
        List<Answer> triggeringAnswers = answers.stream()
                .filter(answer -> answer.getSelectedOption() != null && answer.getSelectedOption().isHighRiskTrigger())
                .sorted(Comparator
                        .comparingInt((Answer answer) -> answer.getQuestion().getDisplayOrder())
                        .thenComparing(answer -> answer.getQuestion().getId(),
                                Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        double rawScore = calculateRawScore(answers);
        double maximumScore = calculateMaxPossibleScore(answers);
        double normalizedScore = normalizeScore(rawScore, maximumScore);
        RiskBand scoreBand = matchBand(normalizedScore, category);
        RiskBand effectiveBand = triggeringAnswers.isEmpty() ? scoreBand : selectHighRiskTriggerBand(category);

        return new CategoryResult(
                category,
                rawScore,
                maximumScore,
                normalizedScore,
                scoreBand,
                effectiveBand,
                countAnswers(answers, "POSITIVE"),
                countAnswers(answers, "NEUTRAL"),
                countAnswers(answers, "NEGATIVE"),
                triggeringAnswers
        );
    }

    /**
     * Category raw score = sum(question weight * selected option score).
     */
    private double calculateRawScore(List<Answer> answers) {
        return answers.stream()
                .filter(answer -> answer.getSelectedOption() != null)
                .mapToDouble(this::weightedScore)
                .sum();
    }

    /**
     * Calculates the denominator used for category normalization.
     *
     * <p>Each question can have a different weight and option scale. This method
     * computes the maximum score the answered questions could have produced, so the
     * category raw score can be converted into a comparable 0-100 percentage.</p>
     */
    private double calculateMaxPossibleScore(List<Answer> answers) {
        return answers.stream()
                .filter(answer -> answer.getQuestion().getOptions() != null)
                .mapToDouble(answer -> maximumWeightedScore(answer.getQuestion()))
                .sum();
    }

    /**
     * Weighted score of one answer = question weight * selected option score.
     *
     * <p>Results list this value for every question. They use the same method as the
     * calculation, so the listed values always add up to the category raw score.</p>
     */
    public double weightedScore(Answer answer) {
        return answer.getQuestion().getWeight() * answer.getSelectedOption().getScore();
    }

    /**
     * Highest weighted score of one question = question weight * highest option score.
     * A question that has only negative option scores counts as zero.
     */
    public double maximumWeightedScore(Question question) {
        double maxOptionScore = question.getOptions().stream()
                .mapToDouble(option -> Math.max(0.0, option.getScore()))
                .max()
                .orElse(0.0);
        return question.getWeight() * maxOptionScore;
    }

    /**
     * Bands in the JSON configs are defined on a 0-100 scale. Since raw scores
     * depend on the number of questions and their weights, raw scores must be
     * normalized before matching a LOW/MEDIUM/HIGH/etc. band.
     */
    private double normalizeScore(double rawScore, double maxPossibleScore) {
        return maxPossibleScore > 0.0
                ? Math.min(HIGHEST_NORMALIZED_SCORE, rawScore / maxPossibleScore * HIGHEST_NORMALIZED_SCORE)
                : 0.0;
    }

    /**
     * Counts answers with a given impact label. The counts explain in the report why
     * a category moved, but they do not influence the formula. Triggering answers
     * are listed separately.
     */
    private int countAnswers(List<Answer> answers, String impact) {
        return (int) answers.stream()
                .map(Answer::getSelectedOption)
                .filter(Objects::nonNull)
                .filter(option -> !option.isHighRiskTrigger())
                .map(QuestionOption::getImpact)
                .filter(impact::equalsIgnoreCase)
                .count();
    }

    /**
     * Collects problems of the linked assessments that do not depend on T or P_attack.
     */
    private Set<IncompleteReason> findAssessmentProblems(
            List<Answer> answers,
            Map<String, CategoryResult> categories,
            ConfigurationVersion datasetConfigVersion,
            ConfigurationVersion recipientConfigVersion,
            ReleaseModel releaseModel
    ) {
        Set<IncompleteReason> problems = new LinkedHashSet<>();
        boolean recipientRequired = releaseModel == ReleaseModel.NON_PUBLIC;

        if (datasetConfigVersion == null) {
            problems.add(IncompleteReason.DATASET_ASSESSMENT_MISSING);
        }
        if (recipientRequired && usesDifferentRiskModels(datasetConfigVersion, recipientConfigVersion)) {
            problems.add(IncompleteReason.CONFIGURATION_MISMATCH);
        }
        if (hasUnansweredRequiredQuestions(datasetConfigVersion, DATASET_PHASE, answers)
                || (recipientRequired && hasUnansweredRequiredQuestions(recipientConfigVersion, RECIPIENT_PHASE, answers))) {
            problems.add(IncompleteReason.REQUIRED_ANSWERS_MISSING);
        }
        if (categories.values().stream().anyMatch(category -> category.getEffectiveBand() == null)) {
            problems.add(IncompleteReason.RISK_BANDS_INVALID);
        }
        return problems;
    }

    /**
     * T and P_attack belong together only if they come from the same risk model.
     * Versions of one configuration may differ in other parts, such as question texts.
     */
    private boolean usesDifferentRiskModels(ConfigurationVersion dataset, ConfigurationVersion recipient) {
        if (dataset == null || recipient == null || Objects.equals(dataset.getId(), recipient.getId())) {
            return false;
        }
        return !Objects.equals(dataset.getConfiguration().getId(), recipient.getConfiguration().getId())
                || !RiskModelRules.signature(dataset).equals(RiskModelRules.signature(recipient));
    }

    private ParameterLookup resolveAttackProbability(
            ReleaseModel releaseModel,
            ConfigurationVersion recipientConfigVersion,
            Map<String, CategoryResult> categories
    ) {
        if (releaseModel == null) {
            return ParameterLookup.failed(IncompleteReason.RELEASE_MODEL_MISSING);
        }
        if (usesFixedAttackProbability(releaseModel)) {
            return ParameterLookup.found(FIXED_ATTACK_PROBABILITY, null);
        }
        if (recipientConfigVersion == null) {
            return ParameterLookup.failed(IncompleteReason.RECIPIENT_ASSESSMENT_MISSING);
        }

        Map<String, String> bandLabels = new HashMap<>();
        categories.forEach((code, result) -> bandLabels.put(code, effectiveBandLabel(result)));

        boolean contextClassified = recipientConfigVersion.getRiskCategories().stream()
                .filter(category -> isInPhase(category, RECIPIENT_PHASE))
                .map(category -> bandLabels.get(normalizeKey(category.getCode())))
                .noneMatch(label -> label == null || UNKNOWN_BAND.equals(label));
        return contextClassified
                ? lookUpAttackProbability(recipientConfigVersion, bandLabels)
                : ParameterLookup.failed(IncompleteReason.CONTEXT_CLASSIFICATION_MISSING);
    }

    private RatioState compareRatioToOne(BigDecimal threshold, BigDecimal attackProbability) {
        int comparison = threshold.compareTo(attackProbability);
        if (comparison == 0) {
            return RatioState.EQUAL_TO_ONE;
        }
        return comparison < 0 ? RatioState.BELOW_ONE : RatioState.ABOVE_ONE;
    }

    private BigDecimal toDecimal(double value) {
        return BigDecimal.valueOf(value).setScale(INPUT_SCALE, RoundingMode.HALF_UP);
    }

    private String effectiveBandLabel(CategoryResult result) {
        return bandLabel(result == null ? null : result.getEffectiveBand());
    }

    /**
     * Selects the category band to use when any selected option is marked as an
     * instant high-risk trigger.
     *
     * <p>For risk-increasing categories such as IMPACT and LIKELIHOOD, a trigger
     * moves the category to the highest risk band. For risk-decreasing categories
     * such as CONTROLS, a trigger means a critical safeguard failed, so protection
     * drops to the weakest controls band. The configured risk effect decides, not
     * the category code or band label.</p>
     */
    private RiskBand selectHighRiskTriggerBand(RiskCategory category) {
        List<RiskBand> bands = sortedBands(category);
        if (bands.isEmpty()) {
            return null;
        }
        return RiskModelRules.isProtective(category) ? bands.get(0) : highestBand(bands);
    }

    /**
     * Checks whether one configured risk-matrix row applies to the given band labels.
     *
     * <p>A matrix row applies only when every condition matches the band selected for
     * that category. Codes and labels are normalized to avoid failures caused only by
     * case or whitespace differences.</p>
     */
    private boolean matchesMatrix(RiskMatrix matrix, Map<String, String> bandLabels) {
        Map<String, String> conditions = normalizedConditions(matrix);
        return !conditions.isEmpty() && conditions.entrySet().stream()
                .allMatch(condition -> condition.getValue().equals(bandLabels.get(condition.getKey())));
    }

    /**
     * Maps a normalized 0-100 category score to one configured risk band.
     *
     * <p>Band ranges are treated as half-open intervals [minimum, maximum), except
     * for the final band, which includes its maximum. This avoids ambiguous boundary
     * matches when adjacent bands share a boundary, such as LOW ending at 10 and
     * MEDIUM starting at 10. Scores outside the configured range belong to the
     * nearest band.</p>
     *
     * @return null if the score lies in a gap or in overlapping bands, because any
     *         choice would be a guess
     */
    private RiskBand matchBand(double score, RiskCategory category) {
        List<RiskBand> bands = sortedBands(category);
        if (bands.isEmpty()) {
            return null;
        }

        List<RiskBand> matches = bands.stream()
                .filter(band -> score >= band.getRangeMinimum() && score < band.getRangeMaximum())
                .toList();
        if (matches.size() == 1) {
            return matches.get(0);
        }
        if (score < bands.get(0).getRangeMinimum()) {
            return bands.get(0);
        }

        RiskBand highest = highestBand(bands);
        return score >= highest.getRangeMaximum() ? highest : null;
    }

    private RiskBand highestBand(List<RiskBand> bands) {
        return Collections.max(bands, Comparator.comparing(RiskBand::getRangeMaximum));
    }

    /**
     * Configured parameter that belongs to a classification, or the reason why it
     * cannot be used. Exactly one of value and problem is set.
     */
    @Getter
    @AllArgsConstructor(access = AccessLevel.PRIVATE)
    public static class ParameterLookup {
        private final Double value;

        // Matrix conditions that selected the value; null for thresholds and fixed values.
        private final Map<String, String> conditions;

        private final IncompleteReason problem;

        private static ParameterLookup found(double value, Map<String, String> conditions) {
            return new ParameterLookup(value, conditions, null);
        }

        private static ParameterLookup failed(IncompleteReason problem) {
            return new ParameterLookup(null, null, problem);
        }
    }

    /**
     * Result of R_anonymization = min(1.0, T / P_attack).
     */
    @Getter
    @AllArgsConstructor
    public static class AnonymizationThreshold {
        // Recommended data-risk ceiling, capped at 1.
        private final BigDecimal value;

        // T / P_attack before the cap. Above 1 it is a plain ratio, not a probability.
        private final BigDecimal uncappedRatio;

        private final RatioState ratioState;

        // Smallest k whose maximum individual risk 1/k meets the ceiling.
        private final long equivalentK;

        /**
         * True if the ceiling is 100% and therefore does not limit the data risk.
         * Independent safeguards remain necessary in this case.
         */
        public boolean isNonBinding() {
            return ratioState != RatioState.BELOW_ONE;
        }
    }

    /**
     * Immutable result returned by the computation service.
     *
     * <p>The anonymization threshold is null if the assessment is incomplete. The
     * other fields explain which threshold, matrix rule, context risk, and category
     * bands produced the result, or which inputs are missing.</p>
     */
    @Getter
    @AllArgsConstructor
    public static class GenericCalculationResult {
        private final AnonymizationThreshold anonymizationThreshold;
        private final String finalRiskClassification;
        private final Double contextRisk;
        private final Map<String, String> appliedMatrixConditions;
        private final boolean highRiskTriggered;
        private final Map<String, CategoryResult> categoryBreakdown;
        private final Double configuredThreshold;
        private final Double threshold;
        private final boolean manualThresholdApplied;
        private final List<IncompleteReason> incompleteReasons;
    }

    /**
     * Per-category diagnostic result.
     *
     * <p>This captures both the numeric category scores and the effective category
     * band. Reports and UI views use it to explain why the matrix selected a given
     * context risk or why the dataset mapped to a given threshold.</p>
     */
    @Getter
    @AllArgsConstructor
    public static class CategoryResult {
        // Belongs to the configuration version that the assessment was made with.
        private final RiskCategory category;

        private final double rawScore;

        // Highest raw score that the answered questions allow. It is the denominator of
        // the normalized score.
        private final double maximumScore;

        private final double normalizedScore;

        // Band that follows from the score alone; null if it is not unique.
        private final RiskBand scoreBand;

        // Band used in the calculation, i.e. after a trigger override; null if unknown.
        private final RiskBand effectiveBand;

        // Option impact counts without triggering answers
        private final int positiveCount;
        private final int neutralCount;
        private final int negativeCount;

        // Answers that forced this category into its trigger band.
        private final List<Answer> triggeringAnswers;

        public boolean isHighRiskTriggered() {
            return !triggeringAnswers.isEmpty();
        }

        /**
         * Returns the largest share of the normalized score that a question can
         * contribute, from 0 to 1. With the maximum weighted scores 30, 15, and 5, for
         * example, the first question can contribute 30 / 50 = 0.6.
         */
        public double maximumContribution(double maximumWeightedScore) {
            return maximumScore > 0.0 ? maximumWeightedScore / maximumScore : 0.0;
        }
    }
}
