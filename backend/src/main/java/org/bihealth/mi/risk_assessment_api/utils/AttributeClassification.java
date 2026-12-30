package org.bihealth.mi.risk_assessment_api.utils;

import org.bihealth.mi.risk_assessment_api.model.assessment.AttributeRating;

/**
 * Tells whether a column is a quasi-identifier and whether it is a sensitive attribute.
 *
 * <p>Users mark direct identifiers and excluded columns themselves. Such a column is neither
 * of the two. Null means that the column was not rated or that there is no threshold.</p>
 *
 * <p>The report applies the same rule in the browser, because users can try out other
 * thresholds there: see classifyAttribute in attributeClassification.js. Both have to be
 * changed together. Accepted states contain the classification of this class.</p>
 */
public record AttributeClassification(Boolean quasiIdentifier, Boolean sensitiveAttribute) {

    private static final AttributeClassification NEITHER = new AttributeClassification(false, false);
    private static final AttributeClassification UNKNOWN = new AttributeClassification(null, null);

    /**
     * Compares the scores of a column with the thresholds of its dataset assessment. A score
     * has to exceed its threshold; reaching it is not enough.
     */
    public static AttributeClassification of(
            AttributeRating rating,
            boolean excluded,
            Double identifiabilityThreshold,
            Double sensitivityThreshold
    ) {
        if (excluded || rating.isDirectIdentifier()) {
            return NEITHER;
        }
        if (!rating.hasAllScores()) {
            return UNKNOWN;
        }
        double identifiability =
                rating.getReplicability() + rating.getAvailability() + rating.getDistinguishability();
        return new AttributeClassification(
                exceeds(identifiability, identifiabilityThreshold),
                exceeds(rating.getSensitivity(), sensitivityThreshold));
    }

    private static Boolean exceeds(double score, Double threshold) {
        return threshold == null ? null : score > threshold;
    }
}
