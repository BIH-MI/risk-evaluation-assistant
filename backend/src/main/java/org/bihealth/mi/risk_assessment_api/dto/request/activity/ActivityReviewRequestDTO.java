package org.bihealth.mi.risk_assessment_api.dto.request.activity;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;

import java.time.LocalDate;

/**
 * Represents an administrative review decision for a data-sharing activity.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActivityReviewRequestDTO {
    // Version of the activity that the reviewer has seen.
    private Long version;

    // Versions of the linked assessments that the reviewer has seen; required for
    // acceptance.
    private Long datasetAssessmentVersion;
    private Long recipientAssessmentVersion;

    @NotNull(message = "Review status is required.")
    private ReviewStatus status;

    // Optional explanation of the decision.
    @Size(max = 2000, message = "The review comment must not exceed 2000 characters.")
    private String comment;

    // Optional date on which the activity should be assessed again.
    private LocalDate nextReassessmentDate;
}
