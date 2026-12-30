package org.bihealth.mi.risk_assessment_api.dto.response;

import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.model.EditableEntity;
import org.bihealth.mi.risk_assessment_api.security.Permissions;

import java.time.temporal.Temporal;

/**
 * Fields that all records with an owner and a version have in common.
 */
@Getter
public abstract class EditableRecordResponseDTO {
    private final Long id;
    private final String creatorUsername;
    private final String name;
    private final String description;
    private final Temporal creationDate;

    // Clients send the version back when they save or delete the record.
    private final long version;
    private final String lastModifiedBy;
    private final Temporal lastModifiedDate;

    // What the current user may do with the record.
    private final Permissions permissions;

    protected EditableRecordResponseDTO(EditableEntity entity, Permissions permissions) {
        this.id = entity.getId();
        this.creatorUsername = entity.getCreatorUsername();
        this.name = entity.getName();
        this.description = entity.getDescription();
        this.creationDate = entity.getCreationTime();
        this.version = entity.getVersion();
        this.lastModifiedBy = entity.getLastModifiedBy();
        this.lastModifiedDate = entity.getLastModificationTime();
        this.permissions = permissions;
    }
}
