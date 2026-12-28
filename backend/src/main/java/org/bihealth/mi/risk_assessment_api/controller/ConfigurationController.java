package org.bihealth.mi.risk_assessment_api.controller;

import org.bihealth.mi.risk_assessment_api.dto.request.configuration.RiskConfigurationUpdateRequest;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO;
import org.bihealth.mi.risk_assessment_api.security.SecurityUtils;
import org.bihealth.mi.risk_assessment_api.service.ConfigurationService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller for risk framework configurations.
 *
 * <p>Configurations define the questionnaire, categories, risk bands, matrices,
 * and thresholds used by the calculation engine. All users can read published
 * configurations. The service only lets administrators read drafts and change or
 * publish configurations.</p>
 */
@RestController
@RequestMapping("/api/configurations")
public class ConfigurationController {

    private final ConfigurationService configService;

    /**
     * Creates the controller with the service that owns configuration lifecycle
     * rules.
     */
    public ConfigurationController(ConfigurationService configService) {
        this.configService = configService;
    }

    /**
     * Returns all configurations visible to the authenticated user.
     */
    @GetMapping
    public ResponseEntity<List<ConfigurationResponseDTO>> getAllConfigurations(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        return ResponseEntity.ok(configService.getAllConfigurations(username, isAdmin));
    }

    /**
     * Returns one configuration by ID, including its questionnaire and scoring
     * structure.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ConfigurationResponseDTO> getConfiguration(@PathVariable Long id, JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        return ResponseEntity.ok(configService.getConfigurationById(id, username, isAdmin));
    }

    /**
     * Returns the content that an administrator edits. This is the published version as
     * long as there is no draft.
     */
    @GetMapping("/{id}/draft")
    public ResponseEntity<ConfigurationResponseDTO> getDraft(@PathVariable Long id, JwtAuthenticationToken token) {
        return ResponseEntity.ok(configService.getDraft(id, SecurityUtils.isAdminRole(token)));
    }

    /**
     * Creates a new configuration as a draft.
     */
    @PostMapping
    public ResponseEntity<ConfigurationResponseDTO> createConfiguration(
            @RequestBody RiskConfigurationUpdateRequest request,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        ConfigurationResponseDTO created = configService.createConfiguration(request, username, isAdmin);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    /**
     * Copies an existing configuration into a new draft.
     *
     * <p>Forking allows customizing a bundled framework without modifying the
     * original version used by other assessments.</p>
     */
    @PostMapping("/{id}/fork")
    public ResponseEntity<ConfigurationResponseDTO> forkConfiguration(
            @PathVariable Long id,
            @RequestParam String newConfigName,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        ConfigurationResponseDTO newConfig = configService.forkConfiguration(id, newConfigName, username, isAdmin);
        return ResponseEntity.ok(newConfig);
    }

    /**
     * Saves the edited content as a draft. A published version stays in use.
     *
     * <p>The service validates whether the caller has seen the latest version and
     * whether the edited framework is consistent.</p>
     */
    @PutMapping("/{id}/draft")
    public ResponseEntity<ConfigurationResponseDTO> saveDraft(
            @PathVariable Long id,
            @RequestBody RiskConfigurationUpdateRequest request,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        return ResponseEntity.ok(configService.saveDraft(id, request, username, isAdmin));
    }

    /**
     * Publishes the edited content of a draft. The request contains the complete
     * content, so that exactly what the administrator sees is published in one step.
     */
    @PostMapping("/{id}/publish")
    public ResponseEntity<ConfigurationResponseDTO> publishDraft(
            @PathVariable Long id,
            @RequestBody RiskConfigurationUpdateRequest request,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        return ResponseEntity.ok(configService.publishDraft(id, request, username, isAdmin));
    }

    @PostMapping("/{id}/archive")
    public ResponseEntity<ConfigurationResponseDTO> archiveConfiguration(
            @PathVariable Long id,
            JwtAuthenticationToken token
    ) {
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(configService.archiveConfiguration(id, isAdmin));
    }

    @PostMapping("/{id}/default")
    public ResponseEntity<ConfigurationResponseDTO> setDefaultConfiguration(
            @PathVariable Long id,
            JwtAuthenticationToken token
    ) {
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(configService.setDefaultConfiguration(id, isAdmin));
    }

    /**
     * Deletes a configuration that has not been used by any assessment.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteConfiguration(@PathVariable Long id, JwtAuthenticationToken token) {
        configService.deleteConfiguration(id, SecurityUtils.isAdminRole(token));
        return ResponseEntity.noContent().build();
    }

    // Controller-local exception handlers convert configuration validation and
    // database uniqueness failures into conflict responses with a predictable
    // JSON shape for the frontend.

    /**
     * Reports invalid configuration operations, such as duplicate names or
     * inconsistent framework structures.
     */
    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    public ResponseEntity<Map<String, String>> handleBadRequestExceptions(RuntimeException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
    }

    /**
     * Reports database uniqueness conflicts using a stable message.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrityViolationException(DataIntegrityViolationException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message",
                "Another configuration with this name exists, or this configuration was changed at the same time."));
    }
}
