package org.bihealth.mi.risk_assessment_api.enums;

/**
 * Missing, contradictory, or invalid inputs that prevent an anonymization
 * recommendation.
 */
public enum IncompleteReason {
    RELEASE_MODEL_MISSING,
    DATASET_ASSESSMENT_MISSING,
    RECIPIENT_ASSESSMENT_MISSING,
    // Dataset and recipient were assessed with different risk models.
    CONFIGURATION_MISMATCH,
    REQUIRED_ANSWERS_MISSING,
    // A column was added to the dataset or included again after the assessment.
    ATTRIBUTE_RATINGS_MISSING,
    // A score is not covered by exactly one risk band.
    RISK_BANDS_INVALID,
    IMPACT_CLASSIFICATION_MISSING,
    CONTEXT_CLASSIFICATION_MISSING,
    RISK_THRESHOLD_MISSING,
    RISK_THRESHOLD_DUPLICATED,
    RISK_THRESHOLD_INVALID,
    MANUAL_THRESHOLD_INVALID,
    ATTACK_PROBABILITY_MISSING,
    ATTACK_PROBABILITY_DUPLICATED,
    ATTACK_PROBABILITY_INVALID
}
