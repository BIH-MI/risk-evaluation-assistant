package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

import org.bihealth.mi.risk_assessment_api.dto.request.questionnaire.AnswerRequestDTO;

/**
 * Request DTO for creating or updating a dataset assessment.
 *
 * <p>A dataset assessment combines framework questionnaire answers with
 * table/attribute assessment metadata. Together these inputs drive the
 * dataset-side category classification, including IMPACT.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetAssessmentRequestDTO {
    // Version of the assessment that the client loaded; required for updates.
    private Long version;

    // Risk configuration used to interpret questions, answers, and bands.
    private Long configurationId;

    // Attribute scoring system selected for S/R/A/D attribute scoring.
    private Long attributeScoringSystemId;

    // Versions the form was filled in with. A new assessment keeps them, even if an
    // administrator saved newer ones in the meantime.
    private Long configurationVersionId;
    private Long attributeScoringSystemVersionId;

    // User-facing assessment name.
    private String name;

    // Optional assessment description or notes.
    private String description;

    // Questionnaire answers selected for dataset-assessment questions.
    private List<AnswerRequestDTO> answers;

    // Optional table/attribute risk metadata for the dataset.
    private List<DatasetTableAssessmentRequestDTO> tableAssessments;
}
