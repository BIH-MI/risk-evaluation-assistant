package org.bihealth.mi.risk_assessment_api.dto.request.activity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Represents a change of the manual risk threshold of a data-sharing activity.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ManualThresholdRequestDTO {
    // Version of the activity that the client loaded.
    private Long version;

    // Replacement for the configured threshold; null removes a saved one.
    private Double manualRiskThreshold;
}
