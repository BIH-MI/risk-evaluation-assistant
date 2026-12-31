package org.bihealth.mi.risk_assessment_api.dto.request.risk;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Request for calculating the result of a data sharing activity. The result is not saved.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RiskRequestDTO {
    private Long activityId;

    // Replaces the configured threshold in this calculation only. If it is null, the manual
    // threshold saved with the activity applies or, if there is none, the configured one.
    private Double manualRiskThreshold;
}
