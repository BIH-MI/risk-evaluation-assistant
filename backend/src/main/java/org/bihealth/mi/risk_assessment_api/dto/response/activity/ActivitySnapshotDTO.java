package org.bihealth.mi.risk_assessment_api.dto.response.activity;

import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO.ReidentificationThresholdDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO.RiskCategoryDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO.RiskMatrixDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO.QuestionResult;
import org.bihealth.mi.risk_assessment_api.enums.DataType;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;

import java.time.Instant;
import java.time.temporal.Temporal;
import java.util.List;

/**
 * Everything that an acceptance was based on, with texts instead of references.
 *
 * <p>Snapshots are stored in this format. Fields may be added, but existing ones must
 * keep their name and meaning so that earlier snapshots stay readable.</p>
 *
 * <p>Snapshots without a schemaVersion are of version 1. They lack all fields that are marked
 * with "since version 2". A missing value is unknown. It must not be taken from the current
 * records, because these can have changed since the acceptance. Exports that need such a
 * value therefore have to check the version.</p>
 *
 * <p>IDs tell which records were meant. The records can be changed or deleted later.</p>
 */
public record ActivitySnapshotDTO(
        // Since version 2, as well as the next field.
        int schemaVersion,
        AcceptanceSnapshot acceptance,
        String name,
        String description,
        ReleaseModel releaseModel,
        AssessmentSnapshot datasetAssessment,
        // Null for releases without a recipient assessment.
        AssessmentSnapshot recipientAssessment,
        // Recipient that a public release names without an assessment; otherwise null.
        RecipientSnapshot recipientWithoutAssessment,
        GenericRiskResponseDTO result
) {

    // Raised when fields are added.
    public static final int SCHEMA_VERSION = 2;

    /**
     * Identifies the decision. Its review entry contains the name and comment of the reviewer.
     */
    public record AcceptanceSnapshot(
            Long reviewEntryId,
            // In UTC.
            Instant acceptedAt,
            // Keycloak account of the reviewer. It is only stored and never sent to the client.
            String accountId
    ) {
    }

    public record AssessmentSnapshot(
            Long id,
            long version,
            String name,
            // Name of the assessed dataset or recipient.
            String assessedRecordName,
            String configurationName,
            int configurationVersion,
            List<AnswerSnapshot> answers,
            // Both are null for recipient assessments.
            String scoringSystemName,
            List<AttributeSnapshot> attributes,
            // The following fields were added for the Excel report. Earlier snapshots do
            // not contain them, and their values must not be guessed from current records.
            // Without a time zone in earlier snapshots.
            Temporal creationDate,
            ConfigurationSnapshot configuration,
            List<QuestionResult> questions,
            // Null for recipient assessments.
            AttributeScoringSnapshot attributeScoring,
            // Since version 2. Null for recipient assessments.
            DatasetSnapshot dataset
    ) {
    }

    /**
     * The assessed dataset. Its name is the assessedRecordName of the assessment.
     */
    public record DatasetSnapshot(Long id, long version, List<TableSnapshot> tables) {
    }

    public record TableSnapshot(
            Long id,
            String name,
            // Null if the source was not recorded, see DatasetTable.
            String originalTableName
    ) {
    }

    /**
     * Parameters of the configuration version that the assessment was made with. The
     * field names are those of ConfigurationResponseDTO.
     */
    public record ConfigurationSnapshot(
            String name,
            int version,
            ConfigurationProvenance provenance,
            List<RiskCategoryDTO> categories,
            List<RiskMatrixDTO> riskMatrix,
            List<ReidentificationThresholdDTO> thresholds,
            Integer minimumEquivalenceClassSize,
            // Since version 2.
            Long id
    ) {
    }

    /**
     * Thresholds that decide which columns are quasi-identifiers or sensitive.
     */
    public record AttributeScoringSnapshot(
            int scoringSystemVersion,
            Double identifiabilityThreshold,
            Double sensitivityThreshold,
            // Since version 2.
            Long scoringSystemId
    ) {
    }

    public record RecipientSnapshot(Long id, String name) {
    }

    public record AnswerSnapshot(String question, String answer) {
    }

    /**
     * Rating of one column, including changes that apply to this activity only.
     */
    public record AttributeSnapshot(
            String table,
            String name,
            boolean directIdentifier,
            boolean excluded,
            Double sensitivity,
            Double replicability,
            Double availability,
            Double distinguishability,
            // The following fields exist since version 2.
            Long id,
            Long tableId,
            // Null if the source was not recorded, see DatasetTableAttribute.
            String originalColumnName,
            DataType dataType,
            MeasurementScale measurementScale,
            // True if this activity changed the rating of the dataset assessment.
            boolean ratingChangedForActivity,
            // Result of comparing the scores with the recorded thresholds, see
            // AttributeClassification.
            Boolean quasiIdentifier,
            Boolean sensitiveAttribute
    ) {
    }
}
