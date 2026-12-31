package org.bihealth.mi.risk_assessment_api.model.assessment.dataset;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.model.assessment.AttributeRating;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/**
 * Rating of one attribute in a dataset assessment. Activities can replace it with their own rating.
 */
@Getter
@Setter
@Entity
@Table(name = "dataset_table_assessment_attributes")
public class DatasetTableAssessmentAttribute implements AttributeRating {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assessment_id", nullable = false)
    @JsonBackReference
    private DatasetTableAssessment assessment;

     @ManyToOne(fetch = FetchType.LAZY)
     @JoinColumn(name = "dataset_table_attribute_id", nullable = false)
     @JsonBackReference
     private DatasetTableAttribute attribute;

    // True when the column directly identifies a person.
    @Column(name = "is_direct_identifier", nullable = false)
    private boolean isDirectIdentifier;

    // The ratings are null for direct identifiers and excluded columns, which are not rated.
    @Column(name = "sensitivity", nullable = true)
    private Double sensitivity;

    @Column(name = "replicability", nullable = true)
    private Double replicability;

    @Column(name = "availability", nullable = true)
    private Double availability;

    @Column(name = "distinguishability", nullable = true)
    private Double distinguishability;

    /**
     * Required by JPA.
     */
    public DatasetTableAssessmentAttribute() {}

    /**
     * Tells whether the column still has to be rated. Direct identifiers and excluded
     * columns are not rated.
     */
    public boolean isRatingMissing() {
        return !hasAllScores() && !isDirectIdentifier && !attribute.isExcluded();
    }
}
