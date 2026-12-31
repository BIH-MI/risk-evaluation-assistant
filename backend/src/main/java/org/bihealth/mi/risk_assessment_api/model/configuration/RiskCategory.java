package org.bihealth.mi.risk_assessment_api.model.configuration;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

/**
 * One category of a configuration, e.g. impact, controls, or likelihood. The weighted scores of its
 * questions are added up, normalized, and matched to a {@link RiskBand}.
 */
@Getter
@Setter
@Entity
@Table(name = "risk_categories")
public class RiskCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "configuration_version_id")
    @JsonBackReference
    private ConfigurationVersion configurationVersion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "configuration_id", insertable = false, updatable = false)
    @JsonIgnore
    private Configuration legacyConfiguration;

    // Stable category code used by questions, matrices, and computation logic.
    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String name;

    // DATASET_ASSESSMENT or RECIPIENT_ASSESSMENT.
    @Column(name = "assessment_phase", nullable = false)
    private String assessmentPhase;

    // INCREASES_RISK means that higher scores are worse. DECREASES_RISK means that higher scores
    // represent stronger controls and therefore a lower risk.
    @Column(name = "risk_effect", nullable = false)
    private String riskEffect;

    @OneToMany(mappedBy = "category", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<RiskBand> riskBands = new ArrayList<>();

    /**
     * Adds a band while maintaining both sides of the JPA relationship.
     */
    public void addRiskBand(RiskBand band) {
        riskBands.add(band);
        band.setCategory(this);
    }

    @JsonIgnore
    public Configuration getConfiguration() {
        return configurationVersion == null ? null : configurationVersion.getConfiguration();
    }

    @JsonIgnore
    public void setConfiguration(Configuration configuration) {
        // Does nothing, because the content belongs to a configuration version.
    }
}
