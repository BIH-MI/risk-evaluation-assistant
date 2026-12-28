package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Represents the specific risk scores for a single table attribute (column)
 * within a dataset assessment.
 *
 * <p>These values are the default attribute-level risk profile used by a
 * dataset assessment before any data-sharing-activity-specific overrides.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentAttributeRequestDTO {
    // Existing attribute assessment ID when updating.
    private Long id;

    // DatasetTableAttribute ID being assessed.
    private Long attributeId;

    // JSON field expected by the frontend for direct identifier status.
    @JsonProperty("isDirectIdentifier")
    private Boolean isDirectIdentifier;

    // S/R/A/D metric values used by dataset attribute assessment screens.
    private Double sensitivity;
    private Double replicability;
    private Double availability;
    private Double distinguishability;

    /**
     * Explicit getter preserves the JSON property name {@code isDirectIdentifier}
     * while keeping the backing field nullable.
     */
    public Boolean getIsDirectIdentifier() { return isDirectIdentifier; }

    /**
     * Explicit setter preserves compatibility with frontend payload naming.
     */
    public void setIsDirectIdentifier(Boolean isDirectIdentifier) {
        this.isDirectIdentifier = isDirectIdentifier;
    }
}
