package org.bihealth.mi.risk_assessment_api.service;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.ActivityReviewRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.DataSharingActivityRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.DataSharingActivityTableAssessmentRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.DataSharingActivityTableAttributeAssessmentRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.activity.ManualThresholdRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.DataSharingActivityResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO;
import org.bihealth.mi.risk_assessment_api.enums.ReviewChangeReason;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.exception.RefusedActionException;
import org.bihealth.mi.risk_assessment_api.model.Shareable;
import org.bihealth.mi.risk_assessment_api.model.activity.ActivityReviewEntry;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringDimension;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystemVersion;
import org.bihealth.mi.risk_assessment_api.repository.activity.DataSharingActivityRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.recipient.RecipientAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.recipient.RecipientRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.bihealth.mi.risk_assessment_api.security.Permissions;
import org.bihealth.mi.risk_assessment_api.utils.RiskModelRules;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Service for creating and managing DataSharingActivity aggregates.
 *
 * <p>An activity is the unit evaluated by the risk endpoint: it links a dataset
 * assessment to a recipient assessment (required for non-public releases only)
 * and may hold activity-specific overrides for table and attribute risk
 * metadata.</p>
 */
@Service
@Transactional
@RequiredArgsConstructor
public class DataSharingActivityService {

    // Root repository for activity records.
    private final DataSharingActivityRepository repository;

    // Repositories used to resolve the IDs referenced by activity requests.
    private final DatasetAssessmentRepository datasetAssessmentRepo;
    private final RecipientRepository recipientRepo;
    private final RecipientAssessmentRepository recipientAssessmentRepo;

    private final UserAccountService userAccountService;
    private final AttributeScoringSystemService attributeScoringSystemService;
    private final RiskService riskService;
    private final ActivitySnapshotService snapshotService;
    private final EntityManager entityManager;

    /**
     * Returns activities visible to a user.
     *
     * <p>Admins receive all activities. Regular users receive the union of
     * activities they created and activities explicitly shared with them.</p>
     */
    @Transactional(readOnly = true)
    public List<DataSharingActivityResponseDTO> findActivitiesByUsername(String username, boolean isAdmin) {
        List<DataSharingActivity> activities = isAdmin
                ? repository.findAll()
                : repository.findByCreatorUsernameOrSharedUsernamesContains(username, username);
        return activities.stream()
                .map(activity -> toResponse(activity, username, isAdmin))
                .toList();
    }

    /**
     * Loads one activity and verifies read access.
     */
    @Transactional(readOnly = true)
    public DataSharingActivityResponseDTO getById(Long id, String username, boolean isAdmin) {
        DataSharingActivity activity = findActivity(id);
        AccessPolicy.permissionsFor(activity, username, isAdmin).requireView();
        return toResponse(activity, username, isAdmin);
    }

    /**
     * Creates a new activity from existing dataset and recipient assessments.
     *
     * <p>The assessments may belong to records that other users have shared. The new
     * activity itself belongs to the current user and starts under review.</p>
     */
    public DataSharingActivityResponseDTO create(DataSharingActivityRequestDTO dto, String username, boolean isAdmin) {
        DataSharingActivity activity = new DataSharingActivity();
        activity.setCreatorUsername(username);
        userAccountService.share(activity, dto.getSharedUsernames());
        applyRequest(activity, dto, username, isAdmin);
        activity.startReview();
        return save(activity, username, isAdmin);
    }

    /**
     * Updates activity metadata, linked assessments, and nested override rows.
     *
     * <p>A new review status is recorded as a decision about the updated activity.
     * Otherwise, an accepted activity returns to review if inputs of its risk
     * assessment change.</p>
     */
    public DataSharingActivityResponseDTO update(Long id, DataSharingActivityRequestDTO dto, String username, boolean isAdmin) {
        DataSharingActivity activity = findEditableActivity(id, dto.getVersion(), username, isAdmin);
        List<Object> previousInputs = reviewedInputs(activity);

        userAccountService.share(activity, dto.getSharedUsernames());
        applyRequest(activity, dto, username, isAdmin);

        ReviewStatus newStatus = dto.getReviewStatus();
        if (newStatus != null && newStatus != activity.getReviewStatus()) {
            // The edit form has no fields for a comment or a reassessment date, so a
            // planned date is kept.
            recordDecision(activity, new ActivityReviewRequestDTO(dto.getVersion(),
                    dto.getDatasetAssessmentVersion(), dto.getRecipientAssessmentVersion(),
                    newStatus, null, activity.plannedReassessmentDate()), username, isAdmin);
        } else if (!previousInputs.equals(reviewedInputs(activity))) {
            // An earlier acceptance does not cover the changed inputs.
            activity.reopenReview(username);
        }
        return save(activity, username, isAdmin);
    }

    /**
     * Saves or removes the manual risk threshold of an activity.
     */
    public DataSharingActivityResponseDTO updateManualRiskThreshold(Long id, ManualThresholdRequestDTO dto, String username, boolean isAdmin) {
        DataSharingActivity activity = findEditableActivity(id, dto.getVersion(), username, isAdmin);
        Double threshold = dto.getManualRiskThreshold();

        if (threshold != null && !RiskModelRules.isUsableProbability(threshold)) {
            throw new IllegalArgumentException("The risk threshold must be greater than 0% and at most 100%.");
        }

        if (!Objects.equals(activity.getManualRiskThreshold(), threshold)) {
            activity.setManualRiskThreshold(threshold);
            activity.reopenReview(username);
        }
        return save(activity, username, isAdmin);
    }

    /**
     * Records an administrative review decision.
     *
     * <p>Acceptance refers to the assessment only. It neither confirms that the data
     * are anonymous nor authorizes their release. The accepted state is stored with
     * the decision and does not change when the assessments are edited later.</p>
     *
     * @throws RefusedActionException if the activity is accepted without a complete result
     */
    public DataSharingActivityResponseDTO updateReview(Long id, ActivityReviewRequestDTO dto, String username, boolean isAdmin) {
        DataSharingActivity activity = findEditableActivity(id, dto.getVersion(), username, isAdmin);
        recordDecision(activity, dto, username, isAdmin);
        return save(activity, username, isAdmin);
    }

    private void recordDecision(DataSharingActivity activity, ActivityReviewRequestDTO dto, String username, boolean isAdmin) {
        boolean accepted = dto.getStatus() == ReviewStatus.ACCEPTED;

        if (accepted) {
            if (activity.getRecipient() != null) {
                requireUse(AccessPolicy.permissionsFor(activity.getRecipient(), username, isAdmin));
            }
            requireReviewedVersion(activity.getDatasetAssessment(), dto.getDatasetAssessmentVersion(), username, isAdmin);
            requireReviewedVersion(activity.getRecipientAssessment(), dto.getRecipientAssessmentVersion(), username, isAdmin);
        }

        String comment = dto.getComment() == null || dto.getComment().isBlank() ? null : dto.getComment().trim();
        ActivityReviewEntry entry = activity.recordReview(dto.getStatus(), ReviewChangeReason.REVIEWER_DECISION,
                comment, dto.getNextReassessmentDate(), username);
        if (accepted) {
            entry.setSnapshot(snapshotService.capture(activity, calculateAcceptedResult(activity)));
        }
    }

    /**
     * Calculates the result that is accepted and stored in the snapshot.
     *
     * <p>It is always calculated again, from the locked assessments with their configuration
     * versions and from the manual threshold. A high risk does not prevent an acceptance,
     * but a missing recommendation does. The exception then discards the whole change,
     * including the review entry.</p>
     */
    private GenericRiskResponseDTO calculateAcceptedResult(DataSharingActivity activity) {
        GenericRiskResponseDTO result =
                riskService.calculateRisk(activity, activity.getManualRiskThreshold(), assessment -> true);
        if (result.getRecommendation() == null) {
            throw new RefusedActionException("RESULT_INCOMPLETE",
                    "The activity cannot be accepted because its risk assessment is incomplete: "
                            + result.getIncompleteReasons());
        }
        return result;
    }

    /**
     * Returns the state that was accepted with a review decision.
     */
    @Transactional(readOnly = true)
    public JsonNode getAcceptedState(Long id, Long reviewEntryId, String username, boolean isAdmin) {
        DataSharingActivity activity = findActivity(id);
        AccessPolicy.permissionsFor(activity, username, isAdmin).requireView();

        return activity.getReviewHistory().stream()
                .filter(entry -> entry.getId().equals(reviewEntryId) && entry.getSnapshot() != null)
                .findFirst()
                .map(entry -> snapshotService.read(entry.getSnapshot(), username, isAdmin))
                .orElseThrow(() -> new EntityNotFoundException("No accepted state found: " + reviewEntryId));
    }

    /**
     * Deletes an activity with its review history. The linked assessments remain.
     */
    public void delete(Long id, Long version, String username, boolean isAdmin) {
        DataSharingActivity activity = findActivity(id);
        AccessPolicy.permissionsFor(activity, username, isAdmin).requireDelete();
        activity.requireVersion(version);
        repository.delete(activity);
    }

    private DataSharingActivity findActivity(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Activity not found: " + id));
    }

    private DataSharingActivity findEditableActivity(Long id, Long version, String username, boolean isAdmin) {
        DataSharingActivity activity = findActivity(id);
        AccessPolicy.permissionsFor(activity, username, isAdmin).requireEdit();
        activity.requireVersion(version);
        return activity;
    }

    private DataSharingActivityResponseDTO save(DataSharingActivity activity, String username, boolean isAdmin) {
        activity.markModified(username);
        return toResponse(repository.saveAndFlush(activity), username, isAdmin);
    }

    private DataSharingActivityResponseDTO toResponse(DataSharingActivity activity, String username, boolean isAdmin) {
        DatasetAssessment datasetAssessment = activity.getDatasetAssessment();
        return new DataSharingActivityResponseDTO(
                activity,
                AccessPolicy.permissionsFor(activity, username, isAdmin),
                isAvailable(datasetAssessment == null ? null : datasetAssessment.getDataset(), username, isAdmin),
                isAvailable(activity.getRecipient(), username, isAdmin)
        );
    }

    private boolean isAvailable(Shareable linkedRecord, String username, boolean isAdmin) {
        return linkedRecord != null && AccessPolicy.permissionsFor(linkedRecord, username, isAdmin).canView();
    }

    private void applyRequest(DataSharingActivity activity, DataSharingActivityRequestDTO dto, String username, boolean isAdmin) {
        DatasetAssessment datasetAssessment =
                findUsableAssessment(datasetAssessmentRepo, dto.getDatasetAssessmentId(), username, isAdmin);
        Recipient recipient = dto.getRecipientId() == null
                ? null
                : findUsableRecipient(dto.getRecipientId(), username, isAdmin);
        RecipientAssessment recipientAssessment = dto.getRecipientAssessmentId() == null
                ? null
                : findUsableAssessment(recipientAssessmentRepo, dto.getRecipientAssessmentId(), username, isAdmin);
        validateSelection(dto, datasetAssessment, recipientAssessment);

        activity.setName(dto.getName());
        activity.setDescription(dto.getDescription());
        activity.setReleaseModel(dto.getReleaseModel());
        activity.setDatasetAssessment(datasetAssessment);
        activity.selectRecipient(recipient, recipientAssessment);
        syncOverrides(activity, dto.getTableAssessments());
    }

    /**
     * Users do not have to own an assessment to use it, but they need access to its
     * dataset or recipient.
     */
    private <T extends BaseAssessment> T findUsableAssessment(
            JpaRepository<T, Long> assessments,
            Long id,
            String username,
            boolean isAdmin
    ) {
        T assessment = assessments.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Assessment not found: " + id));
        requireUse(AccessPolicy.permissionsFor(assessment, username, isAdmin));
        return assessment;
    }

    private Recipient findUsableRecipient(Long id, String username, boolean isAdmin) {
        Recipient recipient = recipientRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Recipient not found: " + id));
        requireUse(AccessPolicy.permissionsFor(recipient, username, isAdmin));
        return recipient;
    }

    private void requireUse(Permissions permissions) {
        if (!permissions.canUse()) {
            throw new SecurityException(
                    "You do not have access to a linked dataset or recipient. Please select another one.");
        }
    }

    /**
     * An acceptance only applies to the assessment version that the reviewer has seen.
     * The lock delays changes of the assessment until the acceptance is saved.
     */
    private void requireReviewedVersion(BaseAssessment assessment, Long reviewedVersion, String username, boolean isAdmin) {
        if (assessment == null) {
            return;
        }
        requireUse(AccessPolicy.permissionsFor(assessment, username, isAdmin));
        assessment.requireVersion(reviewedVersion);
        entityManager.lock(assessment, LockModeType.PESSIMISTIC_READ);
    }

    /**
     * Checks whether the selected records belong together and are complete.
     *
     * <p>Non-public releases need a recipient assessment made with the same
     * configuration, because both assessments are combined in one calculation. For
     * other release models the recipient is only descriptive, and public releases can
     * name one that was not assessed.</p>
     */
    private void validateSelection(
            DataSharingActivityRequestDTO dto,
            DatasetAssessment datasetAssessment,
            RecipientAssessment recipientAssessment
    ) {
        if (!datasetAssessment.getDataset().getId().equals(dto.getDatasetId())) {
            throw new IllegalArgumentException("The dataset assessment does not belong to the selected dataset.");
        }
        if (recipientAssessment == null) {
            if (dto.getReleaseModel() == ReleaseModel.NON_PUBLIC) {
                throw new IllegalArgumentException(
                        "A recipient and a recipient assessment are required for non-public releases.");
            }
            if (dto.getReleaseModel() == ReleaseModel.SEMI_PUBLIC && dto.getRecipientId() != null) {
                throw new IllegalArgumentException("Select an assessment of the recipient or remove the recipient.");
            }
            return;
        }
        if (!recipientAssessment.getRecipient().getId().equals(dto.getRecipientId())) {
            throw new IllegalArgumentException("The recipient assessment does not belong to the selected recipient.");
        }
        if (dto.getReleaseModel() == ReleaseModel.NON_PUBLIC && !Objects.equals(
                datasetAssessment.getConfiguration().getId(), recipientAssessment.getConfiguration().getId())) {
            throw new IllegalArgumentException(
                    "The dataset and recipient assessments must use the same risk configuration.");
        }
    }

    /**
     * Collects the inputs that an accepted review refers to. Overrides count only
     * if they deviate from the linked dataset assessment.
     */
    private List<Object> reviewedInputs(DataSharingActivity activity) {
        Map<Long, List<Object>> overrides = new HashMap<>();
        for (DataSharingActivityTableAssessment tableAssessment : activity.getTableAssessments()) {
            for (DataSharingActivityTableAssessmentAttribute attribute : tableAssessment.getAttributes()) {
                DatasetTableAssessmentAttribute source = attribute.getTableAssessmentAttribute();
                List<Object> values = Arrays.asList(attribute.isDirectIdentifier(), attribute.getSensitivity(),
                        attribute.getReplicability(), attribute.getAvailability(), attribute.getDistinguishability());
                List<Object> sourceValues = Arrays.asList(source.isDirectIdentifier(), source.getSensitivity(),
                        source.getReplicability(), source.getAvailability(), source.getDistinguishability());
                if (!attribute.isRatingMissing() && !values.equals(sourceValues)) {
                    overrides.put(source.getId(), values);
                }
            }
        }

        return Arrays.asList(
                activity.getDatasetAssessment() == null ? null : activity.getDatasetAssessment().getId(),
                activity.getRecipient() == null ? null : activity.getRecipient().getId(),
                activity.getRecipientAssessment() == null ? null : activity.getRecipientAssessment().getId(),
                activity.getReleaseModel(),
                overrides
        );
    }

    /**
     * Makes the activity-specific scores match the request. Omitted rows are removed.
     */
    private void syncOverrides(
            DataSharingActivity activity,
            List<DataSharingActivityTableAssessmentRequestDTO> tableDtos
    ) {
        DatasetAssessment assessment = activity.getDatasetAssessment();
        AttributeScoringSystemVersion scoringVersion = assessment.getAttributeScoringSystemVersion() != null
                ? assessment.getAttributeScoringSystemVersion()
                : attributeScoringSystemService.getDefaultActiveVersion();

        Map<Long, DatasetTableAssessment> sourceTables = assessment.getTableAssessments().stream()
                .collect(Collectors.toMap(DatasetTableAssessment::getId, Function.identity()));
        Map<Long, DataSharingActivityTableAssessment> existingTables = activity.getTableAssessments().stream()
                .collect(Collectors.toMap(table -> table.getTable().getId(), Function.identity()));

        List<DataSharingActivityTableAssessment> tables = new ArrayList<>();
        if (tableDtos != null) {
            for (DataSharingActivityTableAssessmentRequestDTO tableDto : tableDtos) {
                DatasetTableAssessment source = sourceTables.get(tableDto.getTableId());
                if (source == null) {
                    throw new IllegalArgumentException(
                            "The table does not belong to the selected dataset assessment: " + tableDto.getTableId());
                }

                DataSharingActivityTableAssessment table =
                        existingTables.getOrDefault(source.getId(), new DataSharingActivityTableAssessment());
                table.setDataSharingActivity(activity);
                table.setTable(source);
                syncAttributes(table, tableDto.getAttributes(), scoringVersion);
                tables.add(table);
            }
        }

        activity.getTableAssessments().clear();
        activity.getTableAssessments().addAll(tables);
    }

    private void syncAttributes(
            DataSharingActivityTableAssessment table,
            List<DataSharingActivityTableAttributeAssessmentRequestDTO> attributeDtos,
            AttributeScoringSystemVersion scoringVersion
    ) {
        Map<Long, DatasetTableAssessmentAttribute> sourceAttributes = table.getTable().getAttributes().stream()
                .collect(Collectors.toMap(DatasetTableAssessmentAttribute::getId, Function.identity()));
        Map<Long, DataSharingActivityTableAssessmentAttribute> existingAttributes = table.getAttributes().stream()
                .collect(Collectors.toMap(
                        attribute -> attribute.getTableAssessmentAttribute().getId(), Function.identity()));

        List<DataSharingActivityTableAssessmentAttribute> attributes = new ArrayList<>();
        if (attributeDtos != null) {
            for (DataSharingActivityTableAttributeAssessmentRequestDTO attributeDto : attributeDtos) {
                DatasetTableAssessmentAttribute source = sourceAttributes.get(attributeDto.getAttributeId());
                if (source == null) {
                    throw new IllegalArgumentException(
                            "The attribute does not belong to the selected table: " + attributeDto.getAttributeId());
                }

                DataSharingActivityTableAssessmentAttribute attribute = existingAttributes.getOrDefault(
                        source.getId(), new DataSharingActivityTableAssessmentAttribute());
                attribute.setTableAssessment(table);
                attribute.setTableAssessmentAttribute(source);
                applyScores(attribute, attributeDto, scoringVersion);
                attributes.add(attribute);
            }
        }

        table.getAttributes().clear();
        table.getAttributes().addAll(attributes);
    }

    private void applyScores(
            DataSharingActivityTableAssessmentAttribute attribute,
            DataSharingActivityTableAttributeAssessmentRequestDTO dto,
            AttributeScoringSystemVersion scoringVersion
    ) {
        DatasetTableAssessmentAttribute source = attribute.getTableAssessmentAttribute();
        boolean directIdentifier = Boolean.TRUE.equals(dto.getDirectIdentifier());
        attribute.setDirectIdentifier(directIdentifier);

        if (directIdentifier || source.getAttribute().isExcluded()) {
            attribute.setSensitivity(null);
            attribute.setReplicability(null);
            attribute.setAvailability(null);
            attribute.setDistinguishability(null);
            return;
        }

        String context = "Activity attribute " + source.getId();
        attributeScoringSystemService.validateScoreValue(
                scoringVersion, AttributeScoringDimension.SENSITIVITY, dto.getSensitivity(), context);
        attributeScoringSystemService.validateScoreValue(
                scoringVersion, AttributeScoringDimension.REPLICABILITY, dto.getReplicability(), context);
        attributeScoringSystemService.validateScoreValue(
                scoringVersion, AttributeScoringDimension.AVAILABILITY, dto.getAvailability(), context);
        attributeScoringSystemService.validateScoreValue(
                scoringVersion, AttributeScoringDimension.DISTINGUISHABILITY, dto.getDistinguishability(), context);

        attribute.setSensitivity(dto.getSensitivity());
        attribute.setReplicability(dto.getReplicability());
        attribute.setAvailability(dto.getAvailability());
        attribute.setDistinguishability(dto.getDistinguishability());
    }
}
