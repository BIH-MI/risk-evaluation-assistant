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
 * REST endpoints for calculating the result of an activity and for previewing a configuration.
 */
@RestController
@RequestMapping("/api/risk")
public class RiskController {

    private final RiskService riskService;
    private final RiskOutcomeService riskOutcomeService;

    @Autowired
    public RiskController(RiskService riskService, RiskOutcomeService riskOutcomeService) {
        this.riskService = riskService;
        this.riskOutcomeService = riskOutcomeService;
    }

    /**
     * Calculates the result of an activity without saving it.
     *
     * <p>The user must be able to view the activity. Answers are only included if the user can also
     * view their assessment, and only administrators receive the details of the scoring.</p>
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
     * Previews all recommendations that a configuration can produce for non-public releases.
     *
     * <p>The request has the format of a configuration update, so that unsaved changes can be
     * previewed. Nothing is saved.</p>
     */
    @PostMapping("/outcomes")
    public ResponseEntity<RiskOutcomesResponseDTO> previewOutcomes(
            @RequestBody RiskConfigurationUpdateRequest request
    ) {
        return ResponseEntity.ok(riskOutcomeService.previewOutcomes(request));
    }
}
