package org.bihealth.mi.risk_assessment_api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import org.bihealth.mi.risk_assessment_api.dto.request.CopyRequestDTO;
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
 * REST endpoints for data sharing activities and their reviews.
 */
@RestController
@RequestMapping("/api/data-sharing-activities")
public class DataSharingActivityController {

    private final DataSharingActivityService sharingService;

    public DataSharingActivityController(DataSharingActivityService sharingService) {
        this.sharingService = sharingService;
    }

    /**
     * Returns the activities that the user can view.
     */
    @GetMapping
    public ResponseEntity<List<DataSharingActivityResponseDTO>> getAllActivities(JwtAuthenticationToken token) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        List<DataSharingActivityResponseDTO> dtos = sharingService.findActivitiesByUsername(username, isAdmin);
        return ResponseEntity.ok(dtos);
    }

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
     * Creates an activity. The service checks whether the selected assessments can be combined.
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
     * Creates an independent copy of an activity. It uses the same assessments and starts under
     * review.
     */
    @PostMapping("/{id}/copy")
    public ResponseEntity<DataSharingActivityResponseDTO> copyActivity(
            @PathVariable Long id,
            @Validated @RequestBody CopyRequestDTO dto,
            JwtAuthenticationToken token
    ) {
        String username = SecurityUtils.getUsername(token);
        boolean isAdmin = SecurityUtils.isAdminRole(token);

        DataSharingActivityResponseDTO copy = sharingService.copy(id, dto, username, isAdmin);
        return ResponseEntity.status(HttpStatus.CREATED).body(copy);
    }

    /**
     * Updates an activity and its linked assessments. The same checks apply as for a new activity.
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
     * Saves or removes the manual risk threshold of an activity.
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
     * Records an administrative review decision for an activity.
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
     * Returns the state of the activity, its assessments, and its result that was accepted with a
     * review decision.
     *
     * @param entryId ID of the acceptance in the review history
     * @return the state in the format of ActivitySnapshotDTO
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
     * Deletes an activity with its review history. The linked assessments remain.
     *
     * @param version version of the activity that the client loaded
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
