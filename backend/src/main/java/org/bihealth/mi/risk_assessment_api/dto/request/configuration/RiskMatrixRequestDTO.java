package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import lombok.Data;
import java.util.Map;

/**
 * One rule of the risk matrix in a configuration request. If the categories are in the listed
 * bands, {@code contextRisk} is used as the attack probability.
 */
@Data
public class RiskMatrixRequestDTO {
    // Not used; every save creates new rules.
    private Long id;

    // Required band for each category code, e.g. {"CONTROLS": "LOW", "LIKELIHOOD": "HIGH"}. Upper
    // and lower case and surrounding spaces do not matter.
    private Map<String, String> conditions;

    private Double contextRisk;
}
