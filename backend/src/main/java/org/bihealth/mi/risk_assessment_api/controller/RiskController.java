package org.bihealth.mi.risk_assessment_api.controller;

import org.bihealth.mi.risk_assessment_api.dto.request.risk.RiskRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO;
import org.bihealth.mi.risk_assessment_api.security.SecurityUtils;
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

    /**
     * Creates the controller with the service that performs the risk
     * calculation and report mapping.
     */
    @Autowired
    public RiskController(RiskService riskService) {
        this.riskService = riskService;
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
}
