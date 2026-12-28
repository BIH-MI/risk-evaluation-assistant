package org.bihealth.mi.risk_assessment_api.utils;

import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.configuration.ReidentificationThreshold;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskMatrix;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * Shared rules for reading and comparing the risk model of a configuration.
 *
 * <p>A risk model consists of categories with their bands, the context-risk
 * matrix, and the overall risk thresholds. Loading, editing, calculating, and
 * updating configurations rely on the same interpretation of these parts.</p>
 */
public final class RiskModelRules {

    // Category whose band selects the overall risk threshold.
    public static final String IMPACT_CATEGORY = "IMPACT";

    // Assessment phases that a risk category can belong to.
    public static final String DATASET_PHASE = "DATASET_ASSESSMENT";
    public static final String RECIPIENT_PHASE = "RECIPIENT_ASSESSMENT";

    private static final String PROTECTIVE_EFFECT = "DECREASES_RISK";

    // Label reported for a category that could not be classified.
    public static final String UNKNOWN_BAND = "UNKNOWN";

    // Smallest probability that the calculation can distinguish from zero. It must
    // match RiskComputationService.INPUT_SCALE, because smaller values could be
    // rounded to zero there and cause a division by zero.
    private static final double SMALLEST_PROBABILITY = 1e-12;

    private RiskModelRules() {
    }

    /**
     * Returns the form in which category codes and band labels are compared, so
     * that differences in case or surrounding spaces do not matter.
     */
    public static String normalizeKey(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    public static boolean isInPhase(RiskCategory category, String phase) {
        return phase.equalsIgnoreCase(category.getAssessmentPhase());
    }

    /**
     * Submission and calculation require the same questions in the assessment's own
     * version. Conditional questions may legitimately have no answer.
     */
    public static boolean hasUnansweredRequiredQuestions(
            ConfigurationVersion version, String phase, Set<Long> answeredQuestionIds
    ) {
        return version.getQuestions().stream()
                .filter(Question::isRequired)
                .filter(q -> q.getDependsOnOptionCode() == null || q.getDependsOnOptionCode().isBlank())
                .filter(q -> q.getCategory() != null && isInPhase(q.getCategory(), phase))
                .anyMatch(q -> !answeredQuestionIds.contains(q.getId()));
    }

    /**
     * Tells whether a higher score means better protection, as for mitigating
     * controls. In all other categories a higher score means a higher risk.
     */
    public static boolean isProtective(RiskCategory category) {
        return PROTECTIVE_EFFECT.equalsIgnoreCase(category.getRiskEffect());
    }

    /**
     * Returns the bands ordered from the lowest to the highest score range.
     */
    public static List<RiskBand> sortedBands(RiskCategory category) {
        if (category == null || category.getRiskBands() == null) {
            return List.of();
        }
        return category.getRiskBands().stream()
                .sorted(Comparator.comparing(RiskBand::getRangeMinimum).thenComparing(RiskBand::getRangeMaximum))
                .toList();
    }

    public static String bandLabel(RiskBand band) {
        return band == null ? UNKNOWN_BAND : band.getLabel();
    }

    /**
     * Risk thresholds and attack probabilities must be greater than 0 and at most 1.
     * Zero is excluded because T / P_attack would be undefined or always zero.
     */
    public static boolean isUsableProbability(Double value) {
        return value != null && value >= SMALLEST_PROBABILITY && value <= 1.0;
    }

    /**
     * Returns the conditions of a matrix row in a form that can be compared.
     */
    public static Map<String, String> normalizedConditions(RiskMatrix matrix) {
        Map<String, String> conditions = new TreeMap<>();
        if (matrix.getConditions() != null) {
            matrix.getConditions().forEach((code, label) -> conditions.put(normalizeKey(code), normalizeKey(label)));
        }
        return conditions;
    }

    public static List<String> signature(ConfigurationVersion version) {
        return signature(version.getRiskCategories(), version.getRiskMatrices(), version.getReidThresholds());
    }

    /**
     * Describes categories, bands, matrix rows, and thresholds in a canonical form
     * that does not depend on row order or database IDs.
     *
     * <p>Configurations with equal signatures derive the same T and P_attack from the
     * same category scores. Questions, weights, and the minimum equivalence class size
     * are not included. ConfigLoader contains a fixed copy of this format, which must
     * be adapted if the format changes.</p>
     */
    public static List<String> signature(
            List<RiskCategory> categories,
            List<RiskMatrix> matrices,
            List<ReidentificationThreshold> thresholds
    ) {
        List<String> signature = new ArrayList<>();
        for (RiskCategory category : categories) {
            String code = normalizeKey(category.getCode());
            signature.add(String.join("|", "category", code,
                    normalizeKey(category.getAssessmentPhase()), normalizeKey(category.getRiskEffect())));
            for (RiskBand band : category.getRiskBands()) {
                signature.add(String.join("|", "band", code, normalizeKey(band.getLabel()),
                        String.valueOf(band.getRangeMinimum()), String.valueOf(band.getRangeMaximum())));
            }
        }
        for (RiskMatrix matrix : matrices) {
            signature.add(String.join("|", "matrix",
                    normalizedConditions(matrix).toString(), String.valueOf(matrix.getContextRisk())));
        }
        for (ReidentificationThreshold threshold : thresholds) {
            signature.add(String.join("|", "threshold", normalizeKey(threshold.getRiskClassification()),
                    String.valueOf(threshold.getThresholdValue())));
        }
        signature.sort(Comparator.naturalOrder());
        return signature;
    }
}
