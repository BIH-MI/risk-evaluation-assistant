package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

import org.bihealth.mi.risk_assessment_api.dto.request.questionnaire.AnswerRequestDTO;

/**
 * Request for creating or updating a dataset assessment. It contains the answers to the
 * questionnaire and the ratings of the attributes.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetAssessmentRequestDTO {
    // Version of the assessment that the client loaded; required for updates.
    private Long version;

    private Long configurationId;

    private Long attributeScoringSystemId;

    // Versions the form was filled in with. A new assessment keeps them, even if an
    // administrator saved newer ones in the meantime.
    private Long configurationVersionId;
    private Long attributeScoringSystemVersionId;

    private String name;

    private String description;

    private List<AnswerRequestDTO> answers;

    private List<DatasetTableAssessmentRequestDTO> tableAssessments;
}
