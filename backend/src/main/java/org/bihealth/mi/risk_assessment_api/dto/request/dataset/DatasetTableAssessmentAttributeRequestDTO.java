package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Rating of one attribute in a dataset assessment. An activity can replace it with its own rating.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentAttributeRequestDTO {
    // Not used; attributeId identifies the entry.
    private Long id;

    // ID of the rated attribute (DatasetTableAttribute).
    private Long attributeId;

    @JsonProperty("isDirectIdentifier")
    private Boolean isDirectIdentifier;

    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    /**
     * Keeps the JSON name {@code isDirectIdentifier}. The value can be null.
     */
    public Boolean getIsDirectIdentifier() { return isDirectIdentifier; }

    public void setIsDirectIdentifier(Boolean isDirectIdentifier) {
        this.isDirectIdentifier = isDirectIdentifier;
    }
}
