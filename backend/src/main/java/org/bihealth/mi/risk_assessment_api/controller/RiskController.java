package org.bihealth.mi.risk_assessment_api.controller;

import org.bihealth.mi.risk_assessment_api.dto.request.configuration.RiskConfigurationUpdateRequest;
import org.bihealth.mi.risk_assessment_api.dto.request.risk.RiskRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.RiskOutcomesResponseDTO;
import org.bihealth.mi.risk_assessment_api.security.SecurityUtils;
import org.bihealth.mi.risk_assessment_api.service.RiskOutcomeService;
import org.bihealth.mi.risk_assessment_api.service.RiskService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller for calculating dynamic risk via the Universal Framework Engine.
 *
 * <p>This controller does not own the calculation rules. It forwards a
 * lightweight request to {@link RiskService}, which loads the linked data
 * sharing activity, applies the selected configuration, and returns the report
 * DTO expected by the UI.</p>
 */
@RestController
@RequestMapping("/api/risk")
public class RiskController {

    private final RiskService riskService;
    private final RiskOutcomeService riskOutcomeService;

    /**
     * Creates the controller with the services that calculate activity results and
     * preview configuration outcomes.
     */
    @Autowired
    public RiskController(RiskService riskService, RiskOutcomeService riskOutcomeService) {
        this.riskService = riskService;
        this.riskOutcomeService = riskOutcomeService;
    }

    /**
     * Calculates the total risk based on the user's questionnaire answers.
     *
     * This is a stateless operation that does not persist a report to the database.
     * It requires read access to the activity. Answers are quoted only if the user can
     * also view their assessment, and only administrators receive the scoring details.
     *
     * @param dto The request body containing the activity ID and optional thresholds.
     * @param token The JWT token of the authenticated user.
     * @return A ResponseEntity containing the calculated risk score and its detailed breakdown.
     */
    @PostMapping("/calculate")
    public ResponseEntity<GenericRiskResponseDTO> calculateTotalRisk(
            @RequestBody RiskRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        GenericRiskResponseDTO resp = riskService.calculateRisk(dto, username, isAdmin);
        return ResponseEntity.ok(resp);
    }

    /**
     * Previews all recommendations that a configuration draft can produce for
     * non-public releases.
     *
     * <p>The request has the same shape as a configuration update, so the editor can
     * preview unsaved changes. Nothing is persisted.</p>
     */
    @PostMapping("/outcomes")
    public ResponseEntity<RiskOutcomesResponseDTO> previewOutcomes(
            @RequestBody RiskConfigurationUpdateRequest request
    ) {
        return ResponseEntity.ok(riskOutcomeService.previewOutcomes(request));
    }
}
