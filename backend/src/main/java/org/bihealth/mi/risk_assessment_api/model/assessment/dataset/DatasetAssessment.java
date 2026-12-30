package org.bihealth.mi.risk_assessment_api.model.assessment.dataset;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystem;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystemVersion;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Represents a high-level risk assessment performed on an entire Dataset.
 * This entity links a Dataset to its questionnaire answers and its more granular
 * table-level assessments.
 *
 * <p>Dataset assessments provide the data-side inputs for risk calculation,
 * including category classifications such as IMPACT.</p>
 */
@Getter
@Setter
@Entity
@Table(name = "dataset_assessments")
public class DatasetAssessment extends BaseAssessment {

    // Dataset being assessed.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dataset_id", nullable = false)
    @JsonBackReference
    private Dataset dataset;

    // Attribute scoring system selected when this assessment was created.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attribute_scoring_system_id")
    private AttributeScoringSystem attributeScoringSystem;

    // Immutable version that preserves the exact score options used.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attribute_scoring_system_version_id")
    private AttributeScoringSystemVersion attributeScoringSystemVersion;

    // Assessment-local thresholds initialized from the selected scoring system.
    @Column(name = "attribute_identifiability_threshold")
    private Double attributeIdentifiabilityThreshold;

    @Column(name = "attribute_sensitivity_threshold")
    private Double attributeSensitivityThreshold;

    // Default table/attribute risk metadata captured for this dataset assessment.
    @OneToMany(
            mappedBy       = "datasetAssessment",
            cascade        = CascadeType.ALL,
            orphanRemoval  = true
    )
    @JsonManagedReference
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<DatasetTableAssessment> tableAssessments = new ArrayList<>();

    @Override
    public Dataset assessedRecord() {
        return dataset;
    }

    /**
     * Lists the current columns of the dataset that still have to be rated. A column that
     * was added after the assessment has no entry, and one that was included again has an
     * entry without ratings.
     */
    public List<DatasetTableAttribute> findUnratedColumns() {
        Set<Long> assessedIds = tableAssessments.stream()
                .flatMap(table -> table.getAttributes().stream())
                .filter(rating -> !rating.isRatingMissing())
                .map(rating -> rating.getAttribute().getId())
                .collect(Collectors.toSet());

        return dataset.getTables().stream()
                .flatMap(table -> table.getAttributes().stream())
                .filter(column -> !column.isExcluded() && !assessedIds.contains(column.getId()))
                .toList();
    }
}
