package org.bihealth.mi.risk_assessment_api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.ActivityReviewRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.DataSharingActivityRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.ManualThresholdRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.DataSharingActivityResponseDTO;
import org.bihealth.mi.risk_assessment_api.security.SecurityUtils;
import org.bihealth.mi.risk_assessment_api.service.DataSharingActivityService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST controller for managing the central DataSharingActivity resource.
 *
 * A DataSharingActivity links a dataset assessment with a recipient assessment.
 * Only non-public releases need the recipient assessment, which must then use the
 * same risk configuration. The linked activity is the unit passed to the risk
 * calculation endpoint when the UI asks for an overall risk report.
 */
@RestController
@RequestMapping("/api/data-sharing-activities")
public class DataSharingActivityController {

    private final DataSharingActivityService sharingService;

    /**
     * Creates the controller with the service that owns activity access checks
     * and DTO mapping.
     */
    public DataSharingActivityController(DataSharingActivityService sharingService) {
        this.sharingService = sharingService;
    }

    /**
     * Retrieves all sharing activities visible to the authenticated user.
     *
     * <p>The service decides whether visibility comes from ownership, explicit
     * sharing, or admin privileges.</p>
     *
     * @param token The JWT token of the authenticated user.
     * @return A ResponseEntity containing a list of data sharing activities.
     */
    @GetMapping
    public ResponseEntity<List<DataSharingActivityResponseDTO>> getAllActivities(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        List<DataSharingActivityResponseDTO> dtos = sharingService.findActivitiesByUsername(username, isAdmin);
        return ResponseEntity.ok(dtos);
    }

    /**
     * Retrieves a single sharing activity by its ID.
     *
     * @param id    The ID of the activity to retrieve.
     * @param token The JWT token of the authenticated user for authorization.
     * @return A ResponseEntity containing the requested data sharing activity.
     */
    @GetMapping("/{id}")
    public ResponseEntity<DataSharingActivityResponseDTO> getActivity(
            @PathVariable Long id,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        DataSharingActivityResponseDTO dto = sharingService.getById(id, username, isAdmin);
        return ResponseEntity.ok(dto);
    }

    /**
     * Creates a new data sharing activity.
     *
     * <p>The request references existing dataset and recipient assessments; the
     * service validates that those assessments can be combined.</p>
     *
     * @param dto   The request body containing the details of the activity to create.
     * @param token The JWT token of the authenticated user.
     * @return A ResponseEntity containing the newly created activity with a 201 CREATED status.
     */
    @PostMapping
    public ResponseEntity<DataSharingActivityResponseDTO> createActivity(
            @Validated @RequestBody DataSharingActivityRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        DataSharingActivityResponseDTO created = sharingService.create(dto, username, isAdmin);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Updates an existing data sharing activity.
     *
     * <p>This can change the activity metadata and the linked assessment IDs,
     * subject to the same service-layer access and compatibility checks as
     * creation.</p>
     *
     * @param id    The ID of the activity to update.
     * @param dto   The request body containing the updated details.
     * @param token The JWT token of the authenticated user.
     * @return A ResponseEntity containing the updated activity.
     */
    @PutMapping("/{id}")
    public ResponseEntity<DataSharingActivityResponseDTO> updateActivity(
            @PathVariable Long id,
            @Validated @RequestBody DataSharingActivityRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        DataSharingActivityResponseDTO updated = sharingService.update(id, dto, username, isAdmin);
        return ResponseEntity.ok(updated);
    }

    /**
     * Saves or removes the manual risk threshold used for the activity's risk report.
     *
     * @param id    The ID of the activity to update.
     * @param dto   The request body with the threshold and the version of the activity.
     * @param token The JWT token of the authenticated user.
     * @return A ResponseEntity containing the updated activity.
     */
    @PutMapping("/{id}/manual-threshold")
    public ResponseEntity<DataSharingActivityResponseDTO> updateManualThreshold(
            @PathVariable Long id,
            @RequestBody ManualThresholdRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        DataSharingActivityResponseDTO updated =
                sharingService.updateManualRiskThreshold(id, dto, username, isAdmin);
        return ResponseEntity.ok(updated);
    }

    /**
     * Records an administrative review decision for the activity.
     *
     * @param id    The ID of the activity to review.
     * @param dto   The request body with the new status and optional details.
     * @param token The JWT token of the authenticated user.
     * @return A ResponseEntity containing the updated activity with its review history.
     */
    @PutMapping("/{id}/review")
    public ResponseEntity<DataSharingActivityResponseDTO> updateReview(
            @PathVariable Long id,
            @Validated @RequestBody ActivityReviewRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        return ResponseEntity.ok(sharingService.updateReview(id, dto, username, isAdmin));
    }

    /**
     * Returns the state of the activity, its assessments, and its result that was
     * accepted with a review decision.
     *
     * @param id      The ID of the activity.
     * @param entryId The ID of the acceptance in the review history.
     * @param token   The JWT token of the authenticated user.
     * @return A ResponseEntity containing the state in the format of ActivitySnapshotDTO.
     */
    @GetMapping("/{id}/review/{entryId}/accepted-state")
    public ResponseEntity<JsonNode> getAcceptedState(
            @PathVariable Long id,
            @PathVariable Long entryId,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        return ResponseEntity.ok(sharingService.getAcceptedState(id, entryId, username, isAdmin));
    }

    /**
     * Deletes a data sharing activity with its review history. The linked
     * assessments remain.
     *
     * @param id      The ID of the activity to delete.
     * @param version The version of the activity that the client loaded.
     * @param token   The JWT token of the authenticated user.
     * @return A ResponseEntity with a 204 NO CONTENT status on successful deletion.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteActivity(
            @PathVariable Long id,
            @RequestParam(required = false) Long version,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        sharingService.delete(id, version, username, isAdmin);
        return ResponseEntity.noContent().build();
    }
}
