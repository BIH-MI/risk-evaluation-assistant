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
 * Represents a top-level Dataset in a client-friendly format for API responses.
 * This DTO includes the dataset's metadata, its tables, and a list of IDs for its assessments.
 */
@Getter
public class DatasetResponseDTO extends EditableRecordResponseDTO {
    // Users with explicit access to the dataset.
    private final Set<String> sharedUsernames;

    // Assessment IDs are enough for list views to link to existing assessments.
    private final List<Long> assessmentIds;

    // Full table schema returned with the dataset.
    private final List<DatasetTableResponseDTO> tables;

    /**
     * Constructor to map a Dataset entity to this DTO.
     *
     * @param entity      The Dataset entity from the database.
     * @param permissions What the current user may do with the dataset.
     */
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
