package org.bihealth.mi.risk_assessment_api.model;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.Version;
import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.exception.StaleVersionException;
import org.hibernate.annotations.ColumnDefault;

import java.time.LocalDateTime;

/**
 * Base class for records that several users can edit.
 *
 * <p>Nobody is locked out while someone else edits. Instead, the client sends back
 * the version it loaded, and a change that is based on an older version is refused.</p>
 */
@Getter
@MappedSuperclass
public abstract class EditableEntity extends AuditableEntity {

    // Raised by JPA with every change. The default fills rows of older databases.
    @Version
    @ColumnDefault("0")
    @Column(name = "version", nullable = false)
    private long version;

    // Null for records that nobody has changed since this column exists.
    @Column(name = "last_modified_by")
    private String lastModifiedBy;

    /**
     * Refuses a request that is based on an outdated version.
     *
     * @param expectedVersion version that the client loaded
     */
    public void requireVersion(Long expectedVersion) {
        if (expectedVersion == null) {
            throw new IllegalArgumentException("The version of the record is missing.");
        }
        if (expectedVersion != version) {
            throw new StaleVersionException();
        }
    }

    /**
     * Records who changed this record.
     *
     * <p>JPA does not notice changes of child records, such as answers. This method
     * raises the version for them, too.</p>
     */
    public void markModified(String username) {
        lastModifiedBy = username;
        setLastModifiedDate(LocalDateTime.now());
    }
}
