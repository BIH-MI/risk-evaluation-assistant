package org.bihealth.mi.risk_assessment_api.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.risk.RiskRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO.CategoryMetric;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO.QuestionResult;
import org.bihealth.mi.risk_assessment_api.enums.RecommendedRiskMetric;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Answer;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;
import org.bihealth.mi.risk_assessment_api.model.report.Report;
import org.bihealth.mi.risk_assessment_api.repository.activity.DataSharingActivityRepository;
import org.bihealth.mi.risk_assessment_api.repository.report.ReportRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.bihealth.mi.risk_assessment_api.utils.RiskComputationService;
import org.bihealth.mi.risk_assessment_api.utils.RiskComputationService.AnonymizationThreshold;
import org.bihealth.mi.risk_assessment_api.utils.RiskComputationService.CategoryResult;
import org.bihealth.mi.risk_assessment_api.utils.RiskComputationService.GenericCalculationResult;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.DATASET_PHASE;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.RECIPIENT_PHASE;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.bandLabel;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.isInPhase;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.isProtective;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.normalizeKey;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.sortedBands;

/**
 * Application service for stateless risk calculation requests.
 *
 * <p>This service does not implement the scoring formula itself. It loads the
 * saved data-sharing activity, collects the dataset and recipient answers,
 * selects the relevant configurations, delegates calculation to
 * {@link RiskComputationService}, and maps the result to the API response DTO.</p>
 */
@Service
@Transactional
@RequiredArgsConstructor
public class RiskService {
    // Domain calculation engine containing the framework-independent risk logic.
    private final RiskComputationService riskComputationService;

    // Loads activities that link dataset and recipient assessments.
    private final DataSharingActivityRepository activityRepository;

    // Holds results that an earlier version of REA recorded before a methodology update.
    private final ReportRepository reportRepository;

    /**
     * Calculates risk for one DataSharingActivity without persisting a report.
     *
     * <p>The activity supplies two assessment halves: dataset answers for the
     * data/impact side and recipient answers for the context/attack side. The
     * computation engine returns both the final risk and the category breakdown
     * used by the frontend explanation view. Only administrators receive the details of
     * the scoring.</p>
     */
    public GenericRiskResponseDTO calculateRisk(RiskRequestDTO dto, String username, boolean isAdmin) {
        DataSharingActivity activity = activityRepository.findById(dto.getActivityId())
                .orElseThrow(() -> new EntityNotFoundException("Activity not found: " + dto.getActivityId()));
        AccessPolicy.permissionsFor(activity, username, isAdmin).requireView();

        // A threshold in the request applies to this calculation only. Otherwise the
        // manual threshold saved with the activity is used, if there is one.
        Double manualThreshold = dto.getManualRiskThreshold() != null
                ? dto.getManualRiskThreshold()
                : activity.getManualRiskThreshold();

        GenericRiskResponseDTO response = calculateRisk(activity, manualThreshold,
                assessment -> AccessPolicy.permissionsFor(assessment, username, isAdmin).canView());
        if (!isAdmin) {
            response.removeScoringDetails();
        }
        return response;
    }

    /**
     * Calculates and explains the result of an activity.
     *
     * @param canBeQuoted tells whether the result may quote answers of an assessment
     */
    public GenericRiskResponseDTO calculateRisk(
            DataSharingActivity activity,
            Double manualThreshold,
            Predicate<BaseAssessment> canBeQuoted
    ) {
        GenericCalculationResult result = calculate(
                activity.getDatasetAssessment(),
                activity.getRecipientAssessment(),
                manualThreshold,
                activity.getReleaseModel()
        );

        GenericRiskResponseDTO response = new GenericRiskResponseDTO();
        addActivityDetails(response, activity);
        addCalculationInputs(response, result, canBeQuoted);
        response.setDescriptiveCategories(describeUnusedRecipient(activity));
        response.setDatasetQuestions(
                toQuestionResults(activity.getDatasetAssessment(), DATASET_PHASE, result, canBeQuoted));
        response.setRecipientQuestions(
                toQuestionResults(activity.getRecipientAssessment(), RECIPIENT_PHASE, result, canBeQuoted));
        addRecommendation(response, result, activity);
        return response;
    }

    private void addActivityDetails(GenericRiskResponseDTO response, DataSharingActivity activity) {
        // No Report entity is saved for this stateless calculation, so reportId
        // remains null.
        response.setActivityId(activity.getId());
        response.setReleaseModel(activity.getReleaseModel());
        response.setReviewStatus(activity.getReviewStatus());
        response.setOutdatedConfiguration(usesOutdatedConfiguration(activity));
        response.setPreviousResult(reportRepository.findTopByDataSharingActivityIdOrderByIdDesc(activity.getId())
                .map(this::toPreviousResult)
                .orElse(null));
    }

    private void addCalculationInputs(
            GenericRiskResponseDTO response,
            GenericCalculationResult result,
            Predicate<BaseAssessment> canBeQuoted
    ) {
        response.setIncompleteReasons(result.getIncompleteReasons());
        response.setThreshold(result.getThreshold());
        response.setConfiguredThreshold(result.getConfiguredThreshold());
        response.setManualThresholdApplied(result.isManualThresholdApplied());
        response.setContextRisk(new GenericRiskResponseDTO.RiskMetric(result.getContextRisk(), null));

        if (result.getAppliedMatrixConditions() != null) {
            // The matched matrix rule documents why the context risk/P_attack value
            // was selected. Only administrators receive it.
            response.setAppliedMatrixRule(new GenericRiskResponseDTO.MatrixRule(
                    result.getAppliedMatrixConditions(),
                    result.getContextRisk()
            ));
        }

        response.setCategoryBreakdown(toCategoryMetrics(result.getCategoryBreakdown(), canBeQuoted));
        response.setHighRiskTriggered(result.isHighRiskTriggered());
    }

    /**
     * Classifies the recipient of a public or semi-public release for the charts of the
     * report.
     *
     * <p>P_attack is fixed for these releases, so the calculation does not use the
     * recipient. This separate classification is only added to the response. Neither
     * P_attack nor the recommended threshold can depend on it.</p>
     *
     * @return an empty map if the calculation uses the recipient or if there is no
     *         recipient assessment
     */
    private Map<String, CategoryMetric> describeUnusedRecipient(DataSharingActivity activity) {
        RecipientAssessment assessment = activity.getRecipientAssessment();
        if (assessment == null || !riskComputationService.usesFixedAttackProbability(activity.getReleaseModel())) {
            return Map.of();
        }
        // The charts count the high-risk answers but do not quote them.
        return toCategoryMetrics(riskComputationService.classifyCategories(assessment.getAnswers()), any -> false);
    }

    private void addRecommendation(
            GenericRiskResponseDTO response,
            GenericCalculationResult result,
            DataSharingActivity activity
    ) {
        AnonymizationThreshold anonymizationThreshold = result.getAnonymizationThreshold();
        if (anonymizationThreshold == null) {
            response.setFinalRisk(new GenericRiskResponseDTO.RiskMetric(null, result.getFinalRiskClassification()));
            return;
        }

        double maximumDataRisk = anonymizationThreshold.getValue().doubleValue();
        response.setFinalRisk(new GenericRiskResponseDTO.RiskMetric(
                maximumDataRisk,
                result.getFinalRiskClassification()
        ));
        response.setUncappedRatio(anonymizationThreshold.getUncappedRatio().doubleValue());
        response.setRatioState(anonymizationThreshold.getRatioState());
        response.setCeilingNonBinding(anonymizationThreshold.isNonBinding());

        // The average-risk ceiling of a non-public release must not be converted into
        // k, because it does not limit the size of each single equivalence class. The
        // minimum class size is therefore a separate requirement. Both assessments can
        // use different versions of the same risk model; the version of the dataset
        // assessment decides the class size.
        response.setRecommendation(riskComputationService.usesFixedAttackProbability(activity.getReleaseModel())
                ? new GenericRiskResponseDTO.Recommendation(
                        RecommendedRiskMetric.MAXIMUM_RISK,
                        maximumDataRisk,
                        anonymizationThreshold.getEquivalentK(),
                        null)
                : new GenericRiskResponseDTO.Recommendation(
                        RecommendedRiskMetric.AVERAGE_RISK,
                        maximumDataRisk,
                        null,
                        activity.getDatasetAssessment().effectiveConfigurationVersion().getMinimumEquivalenceClassSize()));
    }

    /**
     * Runs the calculation engine for a pair of assessments.
     *
     * <p>Missing assessments are passed on as null so that the engine can report
     * them as reasons for an incomplete result.</p>
     */
    public GenericCalculationResult calculate(
            DatasetAssessment datasetAssessment,
            RecipientAssessment recipientAssessment,
            Double manualThreshold,
            ReleaseModel releaseModel
    ) {
        // Combine answers from both assessment halves. The computation service
        // groups them back into categories using each answer's question/category.
        List<Answer> combinedAnswers = new ArrayList<>();
        if (datasetAssessment != null) {
            combinedAnswers.addAll(datasetAssessment.getAnswers());
        }
        if (recipientAssessment != null) {
            combinedAnswers.addAll(recipientAssessment.getAnswers());
        }

        // The dataset and recipient assessments each carry their own
        // configuration reference. For a valid activity these should normally be
        // the same framework, but the engine receives both explicitly.
        return riskComputationService.calculateTotalRisk(
                combinedAnswers,
                datasetAssessment == null ? null : datasetAssessment.effectiveConfigurationVersion(),
                recipientAssessment == null ? null : recipientAssessment.effectiveConfigurationVersion(),
                manualThreshold,
                releaseModel,
                datasetAssessment != null && !datasetAssessment.findUnratedColumns().isEmpty()
        );
    }

    /**
     * Tells whether the result of an activity refers to an earlier version of a risk
     * configuration. Public and semi-public releases do not use the recipient answers.
     */
    private boolean usesOutdatedConfiguration(DataSharingActivity activity) {
        boolean usesRecipient = !riskComputationService.usesFixedAttackProbability(activity.getReleaseModel());
        return isOutdated(activity.getDatasetAssessment())
                || (usesRecipient && isOutdated(activity.getRecipientAssessment()));
    }

    private boolean isOutdated(BaseAssessment assessment) {
        return assessment != null && assessment.usesOutdatedConfiguration();
    }

    private Map<String, CategoryMetric> toCategoryMetrics(
            Map<String, CategoryResult> categories,
            Predicate<BaseAssessment> canBeQuoted
    ) {
        Map<String, CategoryMetric> metrics = new HashMap<>();
        categories.forEach((code, result) -> metrics.put(code, toCategoryMetric(result, canBeQuoted)));
        return metrics;
    }

    private CategoryMetric toCategoryMetric(CategoryResult result, Predicate<BaseAssessment> canBeQuoted) {
        RiskBand effectiveBand = result.getEffectiveBand();

        CategoryMetric metric = new CategoryMetric();
        metric.setNumericValue(result.getRawScore());
        metric.setMaximumScore(result.getMaximumScore());
        metric.setNormalizedScore(result.getNormalizedScore());
        metric.setScoreClassification(bandLabel(result.getScoreBand()));
        metric.setCategoricalValue(bandLabel(effectiveBand));
        metric.setBandMin(effectiveBand == null ? null : effectiveBand.getRangeMinimum());
        metric.setBandMax(effectiveBand == null ? null : effectiveBand.getRangeMaximum());
        metric.setBandLabels(sortedBands(result.getCategory()).stream().map(RiskBand::getLabel).toList());
        metric.setIsProtective(isProtective(result.getCategory()));
        metric.setIsHighRiskTriggered(result.isHighRiskTriggered());
        metric.setPositiveCount(result.getPositiveCount());
        metric.setNeutralCount(result.getNeutralCount());
        metric.setNegativeCount(result.getNegativeCount());
        metric.setHighRiskCount(result.getTriggeringAnswers().size());
        metric.setTriggeringAnswers(toTriggeringAnswers(result, canBeQuoted));
        return metric;
    }

    private List<GenericRiskResponseDTO.TriggeringAnswer> toTriggeringAnswers(
            CategoryResult result,
            Predicate<BaseAssessment> canBeQuoted
    ) {
        return result.getTriggeringAnswers().stream()
                .filter(answer -> canBeQuoted.test(answer.getAssessment()))
                .map(answer -> new GenericRiskResponseDTO.TriggeringAnswer(
                        answer.getQuestion().getText(),
                        new HashMap<>(answer.getQuestion().getTextTranslations()),
                        answer.getSelectedOption().getText(),
                        new HashMap<>(answer.getSelectedOption().getTextTranslations())
                ))
                .toList();
    }

    /**
     * Lists all questions of an assessment, whether they were answered or not.
     *
     * <p>The questions come from the configuration version of the assessment and keep the
     * order of its questionnaire. A newer version of the configuration therefore does not
     * change what is reported about an earlier assessment.</p>
     *
     * @return null if there is no assessment or its answers must not be quoted
     */
    private List<QuestionResult> toQuestionResults(
            BaseAssessment assessment,
            String phase,
            GenericCalculationResult result,
            Predicate<BaseAssessment> canBeQuoted
    ) {
        if (assessment == null || !canBeQuoted.test(assessment)) {
            return null;
        }
        Map<Long, Answer> answers = new HashMap<>();
        assessment.getAnswers().forEach(answer -> answers.put(answer.getQuestion().getId(), answer));

        return assessment.effectiveConfigurationVersion().getQuestions().stream()
                .filter(question -> isInPhase(question.getCategory(), phase))
                .map(question -> toQuestionResult(
                        question,
                        answers.get(question.getId()),
                        result.getCategoryBreakdown().get(normalizeKey(question.getCategoryCode()))))
                .toList();
    }

    /**
     * Describes one question with its share of the category score.
     *
     * <p>Unanswered questions have no share, because the calculation leaves them out of
     * the category score and of its maximum.</p>
     *
     * @param answer null if the question was not answered
     * @param category result of the category; null if the release model does not use it, as
     *                 for the recipient questions of public and semi-public releases
     */
    private QuestionResult toQuestionResult(Question question, Answer answer, CategoryResult category) {
        QuestionResult questionResult = new QuestionResult();
        questionResult.setCategoryCode(normalizeKey(question.getCategoryCode()));
        questionResult.setQuestionText(question.getText());
        questionResult.setQuestionTextTranslations(new HashMap<>(question.getTextTranslations()));
        questionResult.setWeight(question.getWeight());
        if (answer == null) {
            return questionResult;
        }

        QuestionOption selectedOption = answer.getSelectedOption();
        questionResult.setAnswerText(selectedOption.getText());
        questionResult.setAnswerTextTranslations(new HashMap<>(selectedOption.getTextTranslations()));
        questionResult.setImpact(selectedOption.getImpact());
        questionResult.setScore(selectedOption.getScore());
        if (category == null) {
            return questionResult;
        }

        double maximumWeightedScore = riskComputationService.maximumWeightedScore(question);
        questionResult.setWeightedScore(riskComputationService.weightedScore(answer));
        questionResult.setMaximumWeightedScore(maximumWeightedScore);
        questionResult.setMaximumContribution(category.maximumContribution(maximumWeightedScore));
        questionResult.setHighRiskTriggered(category.getTriggeringAnswers().contains(answer));
        return questionResult;
    }

    private GenericRiskResponseDTO.PreviousResult toPreviousResult(Report report) {
        return new GenericRiskResponseDTO.PreviousResult(
                report.getRiskThreshold(),
                report.getContextRisk(),
                report.getMaximumDataRisk(),
                report.getInvasionPrivacyClassification(),
                report.getMitigatingControlsClassification(),
                report.getMotivesCapacityClassification(),
                report.getCreationDate()
        );
    }
}
