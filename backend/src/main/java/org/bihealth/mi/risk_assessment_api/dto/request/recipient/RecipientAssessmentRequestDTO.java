package org.bihealth.mi.risk_assessment_api.dto.request.recipient;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.questionnaire.AnswerRequestDTO;

import java.util.List;

/**
 * Represents the request payload for creating or updating a RecipientAssessment.
 *
 * <p>Recipient assessments answer the recipient-side questions of a selected
 * configuration. Those answers drive CONTROLS, LIKELIHOOD, or equivalent
 * context-risk categories depending on the framework.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecipientAssessmentRequestDTO {
    // Version of the assessment that the client loaded; required for updates.
    private Long version;

    // Parent recipient ID. The path variable is usually authoritative.
    private Integer recipientId;

    // Configuration whose recipient questions are being answered.
    private Long configurationId;

    // Configuration version the form was filled in with. A new assessment keeps it,
    // even if an administrator saved a newer one in the meantime.
    private Long configurationVersionId;

    // User-facing assessment metadata.
    private String name;
    private String description;

    // Contact details captured for the assessed recipient/context.
    private String contactName;
    private String email;
    private String telephone;
    private String department;

    // Selected answers for the recipient-assessment questionnaire.
    private List<AnswerRequestDTO> answers;
}
