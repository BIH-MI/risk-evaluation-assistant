package org.bihealth.mi.risk_assessment_api.model.configuration;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Re-identification threshold for one impact class. It is the value {@code T} in
 * {@code R_anonymization = min(1, T / P_attack)}.
 */
@Getter
@Setter
@Entity
@Table(name = "reidentification_thresholds")
@NoArgsConstructor
public class ReidentificationThreshold {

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

    // Label of the impact class that the threshold applies to.
    @Column(name = "risk_classification", nullable = false)
    private String riskClassification;

    @Column(nullable = false)
    private double thresholdValue;

    @JsonIgnore
    public Configuration getConfiguration() {
        return configurationVersion == null ? null : configurationVersion.getConfiguration();
    }

    @JsonIgnore
    public void setConfiguration(Configuration configuration) {
        // Does nothing, because the content belongs to a configuration version.
    }
}
