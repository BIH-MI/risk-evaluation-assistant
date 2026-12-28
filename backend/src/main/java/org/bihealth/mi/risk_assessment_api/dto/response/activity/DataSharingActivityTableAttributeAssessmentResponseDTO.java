package org.bihealth.mi.risk_assessment_api.dto.response.activity;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessmentAttribute;

/**
 * Represents a single, activity-specific attribute assessment in an API response.
 * This shows the overridden risk scores for one column in a specific data share.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityTableAttributeAssessmentResponseDTO {
    // Activity-specific attribute assessment ID.
    private Long id;

    // Underlying DatasetTableAttribute ID.
    private Long attributeId;

    // DatasetTableAssessmentAttribute ID this activity override points to.
    private Long tableAssessmentAttributeId;

    // Column name.
    private String name;
    private String dataType;

    // Activity-specific S/R/A/D metric values.
    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    // Direct identifier flag exposed as isDirectIdentifier in JSON.
    private Boolean directIdentifier;

    // Excluded columns are neither scored nor classified.
    private Boolean excluded;

    /**
     * Preserves the frontend-facing JSON property name {@code isDirectIdentifier}.
     */
    @JsonProperty("isDirectIdentifier")
    public Boolean getDirectIdentifier() {
        return directIdentifier;
    }

    /**
     * Uses the JSON property name {@code isExcluded} that the frontend reads.
     */
    @JsonProperty("isExcluded")
    public Boolean getExcluded() {
        return excluded;
    }

    /**
     * Constructor to map a DataSharingActivityTableAssessmentAttribute entity to this DTO.
     *
     * @param attr The entity to map from.
     */
    public DataSharingActivityTableAttributeAssessmentResponseDTO(
            DataSharingActivityTableAssessmentAttribute attr
    ) {
        this.id = attr.getId();
        this.attributeId = attr.getTableAssessmentAttribute().getAttribute().getId();
        this.tableAssessmentAttributeId = attr.getTableAssessmentAttribute().getId();
        this.name = attr.getTableAssessmentAttribute().getAttribute().getName();
        this.dataType = attr.getTableAssessmentAttribute().getAttribute().getDataType().name();
        this.sensitivity = attr.getSensitivity();
        this.replicability = attr.getReplicability();
        this.availability = attr.getAvailability();
        this.distinguishability = attr.getDistinguishability();
        this.directIdentifier   = attr.isDirectIdentifier();
        this.excluded = attr.getTableAssessmentAttribute().getAttribute().isExcluded();
    }
}
