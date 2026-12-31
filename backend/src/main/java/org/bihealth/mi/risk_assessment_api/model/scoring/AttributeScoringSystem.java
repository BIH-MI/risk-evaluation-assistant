package org.bihealth.mi.risk_assessment_api.model.scoring;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.model.AuditableEntity;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * An attribute scoring system that administrators manage. Its scores and thresholds are stored in
 * versions, which are never changed.
 */
@Getter
@Setter
@Entity
@Table(
        name = "attribute_scoring_systems",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_attribute_scoring_system_name",
                        columnNames = "name"
                )
        }
)
public class AttributeScoringSystem extends AuditableEntity {

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "is_default", nullable = false)
    private boolean defaultSystem = false;

    @Column(name = "current_version", nullable = false)
    private int currentVersion = 1;

    /**
     * All versions remain stored, because dataset assessments refer to them.
     */
    @OneToMany(mappedBy = "scoringSystem", cascade = CascadeType.ALL, orphanRemoval = false)
    @JsonManagedReference
    @OrderBy("versionNumber DESC")
    private List<AttributeScoringSystemVersion> versions = new ArrayList<>();

    public Optional<AttributeScoringSystemVersion> getCurrentVersionEntity() {
        return versions.stream()
                .max(Comparator.comparing(AttributeScoringSystemVersion::getVersionNumber));
    }

    /**
     * Adds a version and makes it the current one if it is the newest.
     */
    public void addVersion(AttributeScoringSystemVersion version) {
        version.setScoringSystem(this);
        versions.add(version);
        currentVersion = Math.max(currentVersion, version.getVersionNumber());
    }
}
