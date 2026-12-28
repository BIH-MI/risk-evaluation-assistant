package org.bihealth.mi.risk_assessment_api.controller;

import org.bihealth.mi.risk_assessment_api.dto.request.dataset.DatasetRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.dataset.DatasetAssessmentRequestDTO;

import org.bihealth.mi.risk_assessment_api.dto.response.DeletionImpactDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.dataset.DatasetResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.dataset.DatasetAssessmentResponseDTO;
import org.bihealth.mi.risk_assessment_api.service.DatasetAssessmentService;
import org.bihealth.mi.risk_assessment_api.service.DatasetService;

import org.bihealth.mi.risk_assessment_api.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST controller for dataset resources and dataset-level assessments.
 *
 * <p>The controller only reads the user and the admin role from the JWT. The
 * services check the access, and GlobalExceptionHandler turns their exceptions into
 * HTTP responses.</p>
 */
@RestController
@RequestMapping("/api/datasets")
public class DatasetController {

    private final DatasetService datasetService;
    private final DatasetAssessmentService datasetAssessmentService;

    /**
     * Creates the controller with separate services for dataset metadata and
     * dataset assessment workflows.
     */
    public DatasetController(DatasetService datasetService, DatasetAssessmentService datasetAssessmentService) {
        this.datasetService = datasetService;
        this.datasetAssessmentService = datasetAssessmentService;
    }

    /**
     * Returns all datasets visible to the current user.
     *
     * <p>Admins can see all datasets; regular users are limited by ownership or
     * sharing rules enforced in {@link DatasetService}.</p>
     */
    @GetMapping
    public ResponseEntity<List<DatasetResponseDTO>> getAllDatasets(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(datasetService.findDatasets(username, isAdmin));
    }

    /**
     * Creates a new dataset owned by the authenticated user.
     */
    @PostMapping
    public ResponseEntity<DatasetResponseDTO> addDataset(
            @Validated @RequestBody DatasetRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.status(HttpStatus.CREATED).body(datasetService.addDataset(dto, username, isAdmin));
    }

    /**
     * Updates dataset metadata and table definitions for a dataset the user can
     * edit.
     */
    @PutMapping("/{id}")
    public ResponseEntity<DatasetResponseDTO> updateDataset(
            @PathVariable Long id,
            @Validated @RequestBody DatasetRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(datasetService.updateDataset(id, dto, username, isAdmin));
    }

    /**
     * Returns how many assessments and activities are deleted together with a
     * dataset, or that the deletion is refused, so that the user can be told before
     * confirming.
     */
    @GetMapping("/{id}/deletion-impact")
    public ResponseEntity<DeletionImpactDTO> getDatasetDeletionImpact(
            @PathVariable Long id,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(datasetService.getDeletionImpact(id, username, isAdmin));
    }

    /**
     * Deletes a dataset with its assessments and the user's own data-sharing activities
     * that use them. Activities of other users and activities that were accepted at any
     * time are protected, and the deletion is then refused.
     *
     * @param version Version of the dataset that the client loaded.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDataset(
            @PathVariable Long id,
            @RequestParam(required = false) Long version,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        datasetService.deleteDataset(id, version, username, isAdmin);
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------------------------------
    // Dataset-level assessments
    // ------------------------------------------------------------------------

    /**
     * Returns all dataset assessments visible to the authenticated user,
     * regardless of parent dataset.
     */
    @GetMapping("/assessments")
    public ResponseEntity<List<DatasetAssessmentResponseDTO>> getAllDatasetAssessments(
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        List<DatasetAssessmentResponseDTO> dtos =
                datasetAssessmentService.findAssessments(username, isAdmin);
        return ResponseEntity.ok(dtos);
    }

    /**
     * Returns the assessments attached to a specific dataset.
     */
    @GetMapping("/{datasetId}/assessments")
    public ResponseEntity<List<DatasetAssessmentResponseDTO>> getAssessmentsForDataset(
            @PathVariable Long datasetId,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        List<DatasetAssessmentResponseDTO> dtos =
                datasetAssessmentService.getAssessmentsForDataset(datasetId, username, isAdmin);
        return ResponseEntity.ok(dtos);
    }

    /**
     * Creates a framework-specific assessment for the selected dataset.
     */
    @PostMapping("/{datasetId}/assessments")
    public ResponseEntity<DatasetAssessmentResponseDTO> addDatasetAssessment(
            @PathVariable Long datasetId,
            @Validated @RequestBody DatasetAssessmentRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        DatasetAssessmentResponseDTO created =
                datasetAssessmentService.createDatasetAssessment(datasetId, dto, username, isAdmin);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Replaces the answers and metadata for an existing dataset assessment.
     */
    @PutMapping("/{datasetId}/assessments/{assessmentId}")
    public ResponseEntity<DatasetAssessmentResponseDTO> updateDatasetAssessment(
            @PathVariable Long datasetId,
            @PathVariable Long assessmentId,
            @Validated @RequestBody DatasetAssessmentRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        DatasetAssessmentResponseDTO updated =
                datasetAssessmentService.updateDatasetAssessment(datasetId, assessmentId, dto, username, isAdmin);
        return ResponseEntity.ok(updated);
    }

    /**
     * Returns how many activities are deleted together with a dataset assessment.
     */
    @GetMapping("/{datasetId}/assessments/{assessmentId}/deletion-impact")
    public ResponseEntity<DeletionImpactDTO> getAssessmentDeletionImpact(
            @PathVariable Long datasetId,
            @PathVariable Long assessmentId,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);
        return ResponseEntity.ok(
                datasetAssessmentService.getDeletionImpact(datasetId, assessmentId, username, isAdmin));
    }

    /**
     * Deletes one dataset assessment and the user's own data-sharing activities that use
     * it, unless one of the activities is protected as for a dataset.
     *
     * @param version Version of the assessment that the client loaded.
     */
    @DeleteMapping("/{datasetId}/assessments/{assessmentId}")
    public ResponseEntity<Void> deleteDatasetAssessment(
            @PathVariable Long datasetId,
            @PathVariable Long assessmentId,
            @RequestParam(required = false) Long version,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        datasetAssessmentService.deleteDatasetAssessment(datasetId, assessmentId, version, username, isAdmin);
        return ResponseEntity.noContent().build();
    }
}
