package org.bihealth.mi.risk_assessment_api.dto.response.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.IncompleteReason;
import org.bihealth.mi.risk_assessment_api.enums.RatioState;
import org.bihealth.mi.risk_assessment_api.enums.RecommendedRiskMetric;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

/**
 * Response DTO returned by the stateless risk calculation endpoint.
 *
 * <p>The object contains the final anonymization recommendation, the context
 * risk selected by matrix rules, the threshold used in the formula, and a
 * per-category breakdown for explanation in the UI. It describes requirements
 * for the anonymized data; the actual data risk is not calculated here.</p>
 *
 * <p>It is also part of accepted snapshots (see ActivitySnapshotDTO). Existing
 * fields must therefore keep their name and meaning.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class GenericRiskResponseDTO {

    // Activity that was evaluated.
    private Long activityId;

    // Reserved for persisted reports; may be null for stateless calculations.
    private Long reportId;

    // Release model of the activity; null if it was never recorded.
    private ReleaseModel releaseModel;

    // Administrative review state of the activity.
    private ReviewStatus reviewStatus;

    // Reasons why no recommendation could be calculated; empty for complete results.
    private List<IncompleteReason> incompleteReasons;

    // Final R_anonymization result and its categorical label.
    private RiskMetric finalRisk;

    // Context risk/P_attack: the insider attack probability from the framework
    // matrix, or 1.0 for public and semi-public releases.
    private RiskMetric contextRisk;

    // Matrix rule that matched the category classifications.
    private MatrixRule appliedMatrixRule;

    // Re-identification threshold T used by the formula.
    private Double threshold;

    // Threshold that the configuration assigns to the impact classification, and
    // whether a manual threshold replaced it. Accepted snapshots document the manual
    // threshold only here.
    private Double configuredThreshold;
    private boolean manualThresholdApplied;

    // T / P_attack before the cap at 100% and its position relative to 1. Above 1
    // it is a plain ratio and must not be presented as a probability.
    private Double uncappedRatio;
    private RatioState ratioState;

    // True if the data-risk ceiling is 100% and therefore sets no limit.
    private boolean ceilingNonBinding;

    // Requirements for downstream anonymization; null if the assessment is incomplete.
    private Recommendation recommendation;

    // True when at least one category or answer activated a high-risk trigger.
    private boolean highRiskTriggered;

    // Category-code keyed explanation of each category's normalized score. It contains
    // only the categories that the result depends on.
    private Map<String, CategoryMetric> categoryBreakdown;

    // Recipient categories of public and semi-public releases. They only describe the
    // recipient in the charts of the report. The result does not depend on them, which is
    // why they are kept apart from categoryBreakdown.
    private Map<String, CategoryMetric> descriptiveCategories;

    // All questions of both assessments in the order of their questionnaires. Null if
    // there is no such assessment or the user cannot view it.
    private List<QuestionResult> datasetQuestions;
    private List<QuestionResult> recipientQuestions;

    // True when an assessment that the result depends on uses an older version of its
    // risk configuration. Recipient assessments of public and semi-public releases do
    // not count.
    private boolean outdatedConfiguration;

    // Result stored before the assessments were updated to a newer methodology, if any.
    private PreviousResult previousResult;

    /**
     * Removes how the answers were scored. Only administrators may receive these values.
     *
     * <p>It is not enough to hide these values in the browser, because it would still
     * receive them. Everybody gets the answers, the classes, the answer counts for the
     * charts, and the recommendation. ActivitySnapshotService removes the same values from
     * accepted states.</p>
     */
    public void removeScoringDetails() {
        appliedMatrixRule = null;
        uncappedRatio = null;
        ratioState = null;
        categoryBreakdown.values().forEach(CategoryMetric::removeScoringDetails);
        descriptiveCategories.values().forEach(CategoryMetric::removeScoringDetails);
        Stream.of(datasetQuestions, recipientQuestions)
                .filter(Objects::nonNull)
                .flatMap(List::stream)
                .forEach(QuestionResult::removeScoringDetails);
    }

    /**
     * Numeric/categorical pair used for final and context-risk values.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RiskMetric {
        // Numeric score or percentage value.
        private Double numericValue;

        // Risk band label associated with the numeric value.
        private String categoricalValue;
    }

    /**
     * Per-category metric shown in risk-result breakdowns.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryMetric {
        // Weighted sum of the selected option scores.
        private Double numericValue;

        // Highest weighted sum that the answered questions allow.
        private Double maximumScore;

        // Score relative to the highest possible one, from 0 to 100.
        private Double normalizedScore;

        // Band that follows from the score alone, before any high-risk trigger.
        private String scoreClassification;

        // Band used in the calculation, i.e. after a high-risk trigger.
        private String categoricalValue;

        // Score range of the band used in the calculation.
        private Double bandMin;
        private Double bandMax;

        // Scale for the charts: the labels of all bands from the lowest to the highest
        // score, and whether a high score lowers the risk, as for controls. Both come from
        // the configuration version of the assessment, which the user may not be able to
        // view.
        private List<String> bandLabels;
        private Boolean isProtective;

        // Whether any selected answer in this category triggered high risk.
        private Boolean isHighRiskTriggered;

        // Optional answer distribution counts used by explanatory UI widgets.
        private Integer positiveCount;
        private Integer neutralCount;
        private Integer negativeCount;
        private Integer highRiskCount;

        // Answers that forced the category into its trigger band. Answers of assessments
        // that the user cannot view are left out, so there can be fewer than
        // highRiskCount.
        private List<TriggeringAnswer> triggeringAnswers;

        private void removeScoringDetails() {
            numericValue = null;
            maximumScore = null;
            normalizedScore = null;
            scoreClassification = null;
            bandMin = null;
            bandMax = null;
            triggeringAnswers = List.of();
        }
    }

    /**
     * Question and selected answer that activated a high-risk trigger.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TriggeringAnswer {
        // Default texts and optional translations keyed by language code.
        private String questionText;
        private Map<String, String> questionTextTranslations;
        private String answerText;
        private Map<String, String> answerTextTranslations;
    }

    /**
     * One question with the selected answer and what it adds to the category score.
     *
     * <p>The answer and everything derived from it are null for unanswered questions.
     * The last four values are also null if the release model leaves the answer out of
     * the calculation, so that no contribution is shown where there is none.</p>
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QuestionResult {
        private String categoryCode;

        // Default texts and optional translations keyed by language code.
        private String questionText;
        private Map<String, String> questionTextTranslations;
        private Double weight;

        private String answerText;
        private Map<String, String> answerTextTranslations;

        // POSITIVE, NEUTRAL, or NEGATIVE.
        private String impact;
        private Double score;

        // Question weight * score of the selected answer.
        private Double weightedScore;

        // Question weight * highest score of all answers.
        private Double maximumWeightedScore;

        // Maximum weighted score / maximum score of the category, from 0 to 1.
        private Double maximumContribution;

        // Whether the selected answer activated a high-risk trigger.
        private Boolean highRiskTriggered;

        private void removeScoringDetails() {
            weight = null;
            score = null;
            weightedScore = null;
            maximumWeightedScore = null;
            maximumContribution = null;
            highRiskTriggered = null;
        }
    }

    /**
     * Privacy requirements that downstream tools should apply and verify.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Recommendation {
        // Risk metric to which the maximum permissible data risk applies.
        private RecommendedRiskMetric riskMetric;

        // R_anonymization = min(1, T / P_attack).
        private Double maximumDataRisk;

        // Recommended k for k-anonymity; set for public and semi-public releases only.
        private Long minimumK;

        // Independent policy safeguard; set for non-public releases only and null if
        // the configuration version was stored without it.
        private Integer minimumEquivalenceClassSize;
    }

    /**
     * Stored result of the original assessments, kept for traceability.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PreviousResult {
        private Double threshold;
        private Double contextRisk;
        private Double maximumDataRisk;
        private String impactClassification;
        private String controlsClassification;
        private String likelihoodClassification;
        private LocalDateTime recordedAt;
    }

    /**
     * Matrix rule selected by the context-risk calculation.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MatrixRule {
        // Category-code to band-label conditions that matched.
        private Map<String, String> conditions;

        // Context-risk value emitted by the matrix row.
        private Double contextRisk;
    }
}
