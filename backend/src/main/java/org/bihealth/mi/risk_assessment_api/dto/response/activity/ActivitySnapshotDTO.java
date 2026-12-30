package org.bihealth.mi.risk_assessment_api.dto.response.activity;

import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO.ReidentificationThresholdDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO.RiskCategoryDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO.RiskMatrixDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO.QuestionResult;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;

import java.time.temporal.Temporal;
import java.util.List;

/**
 * Everything that an acceptance was based on, with texts instead of references.
 *
 * <p>Snapshots are stored in this format. Fields may be added, but existing ones must
 * keep their name and meaning so that earlier snapshots stay readable.</p>
 */
public record ActivitySnapshotDTO(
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
            AttributeScoringSnapshot attributeScoring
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
            Integer minimumEquivalenceClassSize
    ) {
    }

    /**
     * Thresholds that decide which columns are quasi-identifiers or sensitive.
     */
    public record AttributeScoringSnapshot(
            int scoringSystemVersion,
            Double identifiabilityThreshold,
            Double sensitivityThreshold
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
            // The following fields were added later. Earlier snapshots do not contain them.
            // True if this activity changed the rating of the dataset assessment.
            boolean ratingChangedForActivity,
            // Result of comparing the scores with the recorded thresholds, see
            // AttributeClassification.
            Boolean quasiIdentifier,
            Boolean sensitiveAttribute
    ) {
    }
}
