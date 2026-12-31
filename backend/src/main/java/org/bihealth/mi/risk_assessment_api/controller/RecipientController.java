package org.bihealth.mi.risk_assessment_api.controller;

import org.bihealth.mi.risk_assessment_api.dto.request.CopyRequestDTO;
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
 * REST endpoints for recipients and their assessments.
 */
@RestController
@RequestMapping("/api/recipients")
public class RecipientController {

    private final RecipientService recipientService;
    private final RecipientAssessmentService recipientAssessmentService;

    public RecipientController(RecipientService recipientService, RecipientAssessmentService recipientAssessmentService) {
        this.recipientService = recipientService;
        this.recipientAssessmentService = recipientAssessmentService;
    }

    /**
     * Returns the recipients that the user can view.
     */
    @GetMapping
    public ResponseEntity<List<RecipientResponseDTO>> getAllRecipients(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientService.getAllRecipients(username, isAdmin));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RecipientResponseDTO> getRecipientById(@PathVariable Long id, JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientService.getRecipientById(id, username, isAdmin));
    }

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
     * Creates an independent copy of a recipient, without its assessments.
     */
    @PostMapping("/{id}/copy")
    public ResponseEntity<RecipientResponseDTO> copyRecipient(
            @PathVariable Long id,
            @Validated @RequestBody CopyRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return new ResponseEntity<>(recipientService.copyRecipient(id, dto, username, isAdmin), HttpStatus.CREATED);
    }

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

    // Assessments of recipients

    /**
     * Returns the assessments of all recipients that the user can view.
     */
    @GetMapping("/assessments")
    public ResponseEntity<List<RecipientAssessmentResponseDTO>> getAllAssessments(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientAssessmentService.getAllAssessments(username, isAdmin));
    }

    @GetMapping("/{recipientId}/assessments")
    public ResponseEntity<List<RecipientAssessmentResponseDTO>> getAssessmentsByRecipientId(
            @PathVariable Long recipientId,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(recipientAssessmentService.getAssessmentsByRecipientId(recipientId, username, isAdmin));
    }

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
     * Creates an independent copy of a recipient assessment for the same recipient.
     */
    @PostMapping("/{recipientId}/assessments/{assessmentId}/copy")
    public ResponseEntity<RecipientAssessmentResponseDTO> copyAssessment(
            @PathVariable Long recipientId,
            @PathVariable Long assessmentId,
            @Validated @RequestBody CopyRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return new ResponseEntity<>(
                recipientAssessmentService.copyAssessment(recipientId, assessmentId, dto, username, isAdmin), HttpStatus.CREATED);
    }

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
