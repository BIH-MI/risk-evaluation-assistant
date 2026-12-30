package org.bihealth.mi.risk_assessment_api.dto.response.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Represents a table-level assessment in an API response.
 * This shows the default risk scores for a single table.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentResponseDTO {
    // Table assessment ID; null if the table was added after the assessment.
    private Long id;

    // Underlying dataset table metadata.
    private String tableName;
    private Long tableId;

    // Default attribute-level assessment values for this table.
    private List<DatasetTableAssessmentAttributeResponseDTO> attributes;

    /**
     * Constructor to map a table and its assessment to this DTO.
     *
     * <p>All current columns are listed, so that nobody overlooks a column without
     * ratings.</p>
     *
     * @param table  The table of the dataset.
     * @param entity Its assessment; null if the table was added after the assessment.
     */
    public DatasetTableAssessmentResponseDTO(DatasetTable table, DatasetTableAssessment entity) {
        Map<Long, DatasetTableAssessmentAttribute> ratings = entity == null
                ? Map.of()
                : entity.getAttributes().stream()
                .collect(Collectors.toMap(rating -> rating.getAttribute().getId(), Function.identity()));

        this.id = entity == null ? null : entity.getId();
        this.tableName = table.getName();
        this.tableId = table.getId();
        this.attributes = table.getAttributes().stream()
                .sorted(Comparator.comparing(DatasetTableAttribute::getId))
                .map(column -> new DatasetTableAssessmentAttributeResponseDTO(column, ratings.get(column.getId())))
                .collect(Collectors.toList());
    }
}
