package org.bihealth.mi.risk_assessment_api.model.assessment.dataset;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.exception.RefusedActionException;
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
 * Assessment of a dataset: the answers to the questionnaire and the ratings of its attributes.
 */
@Getter
@Setter
@Entity
@Table(name = "dataset_assessments")
public class DatasetAssessment extends BaseAssessment {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dataset_id", nullable = false)
    @JsonBackReference
    private Dataset dataset;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attribute_scoring_system_id")
    private AttributeScoringSystem attributeScoringSystem;

    // The version keeps the score options that were available when the assessment was created.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attribute_scoring_system_version_id")
    private AttributeScoringSystemVersion attributeScoringSystemVersion;

    // Copied from this scoring system version.
    @Column(name = "attribute_identifiability_threshold")
    private Double attributeIdentifiabilityThreshold;

    @Column(name = "attribute_sensitivity_threshold")
    private Double attributeSensitivityThreshold;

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
     * The same applies to an archived scoring system. Earlier versions of an active one stay
     * valid, because assessments keep the version they were made with.
     */
    @Override
    public void requireAvailableConfiguration() {
        super.requireAvailableConfiguration();
        if (attributeScoringSystem != null && !attributeScoringSystem.isActive()) {
            throw new RefusedActionException("SCORING_SYSTEM_UNAVAILABLE",
                    "The attribute scoring system of the assessment is no longer available for new assessments.");
        }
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
