package org.bihealth.mi.risk_assessment_api.model.activity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.*;

import org.bihealth.mi.risk_assessment_api.enums.ReviewChangeReason;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.model.EditableEntity;
import org.bihealth.mi.risk_assessment_api.model.Shareable;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/**
 * Represents a data-sharing activity that ties together
 * dataset-level, table-level, and recipient-level assessments.
 *
 * <p>This is the main entity evaluated by the risk endpoint. It combines one
 * dataset assessment with one recipient assessment (required for non-public
 * releases only) and can hold optional activity-specific overrides for
 * table/attribute risk metadata. A public release can also name a recipient that
 * was not assessed.</p>
 */
@Getter
@Setter
@Entity
@Table(name = "data_sharing_activities")
public class DataSharingActivity extends EditableEntity implements Shareable {

    // Null for historical activities whose release model has not been established.
    @Enumerated(EnumType.STRING)
    @Column(name = "release_model", length = 20)
    private ReleaseModel releaseModel;

    // Usernames with explicit access to this activity in addition to the creator.
    @ElementCollection
    @CollectionTable(
            name = "sharing_activity_shared_users",
            joinColumns = @JoinColumn(name = "activity_id")
    )
    @Column(name = "username")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Set<String> sharedUsernames = new HashSet<>();

    // Data-side assessment used for IMPACT/data-risk classification. This and the next two
    // references have no database cascade. Otherwise, deleting an assessment or recipient
    // could remove activities without the check in DependentActivityService.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dataset_assessment_id")
    private DatasetAssessment datasetAssessment;

    // Recipient/context-side assessment used for controls and likelihood classification.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_assessment_id")
    private RecipientAssessment recipientAssessment;

    // Recipient that a public release names without an assessment. Null in all other
    // cases, because an assessment already refers to its recipient.
    @Setter(AccessLevel.NONE)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id")
    private Recipient recipientWithoutAssessment;

    // Administrative review state. Null only for rows created before the column existed.
    // They count as under review until a user decides, see getReviewStatus.
    @Enumerated(EnumType.STRING)
    @Column(name = "review_status", length = 20)
    private ReviewStatus reviewStatus = ReviewStatus.UNDER_REVIEW;

    // All recorded status changes, latest first.
    @OneToMany(mappedBy = "activity", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id DESC")
    private List<ActivityReviewEntry> reviewHistory = new ArrayList<>();

    // Manual replacement for the configured overall risk threshold; null means none.
    @Column(name = "manual_risk_threshold")
    private Double manualRiskThreshold;

    // Optional activity-specific table/attribute overrides.
    @OneToMany(
            mappedBy = "dataSharingActivity",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<DataSharingActivityTableAssessment> tableAssessments = new ArrayList<>();

    /**
     * Returns the selected recipient, whether or not an assessment of it is used.
     */
    public Recipient getRecipient() {
        return recipientAssessment != null ? recipientAssessment.getRecipient() : recipientWithoutAssessment;
    }

    /**
     * Selects a recipient and the assessment of it to use.
     *
     * @param recipient  null if the release has no recipient
     * @param assessment null if the recipient was not assessed
     */
    public void selectRecipient(Recipient recipient, RecipientAssessment assessment) {
        recipientAssessment = assessment;
        recipientWithoutAssessment = assessment == null ? recipient : null;
    }

    /**
     * Treats activities without a stored review state as not yet reviewed.
     */
    public ReviewStatus getReviewStatus() {
        return reviewStatus == null ? ReviewStatus.UNDER_REVIEW : reviewStatus;
    }

    /**
     * Tells whether the activity is accepted or was accepted at any time. Its history keeps
     * the accepted states when it returns to review.
     */
    public boolean wasEverAccepted() {
        return getReviewStatus() == ReviewStatus.ACCEPTED
                || reviewHistory.stream().anyMatch(entry -> entry.getStatus() == ReviewStatus.ACCEPTED);
    }

    /**
     * Sets the review status and adds it to the history.
     *
     * @return the new entry of the history
     */
    public ActivityReviewEntry recordReview(
            ReviewStatus status,
            ReviewChangeReason reason,
            String comment,
            LocalDate nextReassessmentDate,
            String username
    ) {
        ActivityReviewEntry entry = new ActivityReviewEntry();
        entry.setActivity(this);
        entry.setStatus(status);
        entry.setReason(reason);
        entry.setComment(comment);
        entry.setNextReassessmentDate(nextReassessmentDate);
        entry.setUsername(username);

        reviewHistory.add(0, entry);
        reviewStatus = status;
        markModified(username);
        return entry;
    }

    /**
     * Starts the history of a new activity: its creator is responsible for the initial
     * status. Must not be called for stored activities whose history is incomplete,
     * because the entry would state a wrong date.
     */
    public void startReview() {
        recordReview(ReviewStatus.UNDER_REVIEW, ReviewChangeReason.ACTIVITY_CREATED,
                null, null, getCreatorUsername());
    }

    /**
     * Withdraws an earlier acceptance after a material change. A planned
     * reassessment date stays valid.
     *
     * @param username user whose change affected the accepted assessment
     */
    public void reopenReview(String username) {
        if (reviewStatus != ReviewStatus.ACCEPTED) {
            return;
        }
        recordReview(ReviewStatus.UNDER_REVIEW, ReviewChangeReason.MATERIAL_CHANGE,
                null, plannedReassessmentDate(), username);
    }

    /**
     * Returns the reassessment date of the latest review entry; null means none.
     */
    public LocalDate plannedReassessmentDate() {
        return reviewHistory.isEmpty() ? null : reviewHistory.get(0).getNextReassessmentDate();
    }
}
