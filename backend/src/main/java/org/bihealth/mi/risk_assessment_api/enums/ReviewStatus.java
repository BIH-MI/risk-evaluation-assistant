package org.bihealth.mi.risk_assessment_api.enums;

/**
 * Administrative review state of a data-sharing activity.
 *
 * <p>ACCEPTED only records that the assessment was reviewed. It neither certifies
 * anonymity nor authorizes a release.</p>
 */
public enum ReviewStatus {
    UNDER_REVIEW,
    NEEDS_CHANGES,
    ACCEPTED
}
