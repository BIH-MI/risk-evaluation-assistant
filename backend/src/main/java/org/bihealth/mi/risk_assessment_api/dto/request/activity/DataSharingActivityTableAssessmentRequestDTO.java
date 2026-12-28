package org.bihealth.mi.risk_assessment_api.dto.request.activity;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

/**
 * Represents the assessment of a single table within a data sharing activity request.
 * This is used when a user wants to provide specific risk scores for a table that
 * override the default scores in the master DatasetAssessment.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityTableAssessmentRequestDTO {
    // Existing activity-specific table assessment ID when updating.
    private Long id;

    // ID of the dataset table assessment being overridden in this activity.
    private Long tableId;

    // Activity-specific attribute overrides for the selected table.
    private List<DataSharingActivityTableAttributeAssessmentRequestDTO> attributes;
}
