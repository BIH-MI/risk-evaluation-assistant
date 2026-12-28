package org.bihealth.mi.risk_assessment_api.dto.response.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.IncompleteReason;

import java.util.List;

/**
 * Response DTO listing every recommendation a configuration can produce for
 * non-public releases.
 *
 * <p>Rows are the bands of the protective recipient category (mitigating
 * controls), columns are the bands of the risk-increasing recipient category
 * (motives and capacity). Their number follows the configuration.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RiskOutcomesResponseDTO {
    // Band labels in display order: strongest controls first, lowest motives first.
    private List<String> controlsBands;
    private List<String> likelihoodBands;

    // One matrix per impact classification, lowest impact first.
    private List<ImpactOutcomes> impacts;

    /**
     * Outcome matrix for one impact classification.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ImpactOutcomes {
        private String impactBand;

        // Overall risk threshold T; null if it is not configured.
        private Double threshold;

        private List<Outcome> outcomes;
    }

    /**
     * Result for one combination of controls and likelihood bands. Values that
     * cannot be calculated from the configuration are null.
     */
    @Data
    @NoArgsConstructor
    public static class Outcome {
        private String controlsBand;
        private String likelihoodBand;
        private Double attackProbability;
        private Double anonymizationThreshold;

        // Mathematical illustration: smallest k if the threshold applied to the
        // maximum individual risk. It is not a recommendation for non-public releases.
        private Long equivalentK;

        // Reason why the combination cannot be calculated; null for complete outcomes.
        private IncompleteReason problem;
    }
}
