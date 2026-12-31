package org.bihealth.mi.risk_assessment_api.model.scoring;

/**
 * Dimensions in which attributes are rated.
 *
 * <p>The enum names are stored in the database, while {@code apiKey} is used in requests and
 * responses.</p>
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
