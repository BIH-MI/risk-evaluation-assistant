package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import lombok.Data;

/**
 * Re-identification threshold for one impact class in a configuration request. It is the value
 * {@code T} in {@code R_anonymization = min(1, T / P_attack)}.
 */
@Data
public class ReidThresholdRequestDTO {
    // Not used; every save creates new thresholds.
    private Long id;

    // Label of the impact class that the threshold applies to.
    private String riskClassification;

    private Double thresholdValue;
}
