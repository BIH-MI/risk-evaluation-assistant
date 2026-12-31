package org.bihealth.mi.risk_assessment_api.enums;

/**
 * Risk metric that must not exceed the recommended threshold.
 */
public enum RecommendedRiskMetric {
    // Public and semi-public releases: the highest individual risk, expressed as k-anonymity.
    MAXIMUM_RISK,
    // Non-public releases: the average risk plus independent safeguards.
    AVERAGE_RISK
}
