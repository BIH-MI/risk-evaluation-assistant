package org.bihealth.mi.risk_assessment_api.model.assessment.activity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.*;
import org.bihealth.mi.risk_assessment_api.model.assessment.AttributeRating;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;

/**
 * Rating of one attribute that applies only to one activity. The linked
 * {@link DatasetTableAssessmentAttribute} contains the original rating.
 */
@Entity
@Table(name = "data_sharing_activity_table_assessment_attributes")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class DataSharingActivityTableAssessmentAttribute implements AttributeRating {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_assessment_id", nullable = false)
    @JsonBackReference
    private DataSharingActivityTableAssessment tableAssessment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_assessment_attribute_id", nullable = false)
    @JsonBackReference
    private DatasetTableAssessmentAttribute tableAssessmentAttribute;

    @Column(name = "sensitivity", nullable = true)
    private Double sensitivity;

    @Column(name = "replicability", nullable = true)
    private Double replicability;

    @Column(name = "availability", nullable = true)
    private Double availability;

    @Column(name = "distinguishability", nullable = true)
    private Double distinguishability;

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
