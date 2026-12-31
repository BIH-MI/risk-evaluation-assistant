package org.bihealth.mi.risk_assessment_api.model.assessment.activity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.*;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessment;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.util.ArrayList;
import java.util.List;

/**
 * Attribute ratings of one table that apply only to one activity. The linked
 * {@link DatasetTableAssessment} contains the original ratings.
 */
@Entity
@Table(name = "data_sharing_activity_table_assessments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class DataSharingActivityTableAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "data_sharing_activity_id", nullable = false)
    @JsonBackReference
    private DataSharingActivity dataSharingActivity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_id", nullable = false)
    private DatasetTableAssessment table;

    @OneToMany(
            mappedBy = "tableAssessment",
            cascade = CascadeType.ALL,
            orphanRemoval = true,
            fetch = FetchType.LAZY
    )
    @JsonManagedReference
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<DataSharingActivityTableAssessmentAttribute> attributes = new ArrayList<>();
}
