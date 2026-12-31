package org.bihealth.mi.risk_assessment_api.dto.response.activity;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessmentAttribute;

/**
 * Rating of one attribute that applies only to this activity.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityTableAttributeAssessmentResponseDTO {
    private Long id;

    // ID of the rated attribute (DatasetTableAttribute).
    private Long attributeId;

    // ID of the attribute assessment in the dataset assessment. Requests send it as attributeId.
    private Long tableAssessmentAttributeId;

    private String name;
    private String dataType;

    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    private Boolean directIdentifier;

    // Excluded columns are neither scored nor classified.
    private Boolean excluded;

    /**
     * The client uses the JSON name {@code isDirectIdentifier}.
     */
    @JsonProperty("isDirectIdentifier")
    public Boolean getDirectIdentifier() {
        return directIdentifier;
    }

    /**
     * The client uses the JSON name {@code isExcluded}.
     */
    @JsonProperty("isExcluded")
    public Boolean getExcluded() {
        return excluded;
    }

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
