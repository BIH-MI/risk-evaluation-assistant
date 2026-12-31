package org.bihealth.mi.risk_assessment_api.dto.request.scoring;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Optional name for the copy of a scoring system.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AttributeScoringSystemDuplicateRequestDTO {
    private String name;
}
