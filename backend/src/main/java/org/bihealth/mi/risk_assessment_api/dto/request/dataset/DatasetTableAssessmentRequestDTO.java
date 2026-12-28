package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

/**
 * Represents the assessment of a single table within a larger dataset assessment request.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentRequestDTO {
    // Existing table assessment ID when updating.
    private Long id;

    // DatasetTable ID being assessed.
    private Long tableId;

    // Attribute-level assessments nested under this table assessment.
    private List<DatasetTableAssessmentAttributeRequestDTO> attributes;
}
