package org.bihealth.mi.risk_assessment_api.dto.response.dataset;

import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.dto.response.EditableRecordResponseDTO;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.security.Permissions;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Response with a dataset, its tables, and the IDs of its assessments.
 */
@Getter
public class DatasetResponseDTO extends EditableRecordResponseDTO {
    private final Set<String> sharedUsernames;

    private final List<Long> assessmentIds;

    private final List<DatasetTableResponseDTO> tables;

    public DatasetResponseDTO(Dataset entity, Permissions permissions) {
        super(entity, permissions);
        this.sharedUsernames  = entity.getSharedUsernames();
        this.tables = entity.getTables().stream()
                .map(DatasetTableResponseDTO::new)
                .collect(Collectors.toList());
        this.assessmentIds = entity.getDatasetAssessments().stream()
                .map(DatasetAssessment::getId)
                .collect(Collectors.toList());
    }
}
