package org.bihealth.mi.risk_assessment_api.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.Temporal;

/**
 * An abstract base class for entities that require auditing information, such as
 * who created them and when. As a @MappedSuperclass, it is not an entity itself,
 * but its fields are persisted in the tables of its subclasses.
 *
 * <p>Earlier versions only stored the clock time of the server, without its time zone.
 * Clients in another time zone therefore showed a wrong time. The exact instants were added
 * for this reason. Records that were saved before have no instants, and their times must not
 * be converted, because nobody knows for certain which time zone they belong to.</p>
 */
@Getter
@Setter
@MappedSuperclass
public abstract class AuditableEntity {

    // Database primary key inherited by all auditable entities.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    // Username of the user or seed process that created the record.
    @Column(name = "creator_username", nullable = false)
    @NotNull
    private String creatorUsername;

    // Common display name used by datasets, recipients, configurations, etc.
    @Column(name = "name")
    private String name;

    // Optional common description field for UI detail screens.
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

    /**
     * Initializes creation and modification timestamps before the first insert.
     */
    @PrePersist
    protected void onCreate() {
        onUpdate();
        this.creationDate = lastModifiedDate;
        this.creationInstant = lastModifiedInstant;
    }

    /**
     * Refreshes the modification timestamp before updates.
     */
    @PreUpdate
    protected void onUpdate() {
        this.lastModifiedDate = LocalDateTime.now();
        this.lastModifiedInstant = Instant.now();
    }
}
