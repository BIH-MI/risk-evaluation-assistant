package org.bihealth.mi.risk_assessment_api.dto.request.activity;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

/**
 * Attribute ratings of one table that apply only to this activity. They replace the ratings of the
 * dataset assessment.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityTableAssessmentRequestDTO {
    // Not used; tableId identifies the entry.
    private Long id;

    // ID of the table assessment in the dataset assessment, not of the table itself.
    private Long tableId;

    private List<DataSharingActivityTableAttributeAssessmentRequestDTO> attributes;
}
