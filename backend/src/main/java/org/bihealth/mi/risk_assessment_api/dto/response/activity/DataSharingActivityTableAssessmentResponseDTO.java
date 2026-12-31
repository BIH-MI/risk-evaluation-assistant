package org.bihealth.mi.risk_assessment_api.dto.response.activity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessment;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Attribute ratings of one table that apply only to this activity.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityTableAssessmentResponseDTO {
    private Long id;

    // ID of the table assessment in the dataset assessment, not of the table itself.
    private Long tableId;

    private String tableName;

    private List<DataSharingActivityTableAttributeAssessmentResponseDTO> attributes;

    public DataSharingActivityTableAssessmentResponseDTO(
            DataSharingActivityTableAssessment ta
    ) {
        this.id = ta.getId();
        this.tableId = ta.getTable().getId();
        this.tableName = ta.getTable().getTable().getName();
        this.attributes = ta.getAttributes().stream()
                .sorted(Comparator.comparing(attr ->
                        attr.getTableAssessmentAttribute().getAttribute().getId()))
                .map(DataSharingActivityTableAttributeAssessmentResponseDTO::new)
                .collect(Collectors.toList());
    }
}
