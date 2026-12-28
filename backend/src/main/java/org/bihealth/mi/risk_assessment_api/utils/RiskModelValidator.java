package org.bihealth.mi.risk_assessment_api.utils;

import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.configuration.ReidentificationThreshold;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskMatrix;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Rejects configuration values that would lead to wrong or ambiguous
 * recommendations.
 *
 * <p>This applies to drafts, too. Missing parts are allowed here, because a draft can
 * be saved before it is finished. {@link ConfigurationCompletenessValidator} checks them
 * when it is published.</p>
 */
public final class RiskModelValidator {

    // Bands are defined on the normalized score scale.
    private static final double LOWEST_SCORE = 0.0;
    private static final double HIGHEST_SCORE = 100.0;

    // A class of one record would be no protection at all.
    private static final int SMALLEST_CLASS_SIZE = 2;

    private RiskModelValidator() {
    }

    /**
     * @throws IllegalArgumentException with a message for the user if a value is invalid
     */
    public static void validate(ConfigurationVersion version) {
        version.getRiskCategories().forEach(RiskModelValidator::validateBands);
        validateMatrix(version.getRiskMatrices());
        validateThresholds(version.getReidThresholds());
        validateMinimumClassSize(version.getMinimumEquivalenceClassSize());
    }

    private static void validateMinimumClassSize(Integer classSize) {
        if (classSize != null && classSize < SMALLEST_CLASS_SIZE) {
            throw new IllegalArgumentException("A minimum equivalence class size of at least "
                    + SMALLEST_CLASS_SIZE + " is required.");
        }
    }

    /**
     * Every normalized score must belong to exactly one band of its category.
     */
    private static void validateBands(RiskCategory category) {
        List<RiskBand> bands = RiskModelRules.sortedBands(category);
        if (bands.isEmpty()) {
            return;
        }

        Set<String> labels = new HashSet<>();
        double expectedMinimum = LOWEST_SCORE;
        for (RiskBand band : bands) {
            if (!labels.add(RiskModelRules.normalizeKey(band.getLabel()))) {
                throw new IllegalArgumentException("The risk band '" + band.getLabel() + "' of category '"
                        + category.getCode() + "' is defined more than once.");
            }
            if (band.getRangeMinimum() != expectedMinimum || !(band.getRangeMaximum() > band.getRangeMinimum())) {
                throw incompleteBands(category);
            }
            expectedMinimum = band.getRangeMaximum();
        }
        if (expectedMinimum != HIGHEST_SCORE) {
            throw incompleteBands(category);
        }
    }

    private static IllegalArgumentException incompleteBands(RiskCategory category) {
        return new IllegalArgumentException("The risk bands of category '" + category.getCode()
                + "' must cover 0% to 100% without gaps or overlaps.");
    }

    private static void validateMatrix(List<RiskMatrix> matrices) {
        Set<Map<String, String>> knownConditions = new HashSet<>();
        for (RiskMatrix matrix : matrices) {
            Map<String, String> conditions = RiskModelRules.normalizedConditions(matrix);
            if (!knownConditions.add(conditions)) {
                throw new IllegalArgumentException("The risk matrix contains more than one entry for "
                        + conditions + ".");
            }
            if (!RiskModelRules.isUsableProbability(matrix.getContextRisk())) {
                throw new IllegalArgumentException("The attack probability for " + conditions
                        + " must be greater than 0% and at most 100%.");
            }
        }
    }

    private static void validateThresholds(List<ReidentificationThreshold> thresholds) {
        Set<String> knownClassifications = new HashSet<>();
        for (ReidentificationThreshold threshold : thresholds) {
            String classification = threshold.getRiskClassification();
            if (!knownClassifications.add(RiskModelRules.normalizeKey(classification))) {
                throw new IllegalArgumentException("The risk threshold for '" + classification
                        + "' is defined more than once.");
            }
            if (!RiskModelRules.isUsableProbability(threshold.getThresholdValue())) {
                throw new IllegalArgumentException("The risk threshold for '" + classification
                        + "' must be greater than 0% and at most 100%.");
            }
        }
    }
}
