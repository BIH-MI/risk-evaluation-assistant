package org.bihealth.mi.risk_assessment_api.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.CopyRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.recipient.RecipientRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.DeletionImpactDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.recipient.RecipientResponseDTO;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.repository.recipient.RecipientRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Manages recipients, i.e. the organizations or parties that receive data.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class RecipientService {

    private final RecipientRepository recipientRepository;

    private final UserAccountService userAccountService;

    private final DependentActivityService dependentActivityService;

    /**
     * Returns the recipients that a user can view. Administrators see all recipients, other users
     * their own and those shared with them.
     */
    @Transactional(readOnly = true)
    public List<RecipientResponseDTO> getAllRecipients(String username, boolean isAdmin) {
        List<Recipient> recipients = isAdmin
                ? recipientRepository.findAll()
                : recipientRepository.findByCreatorUsernameOrSharedUsernamesContains(username, username);
        return recipients.stream()
                .map(recipient -> toResponse(recipient, username, isAdmin))
                .toList();
    }

    /**
     * Loads one recipient after access checks.
     */
    @Transactional(readOnly = true)
    public RecipientResponseDTO getRecipientById(Long id, String username, boolean isAdmin) {
        Recipient recipient = findRecipient(id);
        AccessPolicy.permissionsFor(recipient, username, isAdmin).requireView();
        return toResponse(recipient, username, isAdmin);
    }

    /**
     * Creates a new recipient owned by the authenticated user.
     */
    public RecipientResponseDTO createRecipient(RecipientRequestDTO dto, String username, boolean isAdmin) {
        Recipient recipient = new Recipient();
        recipient.setCreatorUsername(username);
        userAccountService.share(recipient, dto.getSharedUsernames());
        applyRequest(recipient, dto);
        return save(recipient, username, isAdmin);
    }

    /**
     * Creates an independent recipient with the saved details of an existing one.
     *
     * <p>The copy belongs to the user who creates it. The assessments and the shared users of the
     * original are not copied.</p>
     */
    public RecipientResponseDTO copyRecipient(Long id, CopyRequestDTO dto, String username, boolean isAdmin) {
        Recipient source = findRecipient(id);
        AccessPolicy.permissionsFor(source, username, isAdmin).requireEdit();
        source.requireVersion(dto.getVersion());

        // All details are read at once from a single row, so they always belong together.
        RecipientRequestDTO details = new RecipientRequestDTO();
        details.setName(dto.getName());
        details.setDescription(source.getDescription());
        details.setOrganizationLink(source.getOrganizationLink());
        return createRecipient(details, username, isAdmin);
    }

    /**
     * Updates a recipient and the users it is shared with.
     */
    public RecipientResponseDTO updateRecipient(Long id, RecipientRequestDTO dto, String username, boolean isAdmin) {
        Recipient recipient = findRecipient(id);
        AccessPolicy.permissionsFor(recipient, username, isAdmin).requireEdit();
        recipient.requireVersion(dto.getVersion());

        userAccountService.share(recipient, dto.getSharedUsernames());
        applyRequest(recipient, dto);
        return save(recipient, username, isAdmin);
    }

    /**
     * Counts the assessments and activities that are deleted together with a recipient.
     */
    @Transactional(readOnly = true)
    public DeletionImpactDTO getDeletionImpact(Long id, String username, boolean isAdmin) {
        Recipient recipient = findRecipient(id);
        AccessPolicy.permissionsFor(recipient, username, isAdmin).requireDelete();
        return dependentActivityService.deletionImpact(recipient, username);
    }

    /**
     * Deletes a recipient with its assessments and the activities of the user that refer
     * to it. The deletion is refused if one of the activities is protected.
     */
    public void deleteRecipient(Long id, Long version, String username, boolean isAdmin) {
        Recipient recipient = findRecipient(id);
        AccessPolicy.permissionsFor(recipient, username, isAdmin).requireDelete();
        recipient.requireVersion(version);

        // The database only accepts this order: activities, assessments, recipient.
        dependentActivityService.deleteUsing(recipient, username);
        recipient.getAssessments().clear();
        recipientRepository.flush();
        recipientRepository.delete(recipient);
    }

    private Recipient findRecipient(Long id) {
        return recipientRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Recipient not found: " + id));
    }

    private RecipientResponseDTO save(Recipient recipient, String username, boolean isAdmin) {
        recipient.markModified(username);
        return toResponse(recipientRepository.saveAndFlush(recipient), username, isAdmin);
    }

    private RecipientResponseDTO toResponse(Recipient recipient, String username, boolean isAdmin) {
        return new RecipientResponseDTO(recipient, AccessPolicy.permissionsFor(recipient, username, isAdmin));
    }

    private void applyRequest(Recipient recipient, RecipientRequestDTO dto) {
        // The form has only one field for the name, so the organization gets the same value.
        recipient.setName(dto.getName());
        recipient.setOrganization(dto.getName());

        recipient.setDescription(dto.getDescription());
        recipient.setOrganizationLink(dto.getOrganizationLink());
    }
}
