package org.bihealth.mi.risk_assessment_api.controller;

import org.bihealth.mi.risk_assessment_api.dto.request.recipient.RecipientRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.recipient.RecipientAssessmentRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.DeletionImpactDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.recipient.RecipientResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.recipient.RecipientAssessmentResponseDTO;
import org.bihealth.mi.risk_assessment_api.security.SecurityUtils;
import org.bihealth.mi.risk_assessment_api.service.RecipientService;
import org.bihealth.mi.risk_assessment_api.service.RecipientAssessmentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST controller for recipient resources and recipient-level assessments.
 *
 * <p>Recipients describe the party receiving data. Their assessments capture
 * contextual controls, contractual controls, and likelihood factors that later
 * contribute to the context-risk part of the REA calculation.</p>
 */
@RestController
@RequestMapping("/api/recipients")
public class RecipientController {

    private final RecipientService recipientService;
    private final RecipientAssessmentService recipientAssessmentService;

    /**
     * Creates the controller with separate services for recipient metadata and
     * recipient assessment workflows.
     */
    public RecipientController(RecipientService recipientService, RecipientAssessmentService recipientAssessmentService) {
        this.recipientService = recipientService;
        this.recipientAssessmentService = recipientAssessmentService;
    }

    /**
     * Returns all recipients visible to the authenticated user.
     */
    @GetMapping
    public ResponseEntity<List<RecipientResponseDTO>> getAllRecipients(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientService.getAllRecipients(username, isAdmin));
    }

    /**
     * Returns one recipient by ID after service-layer access checks.
     */
    @GetMapping("/{id}")
    public ResponseEntity<RecipientResponseDTO> getRecipientById(@PathVariable Long id, JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientService.getRecipientById(id, username, isAdmin));
    }

    /**
     * Creates a new recipient profile for the authenticated user.
     */
    @PostMapping
    public ResponseEntity<RecipientResponseDTO> createRecipient(
            @Validated @RequestBody RecipientRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return new ResponseEntity<>(recipientService.createRecipient(dto, username, isAdmin), HttpStatus.CREATED);
    }

    /**
     * Updates recipient profile metadata for a recipient the user can edit.
     */
    @PutMapping("/{id}")
    public ResponseEntity<RecipientResponseDTO> updateRecipient(
            @PathVariable Long id,
            @Validated @RequestBody RecipientRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientService.updateRecipient(id, dto, username, isAdmin));
    }

    /**
     * Returns how many assessments and activities are deleted together with a
     * recipient, or that the deletion is refused, so that the user can be told before
     * confirming.
     */
    @GetMapping("/{id}/deletion-impact")
    public ResponseEntity<DeletionImpactDTO> getRecipientDeletionImpact(
            @PathVariable Long id,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientService.getDeletionImpact(id, username, isAdmin));
    }

    /**
     * Deletes a recipient with its assessments and the user's own data-sharing activities
     * that refer to it, also those that name it without an assessment. Activities of other
     * users and activities that were accepted at any time are protected, and the deletion
     * is then refused.
     *
     * @param version Version of the recipient that the client loaded.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRecipient(
            @PathVariable Long id,
            @RequestParam(required = false) Long version,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        recipientService.deleteRecipient(id, version, username, isAdmin);
        return ResponseEntity.noContent().build();
    }

    // --- RECIPIENT ASSESSMENT ENDPOINTS ---

    /**
     * Returns all recipient assessments visible to the authenticated user,
     * regardless of parent recipient.
     *
     * <p>This route is declared before {@code /{recipientId}/assessments} so
     * the literal {@code assessments} path segment is not treated as a recipient
     * ID.</p>
     */
    @GetMapping("/assessments")
    public ResponseEntity<List<RecipientAssessmentResponseDTO>> getAllAssessments(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientAssessmentService.getAllAssessments(username, isAdmin));
    }

    /**
     * Returns all assessments attached to a specific recipient.
     */
    @GetMapping("/{recipientId}/assessments")
    public ResponseEntity<List<RecipientAssessmentResponseDTO>> getAssessmentsByRecipientId(
            @PathVariable Long recipientId,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientAssessmentService.getAssessmentsByRecipientId(recipientId, username, isAdmin));
    }

    /**
     * Creates a framework-specific assessment for a recipient.
     */
    @PostMapping("/{recipientId}/assessments")
    public ResponseEntity<RecipientAssessmentResponseDTO> createAssessment(
            @PathVariable Long recipientId,
            @Validated @RequestBody RecipientAssessmentRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return new ResponseEntity<>(recipientAssessmentService.createAssessment(recipientId, dto, username, isAdmin), HttpStatus.CREATED);
    }

    /**
     * Replaces the answers and metadata for an existing recipient assessment.
     */
    @PutMapping("/{recipientId}/assessments/{assessmentId}")
    public ResponseEntity<RecipientAssessmentResponseDTO> updateAssessment(
            @PathVariable Long recipientId,
            @PathVariable Long assessmentId,
            @Validated @RequestBody RecipientAssessmentRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientAssessmentService.updateAssessment(recipientId, assessmentId, dto, username, isAdmin));
    }

    /**
     * Returns how many activities are deleted together with a recipient assessment.
     */
    @GetMapping("/{recipientId}/assessments/{assessmentId}/deletion-impact")
    public ResponseEntity<DeletionImpactDTO> getAssessmentDeletionImpact(
            @PathVariable Long recipientId,
            @PathVariable Long assessmentId,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(
                recipientAssessmentService.getDeletionImpact(recipientId, assessmentId, username, isAdmin));
    }

    /**
     * Deletes one recipient assessment and the user's own data-sharing activities that use
     * it, unless one of the activities is protected as for a recipient.
     *
     * @param version Version of the assessment that the client loaded.
     */
    @DeleteMapping("/{recipientId}/assessments/{assessmentId}")
    public ResponseEntity<Void> deleteAssessment(
            @PathVariable Long recipientId,
            @PathVariable Long assessmentId,
            @RequestParam(required = false) Long version,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        recipientAssessmentService.deleteAssessment(recipientId, assessmentId, version, username, isAdmin);
        return ResponseEntity.noContent().build();
    }
}
