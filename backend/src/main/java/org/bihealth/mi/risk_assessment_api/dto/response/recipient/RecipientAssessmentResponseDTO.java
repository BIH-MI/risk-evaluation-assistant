package org.bihealth.mi.risk_assessment_api.dto.response.recipient;

import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.dto.response.EditableRecordResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.questionnaire.AnswerResponseDTO;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.security.Permissions;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Represents a RecipientAssessment entity in a client-friendly format for API responses.
 *
 * <p>The DTO flattens recipient and configuration names next to the saved
 * answers so detail screens can render without extra lookups.</p>
 */
@Getter
public class RecipientAssessmentResponseDTO extends EditableRecordResponseDTO {
    // Parent recipient and configuration identity.
    private final Long recipientId;
    private final Long configurationId;
    private final String configurationName;
    private final Long configurationVersionId;
    private final Integer configurationVersion;
    private final ConfigurationResponseDTO configuration;

    // Recipient/assessment metadata shown in the UI.
    private final String organization;
    private final String contactName;
    private final String email;
    private final String telephone;
    private final String department;

    // Saved recipient-side questionnaire answers.
    private final List<AnswerResponseDTO> answers;

    /**
     * Constructor to map a RecipientAssessment entity to this DTO.
     *
     * @param entity      The RecipientAssessment entity from the database.
     * @param permissions What the current user may do with the assessment.
     */
    public RecipientAssessmentResponseDTO(RecipientAssessment entity, Permissions permissions) {
        super(entity, permissions);
        this.recipientId = entity.getRecipient().getId();

        ConfigurationVersion version = entity.effectiveConfigurationVersion();
        this.configurationId = entity.getConfiguration().getId();
        this.configurationVersionId = version.getId();
        this.configurationVersion = version.getVersionNumber();
        this.configurationName = version.getName();
        this.configuration = new ConfigurationResponseDTO(entity.getConfiguration(), version, 0);

        this.organization = entity.getRecipient().getOrganization();
        this.contactName = entity.getContactName();
        this.email = entity.getEmail();
        this.telephone = entity.getTelephone();
        this.department = entity.getDepartment();
        this.answers = entity.getAnswers().stream()
                .map(AnswerResponseDTO::new)
                .collect(Collectors.toList());
    }
}
