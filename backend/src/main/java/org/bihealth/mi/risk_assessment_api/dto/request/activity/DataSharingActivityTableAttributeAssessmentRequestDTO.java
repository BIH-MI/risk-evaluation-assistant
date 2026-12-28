package org.bihealth.mi.risk_assessment_api.dto.request.activity;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Represents the specific risk scores for a single table attribute (column)
 * within the context of a data sharing activity.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityTableAttributeAssessmentRequestDTO {
    // Existing activity-specific attribute assessment ID when updating.
    private Long id;

    // ID of the dataset attribute assessment being overridden.
    private Long attributeId;

    // Activity-specific S/R/A/D metric values.
    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    // Whether this column should be treated as a direct identifier in this activity.
    private Boolean directIdentifier;

    /**
     * Keeps the JSON property name aligned with frontend payloads that send
     * {@code isDirectIdentifier}.
     */
    @JsonProperty("isDirectIdentifier")
    public Boolean getDirectIdentifier() {
        return directIdentifier;
    }

    @JsonProperty("isDirectIdentifier")
    public void setDirectIdentifier(Boolean directIdentifier) {
        this.directIdentifier = directIdentifier;
    }
}
