package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;
import java.util.List;

/**
 * Request for creating a configuration or saving its content. It always contains the complete
 * content, because every save stores a new version.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RiskConfigurationUpdateRequest {
    // ID of the version that the client loaded; required to change a configuration. Every
    // save stores a new version entity, so the ID also reveals a newer draft that kept
    // its version number.
    private Long versionId;

    private String name;

    private String description;

    // Language of the texts that are shown if there is no translation.
    private String defaultLanguage;

    private List<RiskCategoryRequestDTO> categories;

    private List<QuestionRequestDTO> questions;

    // Rules that assign an attack probability to each combination of recipient bands.
    private List<RiskMatrixRequestDTO> riskMatrix;

    // One threshold for each impact class.
    private List<ReidThresholdRequestDTO> thresholds;

    // Mandatory policy safeguard for non-public releases.
    private Integer minimumEquivalenceClassSize;

    // Published framework, source, and modifications of the parameters.
    private ConfigurationProvenance provenance;
}
