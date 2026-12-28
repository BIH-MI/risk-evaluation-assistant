package org.bihealth.mi.risk_assessment_api.model.configuration;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.ConfigurationOrigin;

/**
 * Describes where the parameters of a configuration version come from.
 *
 * <p>All fields are optional. Versions created before provenance was recorded have
 * none, which must not be read as "defined by the institution".</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class ConfigurationProvenance {

    // Published framework that the configuration refers to, and its edition.
    @Column(name = "framework_name")
    private String frameworkName;

    @Column(name = "framework_edition")
    private String frameworkEdition;

    // Bibliographic reference and link to the source.
    @Column(name = "source_reference", columnDefinition = "TEXT")
    private String sourceReference;

    @Column(name = "source_url", columnDefinition = "TEXT")
    private String sourceUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "origin", length = 20)
    private ConfigurationOrigin origin;

    // Explains which parameters differ from the source and why.
    @Column(name = "modification_rationale", columnDefinition = "TEXT")
    private String modificationRationale;
}
