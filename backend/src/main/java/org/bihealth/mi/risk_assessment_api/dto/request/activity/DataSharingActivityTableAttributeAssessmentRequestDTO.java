package org.bihealth.mi.risk_assessment_api.dto.request.activity;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Rating of one attribute that applies only to this activity.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityTableAttributeAssessmentRequestDTO {
    // Not used; attributeId identifies the entry.
    private Long id;

    // ID of the attribute assessment in the dataset assessment, not of the attribute itself.
    private Long attributeId;

    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    private Boolean directIdentifier;

    /**
     * The client uses the JSON name {@code isDirectIdentifier}.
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
