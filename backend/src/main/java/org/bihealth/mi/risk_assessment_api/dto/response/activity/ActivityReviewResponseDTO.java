package org.bihealth.mi.risk_assessment_api.dto.response.activity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.ReviewChangeReason;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.model.activity.ActivityReviewEntry;

import java.time.LocalDate;
import java.time.temporal.Temporal;

/**
 * Represents one status change in the review history of an activity.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActivityReviewResponseDTO {
    private Long id;
    private ReviewStatus status;

    // Tells manual decisions apart from automatic changes.
    private ReviewChangeReason reason;

    private String comment;
    private LocalDate nextReassessmentDate;

    // User responsible for the change and time of the change.
    private String username;
    private Temporal createdAt;

    // Whether the accepted state was recorded and can be requested.
    private boolean hasSnapshot;

    public ActivityReviewResponseDTO(ActivityReviewEntry entry) {
        this.id = entry.getId();
        this.status = entry.getStatus();
        this.reason = entry.getReason();
        this.comment = entry.getComment();
        this.nextReassessmentDate = entry.getNextReassessmentDate();
        this.username = entry.getUsername();
        this.createdAt = entry.getCreationTime();
        this.hasSnapshot = entry.getSnapshot() != null;
    }
}
