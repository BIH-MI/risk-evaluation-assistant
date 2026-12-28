package org.bihealth.mi.risk_assessment_api.dto.request.activity;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;

import java.util.List;
import java.util.Set;

/**
 * Represents the top-level request payload for creating or updating a DataSharingActivity.
 * It contains all the necessary information to link dataset and recipient assessments.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataSharingActivityRequestDTO {
    // Version of the activity that the client loaded; required for updates.
    private Long version;

    // User-facing name of the data sharing scenario.
    private String name;

    // Optional description of the sharing purpose or context.
    private String description;

    @NotNull(message = "Release model is required.")
    private ReleaseModel releaseModel;

    // Additional users who should be able to view this activity.
    private Set<String> sharedUsernames;

    // Selected dataset. The assessment has to belong to it.
    @NotNull(message = "Dataset is required.")
    private Long datasetId;

    // Dataset assessment selected as the data-side input.
    @NotNull(message = "Dataset assessment is required.")
    private Long datasetAssessmentId;

    // Selected recipient; required for non-public releases only.
    private Long recipientId;

    // Recipient assessment selected as the recipient/context-side input. Only public
    // releases can name a recipient without it.
    private Long recipientAssessmentId;

    // Optional activity-specific table overrides.
    private List<DataSharingActivityTableAssessmentRequestDTO> tableAssessments;

    // Review status after an update; null keeps the current one. New activities always
    // start under review.
    private ReviewStatus reviewStatus;

    // Versions of the linked assessments that the user has seen; required for
    // acceptance.
    private Long datasetAssessmentVersion;
    private Long recipientAssessmentVersion;
}
