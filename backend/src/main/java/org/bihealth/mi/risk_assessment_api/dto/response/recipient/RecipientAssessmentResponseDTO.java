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
 * Response with a recipient assessment, its contact details, and its answers.
 */
@Getter
public class RecipientAssessmentResponseDTO extends EditableRecordResponseDTO {
    private final Long recipientId;
    private final Long configurationId;
    private final String configurationName;
    private final Long configurationVersionId;
    private final Integer configurationVersion;
    private final ConfigurationResponseDTO configuration;

    private final String organization;
    private final String contactName;
    private final String email;
    private final String telephone;
    private final String department;

    private final List<AnswerResponseDTO> answers;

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
