package org.bihealth.mi.risk_assessment_api.enums;

/**
 * Relation between a risk configuration and the publication it refers to.
 */
public enum ConfigurationOrigin {
    // All parameters are taken from the cited source without changes.
    PUBLISHED,
    // Published parameters are combined with values defined for REA or an institution.
    ADAPTED,
    // Parameters were defined by the institution itself.
    CUSTOM
}
