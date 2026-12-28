package org.bihealth.mi.risk_assessment_api.model.activity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.enums.ReviewChangeReason;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One entry in the review history of a {@link DataSharingActivity}.
 *
 * <p>Entries are only added and never changed, so earlier decisions stay
 * traceable. The latest entry describes the current review.</p>
 */
@Getter
@Setter
@Entity
@Table(name = "activity_review_entries")
public class ActivityReviewEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private DataSharingActivity activity;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ReviewStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "reason", nullable = false, length = 30)
    private ReviewChangeReason reason;

    // Optional explanation entered by the reviewer.
    @Column(name = "review_comment", length = 2000)
    private String comment;

    // Optional reminder. REA displays the date but does not act on it.
    @Column(name = "next_reassessment_date")
    private LocalDate nextReassessmentDate;

    // User who set the status or whose change returned the activity to review.
    @Column(name = "username", nullable = false)
    private String username;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    // The accepted state. Null for other decisions and for acceptances that were
    // recorded before snapshots existed.
    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @JoinColumn(name = "snapshot_id")
    private ActivitySnapshot snapshot;
}
