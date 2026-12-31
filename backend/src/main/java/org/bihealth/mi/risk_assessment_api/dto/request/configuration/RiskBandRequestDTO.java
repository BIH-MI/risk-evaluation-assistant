package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * One band of a category in a configuration request. A band assigns a label such as LOW, MEDIUM, or
 * HIGH to a range of normalized scores. Matrix rules and thresholds refer to these labels.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RiskBandRequestDTO {
    private String label;

    private String description;

    // Range of the normalized score from 0 to 100. The maximum belongs to the next band; only the
    // highest band includes it.
    private double rangeMinimum;

    private double rangeMaximum;

    // Stored for completeness. The user interface uses its own colors.
    private String color;
}
