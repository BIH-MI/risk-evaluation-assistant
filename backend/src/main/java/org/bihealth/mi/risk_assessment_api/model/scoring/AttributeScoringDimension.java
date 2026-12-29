package org.bihealth.mi.risk_assessment_api.model.scoring;

/**
 * Attribute-level scoring dimensions used for S/R/A/D assessment.
 *
 * <p>The enum names are stored in the database, while {@code apiKey} is the
 * lower-case key used by request and response DTOs.</p>
 */
public enum AttributeScoringDimension {
    REPLICABILITY("replicability"),
    AVAILABILITY("availability"),
    DISTINGUISHABILITY("distinguishability"),
    SENSITIVITY("sensitivity");

    private final String apiKey;

    AttributeScoringDimension(String apiKey) {
        this.apiKey = apiKey;
    }

    public String getApiKey() {
        return apiKey;
    }
}
