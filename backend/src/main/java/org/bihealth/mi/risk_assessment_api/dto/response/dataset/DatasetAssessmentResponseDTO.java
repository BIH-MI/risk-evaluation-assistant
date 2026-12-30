package org.bihealth.mi.risk_assessment_api.dto.response.dataset;

import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.dto.response.EditableRecordResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.questionnaire.AnswerResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.scoring.AttributeScoringSystemResponseDTO;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.security.Permissions;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Represents a high-level DatasetAssessment in a client-friendly format for API responses.
 * This includes the assessment's metadata, its questionnaire answers, and its nested table assessments.
 */
@Getter
public class DatasetAssessmentResponseDTO extends EditableRecordResponseDTO {
    // Parent dataset identity.
    private final Long datasetId;
    private final String datasetName;

    // Configuration used to interpret the answers.
    private final Long configurationId;
    private final String configurationName;
    private final Long configurationVersionId;
    private final Integer configurationVersion;
    private final ConfigurationResponseDTO configuration;

    // Attribute scoring snapshot selected for this assessment.
    private Long attributeScoringSystemId;
    private Long attributeScoringSystemVersionId;
    private Integer attributeScoringSystemVersion;
    private String attributeScoringSystemName;
    private final Double attributeIdentifiabilityThreshold;
    private final Double attributeSensitivityThreshold;
    private AttributeScoringSystemResponseDTO attributeScoringSystem;

    // Answer and table-assessment details returned for edit/detail screens.
    private final List<AnswerResponseDTO> answers;
    private final List<DatasetTableAssessmentResponseDTO> tableAssessments;

    /**
     * Constructor to map a DatasetAssessment entity to this DTO.
     *
     * @param entity      The DatasetAssessment entity from the database.
     * @param permissions What the current user may do with the assessment.
     */
    public DatasetAssessmentResponseDTO(DatasetAssessment entity, Permissions permissions) {
        super(entity, permissions);
        this.datasetId        = entity.getDataset().getId();
        this.datasetName      = entity.getDataset().getName();

        ConfigurationVersion version = entity.effectiveConfigurationVersion();
        this.configurationId = entity.getConfiguration().getId();
        this.configurationVersionId = version.getId();
        this.configurationVersion = version.getVersionNumber();
        this.configurationName = version.getName();
        this.configuration = new ConfigurationResponseDTO(entity.getConfiguration(), version, 0);

        if (entity.getAttributeScoringSystem() != null) {
            this.attributeScoringSystemId = entity.getAttributeScoringSystem().getId();
        }
        if (entity.getAttributeScoringSystemVersion() != null) {
            this.attributeScoringSystemVersionId = entity.getAttributeScoringSystemVersion().getId();
            this.attributeScoringSystemVersion = entity.getAttributeScoringSystemVersion().getVersionNumber();
            this.attributeScoringSystemName = entity.getAttributeScoringSystemVersion().getName();
            this.attributeScoringSystem = new AttributeScoringSystemResponseDTO(entity.getAttributeScoringSystemVersion());
        }
        this.attributeIdentifiabilityThreshold = entity.getAttributeIdentifiabilityThreshold();
        this.attributeSensitivityThreshold = entity.getAttributeSensitivityThreshold();

        this.answers = entity.getAnswers().stream()
                .map(AnswerResponseDTO::new)
                .collect(Collectors.toList());

        Map<Long, DatasetTableAssessment> assessmentsByTable = entity.getTableAssessments().stream()
                .collect(Collectors.toMap(assessment -> assessment.getTable().getId(), Function.identity()));
        this.tableAssessments = entity.getDataset().getTables().stream()
                .map(table -> new DatasetTableAssessmentResponseDTO(table, assessmentsByTable.get(table.getId())))
                .collect(Collectors.toList());
    }
}
