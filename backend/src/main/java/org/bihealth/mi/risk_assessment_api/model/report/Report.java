package org.bihealth.mi.risk_assessment_api.model.report;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.model.AuditableEntity;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/**
 * Earlier result of a data sharing activity.
 *
 * <p>An earlier version of REA updated existing assessments to a newer methodology and stored the
 * previous results here. New records are no longer created, but the existing ones are still
 * shown.</p>
 */
@Getter
@Setter
@Entity
@Table(name = "reports")
public class Report extends AuditableEntity {

    // Attack probability P_attack.
    @Column(name = "context_risk")
    private Double contextRisk;

    // Re-identification threshold T of the impact class.
    @Column(name = "risk_threshold")
    private Double riskThreshold;

    // Calculated threshold R_anonymization for the anonymized data.
    @Column(name = "maximum_data_risk")
    private Double maximumDataRisk;

    @Column(name = "motives_capacity_normalized_score")
    private Double motivesCapacityNormalizedScore;

    @Column(name = "motives_capacity_classification")
    private String motivesCapacityClassification;


    @Column(name = "mitigating_controls_normalized_score")
    private Double mitigatingControlsNormalizedScore;

    @Column(name = "mitigating_controls_classification")
    private String mitigatingControlsClassification;

    @Column(name = "invasion_privacy_normalized_score")
    private Double invasionPrivacyNormalizedScore;

    @Column(name = "invasion_privacy_classification")
    private String invasionPrivacyClassification;

    // Assessments that this result was calculated from. They are stored as plain IDs, because the
    // activity itself links the updated assessments.
    @Column(name = "dataset_assessment_id")
    private Long datasetAssessmentId;

    @Column(name = "recipient_assessment_id")
    private Long recipientAssessmentId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "data_sharing_activity_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private DataSharingActivity dataSharingActivity;

    /**
     * Required by JPA.
     */
    public Report() {}
}
