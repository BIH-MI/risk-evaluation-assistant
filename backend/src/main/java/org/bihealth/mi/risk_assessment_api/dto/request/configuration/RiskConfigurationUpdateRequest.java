package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;
import java.util.List;

/**
 * Request DTO for creating a risk configuration or replacing its editable parts.
 *
 * <p>This payload contains the full framework structure needed by the
 * configuration editor: metadata, categories, questions/options, matrix rules,
 * thresholds, the minimum equivalence class size, and the provenance of these
 * parameters. The service layer validates the relationships before saving.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RiskConfigurationUpdateRequest {
    // ID of the version that the client loaded; required to change a configuration. Every
    // save stores a new version entity, so the ID also reveals a newer draft that kept
    // its version number.
    private Long versionId;

    // User-facing framework name.
    private String name;

    // Description/source notes shown to users selecting a framework.
    private String description;

    // Human-readable formula text displayed for this framework.
    private String riskFormula;

    // Default language used when translations are available.
    private String defaultLanguage;

    // Complete category set, including nested bands.
    private List<RiskCategoryRequestDTO> categories;

    // Complete questionnaire set, including nested options.
    private List<QuestionRequestDTO> questions;

    // Matrix rules that map category band combinations to context-risk values.
    private List<RiskMatrixRequestDTO> riskMatrix;

    // Thresholds keyed by IMPACT classification.
    private List<ReidThresholdRequestDTO> thresholds;

    // Mandatory policy safeguard for non-public releases.
    private Integer minimumEquivalenceClassSize;

    // Published framework, source, and modifications of the parameters.
    private ConfigurationProvenance provenance;
}
