package org.bihealth.mi.risk_assessment_api.dto.response.dataset;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;

/**
 * Rating of one attribute in a dataset assessment.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentAttributeResponseDTO {
    // Attribute assessment ID and underlying dataset attribute ID. The first one is null if
    // the column was added after the assessment.
    private Long id;
    private Long attributeId;

    private String name;
    private String dataType;

    private Boolean directIdentifier;

    // Excluded columns are neither scored nor classified.
    private Boolean excluded;

    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    /**
     * @param entity ratings of the column; null if the column was added after the assessment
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
}
