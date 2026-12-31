package org.bihealth.mi.risk_assessment_api.model.dataset;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.enums.DataType;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;

/**
 * One attribute (column) of a dataset table. Its ratings are part of the assessments.
 */
@Getter
@Setter
@Entity
@Table(name = "dataset_table_attributes")
public class DatasetTableAttribute {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_id", nullable = false)
    @JsonBackReference
    private DatasetTable table;

    @Column(name = "name", nullable = false)
    @NotNull
    private String name;

    // Header of the column in the imported CSV file, exactly as it was written there. It
    // stays the same if the column is renamed. Null if the column was entered by hand or was
    // saved before this name was recorded.
    @Column(name = "original_column_name", updatable = false, columnDefinition = "text")
    private String originalColumnName;

    @Column(name = "data_type", nullable = false)
    @Enumerated(EnumType.STRING)
    private DataType dataType;

    // Statistical level of measurement; null if it was never recorded.
    @Column(name = "measurement_scale", length = 20)
    @Enumerated(EnumType.STRING)
    private MeasurementScale measurementScale;

    // Excluded columns stay in the schema, but they are neither rated nor classified.
    @Column(name = "is_excluded", nullable = false)
    private boolean excluded = false;

    // Descriptive statistics that the browser calculates when a dataset is registered. The original
    // values never reach the server. The statistics help with the rating of the attributes but do
    // not replace it. Null means that the statistic was never recorded.
    @Column(name = "record_count")
    private Long recordCount;

    @Column(name = "missing_count")
    private Long missingCount;

    // The next two counts ignore missing values. Tools that treat "missing" as a value of its own
    // lead to different numbers.
    @Column(name = "distinct_non_missing_value_count")
    private Long distinctNonMissingValueCount;

    // Number of records whose non-missing value occurs exactly once in the column.
    @Column(name = "singleton_non_missing_record_count")
    private Long singletonNonMissingRecordCount;

    /**
     * Required by JPA.
     */
    public DatasetTableAttribute() {}

    public DatasetTableAttribute(DatasetTable table, String name, DataType dataType) {
        this.table = table;
        this.name = name;
        this.dataType = dataType;
    }
}
