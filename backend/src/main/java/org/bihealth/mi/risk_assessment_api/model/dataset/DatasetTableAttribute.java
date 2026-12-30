package org.bihealth.mi.risk_assessment_api.model.dataset;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.enums.DataType;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;

/**
 * Represents a single attribute (column) within a DatasetTable.
 *
 * <p>Attributes describe the dataset schema. Attribute assessment entities hold
 * risk metadata such as sensitivity and direct-identifier status.</p>
 */
@Getter
@Setter
@Entity
@Table(name = "dataset_table_attributes")
public class DatasetTableAttribute {
    // Database primary key for this column.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    // Parent table that owns this column.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_id", nullable = false)
    @JsonBackReference
    private DatasetTable table;

    // Column name.
    @Column(name = "name", nullable = false)
    @NotNull
    private String name;

    // Header of the column in the imported CSV file, exactly as it was written there. It
    // stays the same if the column is renamed. Null if the column was entered by hand or was
    // saved before this name was recorded.
    @Column(name = "original_column_name", updatable = false, columnDefinition = "text")
    private String originalColumnName;

    // Stored as an enum name so the schema remains explicit in the database.
    @Column(name = "data_type", nullable = false)
    @Enumerated(EnumType.STRING)
    private DataType dataType;

    // Statistical level of measurement; null if it was never recorded.
    @Column(name = "measurement_scale", length = 20)
    @Enumerated(EnumType.STRING)
    private MeasurementScale measurementScale;

    // Excluded columns remain visible in the schema but can be ignored by workflows.
    @Column(name = "is_excluded", nullable = false)
    private boolean excluded = false;

    // These fields contain descriptive statistics calculated locally in the browser
    // during dataset definition; original values never reach the server. They provide
    // quantitative evidence for later risk assessment but are not final qualitative
    // classifications. Null means that the statistic was never recorded.
    @Column(name = "record_count")
    private Long recordCount;

    @Column(name = "missing_count")
    private Long missingCount;

    // The next two counts ignore missing values. Profiling methods that treat
    // "missing" as a value of its own lead to different numbers.
    @Column(name = "distinct_non_missing_value_count")
    private Long distinctNonMissingValueCount;

    // Number of records whose non-missing value occurs exactly once in the column.
    @Column(name = "singleton_non_missing_record_count")
    private Long singletonNonMissingRecordCount;

    /**
     * Required by JPA.
     */
    public DatasetTableAttribute() {}

    /**
     * Convenience constructor for building a column with its parent table.
     */
    public DatasetTableAttribute(DatasetTable table, String name, DataType dataType) {
        this.table = table;
        this.name = name;
        this.dataType = dataType;
    }
}
