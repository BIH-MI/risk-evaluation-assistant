package org.bihealth.mi.risk_assessment_api.dto.request.recipient;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.questionnaire.AnswerRequestDTO;

import java.util.List;

/**
 * Request for creating or updating a recipient assessment. It contains the contact details and the
 * answers to the questionnaire.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecipientAssessmentRequestDTO {
    // Version of the assessment that the client loaded; required for updates.
    private Long version;

    // Not used; the address of the request identifies the recipient.
    private Integer recipientId;

    private Long configurationId;

    // Configuration version the form was filled in with. A new assessment keeps it,
    // even if an administrator saved a newer one in the meantime.
    private Long configurationVersionId;

    private String name;
    private String description;

    private String contactName;
    private String email;
    private String telephone;
    private String department;

    private List<AnswerRequestDTO> answers;
}
