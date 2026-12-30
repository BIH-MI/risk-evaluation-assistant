package org.bihealth.mi.risk_assessment_api.model.assessment.activity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.*;
import org.bihealth.mi.risk_assessment_api.model.assessment.AttributeRating;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;

/**
 * Represents the specific, overridden risk scores for a single attribute
 * within the context of a DataSharingActivity.
 *
 * <p>This entity keeps the activity-specific S/R/A/D and direct-identifier
 * values while still pointing back to the dataset assessment attribute that
 * supplied the default values.</p>
 */
@Entity
@Table(name = "data_sharing_activity_table_assessment_attributes")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class DataSharingActivityTableAssessmentAttribute implements AttributeRating {
    // Database primary key for this activity-specific attribute assessment.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    // Parent activity-specific table assessment.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_assessment_id", nullable = false)
    @JsonBackReference
    private DataSharingActivityTableAssessment tableAssessment;

    // Default dataset attribute assessment being overridden or reused.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_assessment_attribute_id", nullable = false)
    @JsonBackReference
    private DatasetTableAssessmentAttribute tableAssessmentAttribute;

    // Activity-specific S/R/A/D metric values.
    @Column(name = "sensitivity", nullable = true)
    private Double sensitivity;

    @Column(name = "replicability", nullable = true)
    private Double replicability;

    @Column(name = "availability", nullable = true)
    private Double availability;

    @Column(name = "distinguishability", nullable = true)
    private Double distinguishability;

    // Activity-specific direct identifier flag.
    @Column(name = "is_direct_identifier", nullable = false)
    private boolean isDirectIdentifier;

    /**
     * Tells whether this entry has no ratings that could replace those of the dataset
     * assessment. This happens if the column was excluded when the activity was saved and
     * has been included again since.
     */
    public boolean isRatingMissing() {
        return !hasAllScores() && !isDirectIdentifier && !tableAssessmentAttribute.getAttribute().isExcluded();
    }

    /**
     * Tells whether the activity changes the rating of the dataset assessment. An activity is
     * saved with the ratings of all columns, so most entries only repeat it.
     */
    public boolean changesRating() {
        return !isRatingMissing() && !ratingValues().equals(tableAssessmentAttribute.ratingValues());
    }
}
