package org.bihealth.mi.risk_assessment_api.dto.response.dataset;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;

/**
 * Represents the assessed risk scores for a single attribute (column) in an API response.
 * This DTO shows the default risk profile for a column.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentAttributeResponseDTO {
    // Attribute assessment ID and underlying dataset attribute ID. The first one is null if
    // the column was added after the assessment.
    private Long id;
    private Long attributeId;

    // Column display name.
    private String name;
    private String dataType;

    // Default direct identifier flag for this dataset assessment.
    private Boolean directIdentifier;

    // Excluded columns are neither scored nor classified.
    private Boolean excluded;

    // Default S/R/A/D metric values for this attribute.
    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    /**
     * Constructor to map a column and its ratings to this DTO.
     *
     * @param column The column of the dataset.
     * @param entity Its ratings; null if the column was added after the assessment.
     */
    public DatasetTableAssessmentAttributeResponseDTO(
            DatasetTableAttribute column,
            DatasetTableAssessmentAttribute entity
    ) {
        this.attributeId = column.getId();
        this.name        = column.getName();
        this.dataType    = column.getDataType().name();
        this.excluded    = column.isExcluded();

        if (entity == null) {
            this.directIdentifier = false;
            return;
        }
        this.id                 = entity.getId();
        this.directIdentifier   = entity.isDirectIdentifier();
        this.sensitivity        = entity.getSensitivity();
        this.replicability      = entity.getReplicability();
        this.availability       = entity.getAvailability();
        this.distinguishability = entity.getDistinguishability();
    }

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
}
