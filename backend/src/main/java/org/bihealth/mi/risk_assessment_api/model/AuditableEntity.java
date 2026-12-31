package org.bihealth.mi.risk_assessment_api.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.Temporal;

/**
 * Base class for records that store who created them and when.
 *
 * <p>Earlier versions only stored the clock time of the server, without its time zone. Clients in
 * another time zone therefore showed a wrong time. Records of these versions have no instants, and
 * their times must not be converted, because nobody knows for certain which time zone they belong
 * to.</p>
 */
@Getter
@Setter
@MappedSuperclass
public abstract class AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    @Column(name = "creator_username", nullable = false)
    @NotNull
    private String creatorUsername;

    @Column(name = "name")
    private String name;

    @Column(name = "description")
    private String description;

    // Set once when the entity is first persisted.
    @Column(name = "creation_date", nullable = false, updatable = false)
    private LocalDateTime creationDate;

    @Column(name = "creation_instant", updatable = false)
    private Instant creationInstant;

    // Updated whenever JPA flushes a modified entity.
    @Column(name = "last_modified_date")
    private LocalDateTime lastModifiedDate;

    @Column(name = "last_modified_instant")
    private Instant lastModifiedInstant;

    /**
     * Returns when the record was created: the instant, or the recorded clock time if the
     * instant is unknown.
     */
    public Temporal getCreationTime() {
        return creationInstant == null ? creationDate : creationInstant;
    }

    /**
     * Returns when the record was last changed, in the same way as its creation time.
     */
    public Temporal getLastModificationTime() {
        return lastModifiedInstant == null ? lastModifiedDate : lastModifiedInstant;
    }

    @PrePersist
    protected void onCreate() {
        onUpdate();
        this.creationDate = lastModifiedDate;
        this.creationInstant = lastModifiedInstant;
    }

    @PreUpdate
    protected void onUpdate() {
        this.lastModifiedDate = LocalDateTime.now();
        this.lastModifiedInstant = Instant.now();
    }
}
