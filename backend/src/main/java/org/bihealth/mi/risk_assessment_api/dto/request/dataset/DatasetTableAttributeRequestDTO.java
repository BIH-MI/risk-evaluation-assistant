package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.DataType;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;


/**
 * Represents a single attribute (column) when creating or updating a DatasetTable.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAttributeRequestDTO {
    // Existing attribute ID when updating; omitted for new columns.
    private Long id;

    // Column name as displayed in the dataset schema.
    private String name;

    // Header in the imported file; null if the column was entered by hand. Ignored for
    // existing columns.
    private String originalColumnName;

    // DataType enum name submitted as a string by the frontend.
    private String dataType;

    // Statistical level of measurement; omitted if it is not known.
    private MeasurementScale measurementScale;

    // Excluded columns remain in the schema but are ignored by relevant workflows.
    private Boolean excluded;

    // Aggregate statistics calculated in the browser when the dataset is registered;
    // ignored for existing columns. The distinct and singleton counts ignore missing
    // values.
    private Long recordCount;
    private Long missingCount;
    private Long distinctNonMissingValueCount;
    private Long singletonNonMissingRecordCount;

    /**
     * Converts this DTO into a new, non-persisted DatasetTableAttribute entity.
     *
     * @param table The parent DatasetTable entity this attribute belongs to.
     * @return A new DatasetTableAttribute entity, ready to be saved.
     */
    public DatasetTableAttribute toEntity(DatasetTable table) {
        DatasetTableAttribute attr = new DatasetTableAttribute();
        attr.setTable(table);
        attr.setOriginalColumnName(originalColumnName);
        applySchemaTo(attr);
        applyStatisticsTo(attr);
        return attr;
    }

    /**
     * Copies everything that users can edit to a new or an existing column.
     *
     * @throws IllegalArgumentException if the measurement scale does not fit the data type
     */
    public void applySchemaTo(DatasetTableAttribute attr) {
        DataType newDataType = DataType.valueOf(dataType);
        requireCompatibleScale(attr, newDataType);

        attr.setName(name);
        attr.setDataType(newDataType);
        attr.setMeasurementScale(measurementScale);
        attr.setExcluded(Boolean.TRUE.equals(excluded));
    }

    /**
     * An incompatible combination that is already stored may stay. Otherwise, nothing
     * else in such a dataset could be changed before the scale is corrected.
     */
    private void requireCompatibleScale(DatasetTableAttribute attr, DataType newDataType) {
        boolean isStoredCombination = newDataType == attr.getDataType()
                && measurementScale == attr.getMeasurementScale();
        if (isStoredCombination || measurementScale == null || measurementScale.isCompatibleWith(newDataType)) {
            return;
        }
        throw new IllegalArgumentException(
                "The measurement scale of attribute '" + name + "' does not fit its data type.");
    }

    private boolean hasAnyStatistics() {
        return recordCount != null
                || missingCount != null
                || distinctNonMissingValueCount != null
                || singletonNonMissingRecordCount != null;
    }

    /**
     * Copies the statistics to a new column.
     *
     * @throws IllegalArgumentException if the counts contradict each other
     */
    private void applyStatisticsTo(DatasetTableAttribute attr) {
        if (hasAnyStatistics() && !hasConsistentStatistics()) {
            throw new IllegalArgumentException("The statistics of attribute '" + name + "' are inconsistent.");
        }
        attr.setRecordCount(recordCount);
        attr.setMissingCount(missingCount);
        attr.setDistinctNonMissingValueCount(distinctNonMissingValueCount);
        attr.setSingletonNonMissingRecordCount(singletonNonMissingRecordCount);
    }

    /**
     * Checks 0 <= singletons <= distinct values <= non-missing records <= records.
     * The number of records may be known without a profile of the column.
     */
    private boolean hasConsistentStatistics() {
        if (recordCount == null || recordCount < 0) {
            return false;
        }
        if (missingCount == null && distinctNonMissingValueCount == null && singletonNonMissingRecordCount == null) {
            return true;
        }
        if (missingCount == null || distinctNonMissingValueCount == null || singletonNonMissingRecordCount == null) {
            return false;
        }
        return 0 <= singletonNonMissingRecordCount
                && singletonNonMissingRecordCount <= distinctNonMissingValueCount
                && 0 <= missingCount
                && distinctNonMissingValueCount <= recordCount - missingCount;
    }
}
