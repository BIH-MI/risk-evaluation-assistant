package org.bihealth.mi.risk_assessment_api.dto.response.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;


/**
 * Represents a single attribute (column) of a dataset table in an API response.
 * This DTO is used to describe the basic properties of a column.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAttributeResponseDTO {
    // DatasetTableAttribute ID.
    private Long id;

    // Column name and data type.
    private String name;
    private String dataType;

    // Header of the column in the imported file; null if it is not known.
    private String originalColumnName;

    // Statistical level of measurement; null if it was never recorded.
    private MeasurementScale measurementScale;

    // Whether this column is excluded from relevant processing.
    private boolean excluded;

    // Aggregate statistics; null for datasets that were never profiled. The
    // distinct and singleton counts ignore missing values.
    private Long recordCount;
    private Long missingCount;
    private Long distinctNonMissingValueCount;
    private Long singletonNonMissingRecordCount;

    /**
     * Constructor to map a DatasetTableAttribute entity to this DTO.
     *
     * @param entity The entity to map from.
     */
    public DatasetTableAttributeResponseDTO(DatasetTableAttribute entity) {
        mapSchema(entity);
        mapStatistics(entity);
    }

    private void mapSchema(DatasetTableAttribute entity) {
        this.id = entity.getId();
        this.name = entity.getName();
        this.originalColumnName = entity.getOriginalColumnName();
        this.dataType = entity.getDataType().name();
        this.measurementScale = entity.getMeasurementScale();
        this.excluded = entity.isExcluded();
    }

    private void mapStatistics(DatasetTableAttribute entity) {
        this.recordCount = entity.getRecordCount();
        this.missingCount = entity.getMissingCount();
        this.distinctNonMissingValueCount = entity.getDistinctNonMissingValueCount();
        this.singletonNonMissingRecordCount = entity.getSingletonNonMissingRecordCount();
    }
}
