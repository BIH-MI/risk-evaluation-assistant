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
 * Attribute ratings of one table in a dataset assessment.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableAssessmentResponseDTO {
    // Table assessment ID; null if the table was added after the assessment.
    private Long id;

    private String tableName;
    private Long tableId;

    private List<DatasetTableAssessmentAttributeResponseDTO> attributes;

    /**
     * Lists all current columns, so that nobody overlooks a column without ratings.
     *
     * @param entity assessment of the table; null if the table was added after the assessment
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
