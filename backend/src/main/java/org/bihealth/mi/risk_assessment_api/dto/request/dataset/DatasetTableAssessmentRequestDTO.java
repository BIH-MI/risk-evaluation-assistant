package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

/**
 * Attribute ratings of one table in a dataset assessment request.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentRequestDTO {
    // Not used; tableId identifies the entry.
    private Long id;

    // ID of the rated table (DatasetTable).
    private Long tableId;

    private List<DatasetTableAssessmentAttributeRequestDTO> attributes;
}
