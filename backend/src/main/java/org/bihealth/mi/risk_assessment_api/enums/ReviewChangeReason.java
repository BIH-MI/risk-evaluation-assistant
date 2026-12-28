package org.bihealth.mi.risk_assessment_api.enums;

/**
 * Explains why the review status of a data-sharing activity was set.
 */
public enum ReviewChangeReason {
    // First entry of a new activity, which always starts under review.
    ACTIVITY_CREATED,
    // Set on purpose by an authorized user.
    REVIEWER_DECISION,
    // An accepted activity returned to review because one of its inputs changed: its
    // settings, its manual threshold, an assessment, or the risk configuration.
    MATERIAL_CHANGE,
    // Set by an earlier version of REA that updated activities to a newer methodology
    // automatically. No longer assigned, but still part of recorded histories.
    METHODOLOGY_UPDATE
}
