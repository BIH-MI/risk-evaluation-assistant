package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * One category in a configuration request. It groups questions, defines whether a higher score
 * increases or decreases the risk, and contains the bands for classifying the normalized score.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RiskCategoryRequestDTO {

    // Not used; every save creates new categories.
    private Long id;

    // Stable category code used by questions, matrices, and computation logic.
    private String code;

    private String name;

    // DATASET_ASSESSMENT or RECIPIENT_ASSESSMENT.
    private String assessmentPhase;

    // INCREASES_RISK or DECREASES_RISK: the effect of a higher score.
    private String riskEffect;

    private List<RiskBandRequestDTO> riskBands;
}
