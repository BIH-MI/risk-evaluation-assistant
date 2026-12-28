package org.bihealth.mi.risk_assessment_api.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.questionnaire.AnswerRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.recipient.RecipientAssessmentRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.DeletionImpactDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.recipient.RecipientAssessmentResponseDTO;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.repository.assessment.recipient.RecipientAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.recipient.RecipientRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.RECIPIENT_PHASE;

/**
 * Service for recipient assessment workflows.
 *
 * <p>Recipient assessments capture the context-side questionnaire answers for a
 * recipient under a selected configuration. Those answers later classify
 * controls, likelihood, contractual risk, or equivalent framework categories.</p>
 */
@Service
@Transactional
@RequiredArgsConstructor
public class RecipientAssessmentService {

    private final RecipientAssessmentRepository assessmentRepository;
    private final RecipientRepository recipientRepository;
    private final ConfigurationService configurationService;

    // Activities that depend on an assessment.
    private final DependentActivityService dependentActivityService;

    /**
     * Returns all recipient assessments visible to the user.
     *
     * <p>Admins see every assessment. Regular users see those of their own recipients
     * and of recipients shared with them.</p>
     */
    @Transactional(readOnly = true)
    public List<RecipientAssessmentResponseDTO> getAllAssessments(String username, boolean isAdmin) {
        List<RecipientAssessment> assessments = isAdmin
                ? assessmentRepository.findAll()
                : recipientRepository.findByCreatorUsernameOrSharedUsernamesContains(username, username).stream()
                .flatMap(recipient -> recipient.getAssessments().stream())
                .toList();
        return toResponses(assessments, username, isAdmin);
    }

    /**
     * Returns assessments for one recipient after verifying access to the parent recipient.
     */
    @Transactional(readOnly = true)
    public List<RecipientAssessmentResponseDTO> getAssessmentsByRecipientId(Long recipientId, String username, boolean isAdmin) {
        Recipient recipient = findRecipient(recipientId);
        AccessPolicy.permissionsFor(recipient, username, isAdmin).requireView();
        return toResponses(assessmentRepository.findByRecipient(recipient), username, isAdmin);
    }

    /**
     * Creates a new recipient assessment under a selected configuration.
     *
     * <p>New assessments become part of the recipient. Users who can only view and use
     * the recipient therefore cannot add them.</p>
     */
    public RecipientAssessmentResponseDTO createAssessment(Long recipientId, RecipientAssessmentRequestDTO dto, String username, boolean isAdmin) {
        Recipient recipient = findRecipient(recipientId);
        AccessPolicy.permissionsFor(recipient, username, isAdmin).requireEdit();

        RecipientAssessment assessment = new RecipientAssessment();
        assessment.setRecipient(recipient);
        assessment.setCreatorUsername(username);
        selectConfiguration(assessment, dto);
        applyRequest(assessment, dto);
        return save(assessment, username, isAdmin);
    }

    /**
     * Updates recipient assessment metadata, configuration, and answers.
     *
     * <p>If the configuration changes, old answers are cleared because their
     * question/option IDs belong to the previous framework. Accepted activities
     * that use this assessment return to review if its answers change.</p>
     */
    public RecipientAssessmentResponseDTO updateAssessment(Long recipientId, Long assessmentId, RecipientAssessmentRequestDTO dto, String username, boolean isAdmin) {
        RecipientAssessment assessment = findAssessment(recipientId, assessmentId);
        AccessPolicy.permissionsFor(assessment, username, isAdmin).requireEdit();
        assessment.requireVersion(dto.getVersion());

        Map<Long, Long> previousAnswers = assessment.selectedOptionIds();

        // Older assessments have no recorded version. From now on they keep the one they
        // are edited with.
        assessment.setConfigurationVersion(assessment.effectiveConfigurationVersion());
        if (dto.getConfigurationId() != null && !dto.getConfigurationId().equals(assessment.getConfiguration().getId())) {
            assessment.getAnswers().clear();
            selectConfiguration(assessment, dto);
        }

        applyRequest(assessment, dto);
        RecipientAssessmentResponseDTO response = save(assessment, username, isAdmin);

        // This comes after the assessment is written, so that an acceptance made at the
        // same time is found.
        if (!previousAnswers.equals(assessment.selectedOptionIds())) {
            dependentActivityService.reopenUsing(List.of(assessment), username);
        }
        return response;
    }

    /**
     * Counts the activities that are deleted together with an assessment.
     */
    @Transactional(readOnly = true)
    public DeletionImpactDTO getDeletionImpact(Long recipientId, Long assessmentId, String username, boolean isAdmin) {
        RecipientAssessment assessment = findAssessment(recipientId, assessmentId);
        AccessPolicy.permissionsFor(assessment, username, isAdmin).requireDelete();
        return dependentActivityService.deletionImpact(List.of(assessment), username);
    }

    /**
     * Deletes a recipient assessment and the activities of the user that use it. The
     * deletion is refused if one of the activities is protected.
     */
    public void deleteAssessment(Long recipientId, Long assessmentId, Long version, String username, boolean isAdmin) {
        RecipientAssessment assessment = findAssessment(recipientId, assessmentId);
        AccessPolicy.permissionsFor(assessment, username, isAdmin).requireDelete();
        assessment.requireVersion(version);

        dependentActivityService.deleteUsing(List.of(assessment), username);
        assessmentRepository.delete(assessment);
    }

    private Recipient findRecipient(Long recipientId) {
        return recipientRepository.findById(recipientId)
                .orElseThrow(() -> new EntityNotFoundException("Recipient not found: " + recipientId));
    }

    private RecipientAssessment findAssessment(Long recipientId, Long assessmentId) {
        return assessmentRepository.findById(assessmentId)
                .filter(assessment -> assessment.getRecipient().getId().equals(recipientId))
                .orElseThrow(() -> new EntityNotFoundException(
                        "Assessment " + assessmentId + " not found for recipient " + recipientId));
    }

    private RecipientAssessmentResponseDTO save(RecipientAssessment assessment, String username, boolean isAdmin) {
        assessment.markModified(username);
        return toResponse(assessmentRepository.saveAndFlush(assessment), username, isAdmin);
    }

    private RecipientAssessmentResponseDTO toResponse(RecipientAssessment assessment, String username, boolean isAdmin) {
        return new RecipientAssessmentResponseDTO(assessment, AccessPolicy.permissionsFor(assessment, username, isAdmin));
    }

    private List<RecipientAssessmentResponseDTO> toResponses(List<RecipientAssessment> assessments, String username, boolean isAdmin) {
        return assessments.stream()
                .map(assessment -> toResponse(assessment, username, isAdmin))
                .toList();
    }

    private void selectConfiguration(RecipientAssessment assessment, RecipientAssessmentRequestDTO dto) {
        ConfigurationVersion configurationVersion = configurationService.getSelectedActiveVersion(
                dto.getConfigurationId(), dto.getConfigurationVersionId());
        assessment.setConfiguration(configurationVersion.getConfiguration());
        assessment.setConfigurationVersion(configurationVersion);
    }

    private void applyRequest(RecipientAssessment assessment, RecipientAssessmentRequestDTO dto) {
        assessment.setName(dto.getName());
        assessment.setDescription(dto.getDescription());
        assessment.setContactName(dto.getContactName());
        assessment.setEmail(dto.getEmail());
        assessment.setTelephone(dto.getTelephone());
        assessment.setDepartment(dto.getDepartment());
        AnswerRequestDTO.applyAllTo(assessment, RECIPIENT_PHASE, dto.getAnswers());
    }
}
