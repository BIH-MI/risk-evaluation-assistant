package org.bihealth.mi.risk_assessment_api.dto.request.recipient;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.Set;

/**
 * Request for creating or updating a recipient, i.e. the organization or party that receives the
 * data.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecipientRequestDTO {
    // Version of the recipient that the client loaded; required for updates.
    private Long version;

    // Also stored as the organization of the recipient.
    private String name;

    private String description;

    private String organizationLink;

    private Set<String> sharedUsernames;
}
