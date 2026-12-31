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
 * Response with a recipient and the IDs of its assessments.
 */
@Getter
public class RecipientResponseDTO extends EditableRecordResponseDTO {
    private final Set<String> sharedUsernames;

    private final String organizationLink;

    private final List<Long> assessmentIds;

    public RecipientResponseDTO(Recipient entity, Permissions permissions) {
        super(entity, permissions);
        this.sharedUsernames   = entity.getSharedUsernames();
        this.organizationLink  = entity.getOrganizationLink();
        this.assessmentIds     = entity.getAssessments().stream()
                .map(RecipientAssessment::getId)
                .collect(Collectors.toList());
    }
}
