package org.bihealth.mi.risk_assessment_api.model.activity;

/**
 * Who can receive the released data. This decides which attack probability applies.
 */
public enum ReleaseModel {
    // Only the assessed recipient receives the data; its assessment determines the
    // attack probability.
    NON_PUBLIC,
    // Access has conditions, such as a registration, but recipients are not assessed.
    // REA uses an attack probability of 100% as a conservative policy.
    SEMI_PUBLIC,
    // Anyone can access the data, so the attack probability is 100%.
    PUBLIC
}
