package org.bihealth.mi.risk_assessment_api.enums;

/**
 * Lifecycle state of a risk configuration.
 *
 * <p>Every configuration starts as a draft and becomes available to all users when an
 * administrator publishes it. Editing a published configuration creates a separate
 * draft, so the published version stays in use until the draft replaces it.</p>
 *
 * <p>The state is independent of {@link ConfigurationOrigin}, which describes where the
 * parameters come from.</p>
 */
public enum ConfigurationStatus {
    // Can still be incomplete. Only administrators see it, and no assessment can use it.
    DRAFT,
    // Available for new assessments. Its content does not change anymore.
    PUBLISHED,
    // No longer available for new assessments, but kept for the existing ones.
    ARCHIVED
}
