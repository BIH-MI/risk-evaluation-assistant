package org.bihealth.mi.risk_assessment_api.dto.response.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;


/**
 * Response with one attribute (column) of a dataset table.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAttributeResponseDTO {
    private Long id;

    private String name;
    private String dataType;

    // Statistical level of measurement; null if it was never recorded.
    private MeasurementScale measurementScale;

    // Excluded columns are neither rated nor classified.
    private boolean excluded;

    // Aggregate statistics; null for datasets that were never profiled. The
    // distinct and singleton counts ignore missing values.
    private Long recordCount;
    private Long missingCount;
    private Long distinctNonMissingValueCount;
    private Long singletonNonMissingRecordCount;

    public DatasetTableAttributeResponseDTO(DatasetTableAttribute entity) {
        mapSchema(entity);
        mapStatistics(entity);
    }

    private void mapSchema(DatasetTableAttribute entity) {
        this.id = entity.getId();
        this.name = entity.getName();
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
