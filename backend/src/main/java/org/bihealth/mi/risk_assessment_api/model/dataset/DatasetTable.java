package org.bihealth.mi.risk_assessment_api.model.dataset;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.model.AuditableEntity;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessment;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.util.*;

/**
 * One table of a dataset with its column definitions.
 */
@Getter
@Setter
@Entity
@Table(name = "dataset_tables")
public class DatasetTable extends AuditableEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dataset_id", nullable = false)
    @JsonBackReference
    private Dataset dataset;

    // Sorted by ID, so that the columns always appear in the same order.
    @OneToMany(mappedBy = "table", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    @JsonManagedReference
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<DatasetTableAttribute> attributes = new ArrayList<>();

    @OneToMany(
            mappedBy = "table",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<DatasetTableAssessment> assessments = new ArrayList<>();

    public DatasetTable(String name, Dataset dataset) {
        this.setName(name);
        this.dataset = dataset;
    }

    /**
     * Required by JPA.
     */
    public DatasetTable() {}
}
