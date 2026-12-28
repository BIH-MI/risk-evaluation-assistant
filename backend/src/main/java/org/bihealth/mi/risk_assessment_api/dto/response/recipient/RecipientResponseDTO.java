package org.bihealth.mi.risk_assessment_api.dto.response.recipient;

import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.dto.response.EditableRecordResponseDTO;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.security.Permissions;

import java.util.Set;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Represents a Recipient entity in a client-friendly format for API responses.
 */
@Getter
public class RecipientResponseDTO extends EditableRecordResponseDTO {
    // Users with explicit access to this recipient.
    private final Set<String> sharedUsernames;

    private final String organizationLink;

    // Linked assessment IDs for navigation/list views.
    private final List<Long> assessmentIds;

    /**
     * Constructor to map a Recipient entity to this DTO.
     *
     * @param entity      The Recipient entity from the database.
     * @param permissions What the current user may do with the recipient.
     */
    public RecipientResponseDTO(Recipient entity, Permissions permissions) {
        super(entity, permissions);
        this.sharedUsernames   = entity.getSharedUsernames();
        this.organizationLink  = entity.getOrganizationLink();
        this.assessmentIds     = entity.getAssessments().stream()
                .map(RecipientAssessment::getId)
                .collect(Collectors.toList());
    }
}
