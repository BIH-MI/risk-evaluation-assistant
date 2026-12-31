package org.bihealth.mi.risk_assessment_api.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.CopyRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.dataset.DatasetAssessmentRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.dataset.DatasetTableAssessmentAttributeRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.dataset.DatasetTableAssessmentRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.questionnaire.AnswerRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.DeletionImpactDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.dataset.DatasetAssessmentResponseDTO;
import org.bihealth.mi.risk_assessment_api.exception.RefusedActionException;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringDimension;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystemVersion;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.dataset.DatasetRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.DATASET_PHASE;

/**
 * Manages the assessments of datasets.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class DatasetAssessmentService {

    private final DatasetAssessmentRepository assessmentRepository;
    private final DatasetRepository datasetRepository;
    private final ConfigurationService configurationService;
    private final AttributeScoringSystemService attributeScoringSystemService;

    private final DependentActivityService dependentActivityService;
    private final EntityManager entityManager;

    /**
     * Retrieves all assessments. Admins see all, regular users those of their own
     * datasets and of datasets shared with them.
     */
    @Transactional(readOnly = true)
    public List<DatasetAssessmentResponseDTO> findAssessments(String username, boolean isAdmin) {
        List<DatasetAssessment> assessments = isAdmin
                ? assessmentRepository.findAll()
                : datasetRepository.findByCreatorUsernameOrSharedUsernamesContains(username, username).stream()
                .flatMap(dataset -> dataset.getDatasetAssessments().stream())
                .toList();
        return toResponses(assessments, username, isAdmin);
    }

    /**
     * Retrieves all DatasetAssessments for a specific dataset, ensuring access rights.
     */
    @Transactional(readOnly = true)
    public List<DatasetAssessmentResponseDTO> getAssessmentsForDataset(Long datasetId, String username, boolean isAdmin) {
        AccessPolicy.permissionsFor(findDataset(datasetId), username, isAdmin).requireView();
        return toResponses(assessmentRepository.findByDatasetId(datasetId), username, isAdmin);
    }

    /**
     * Creates a new DatasetAssessment for a given dataset.
     *
     * <p>New assessments become part of the dataset. Users who can only view and use
     * the dataset therefore cannot add them.</p>
     */
    public DatasetAssessmentResponseDTO createDatasetAssessment(Long datasetId, DatasetAssessmentRequestDTO dto, String username, boolean isAdmin) {
        Dataset dataset = findDataset(datasetId);
        AccessPolicy.permissionsFor(dataset, username, isAdmin).requireEdit();

        ConfigurationVersion configurationVersion = configurationService.getSelectedActiveVersion(
                dto.getConfigurationId(), dto.getConfigurationVersionId());

        DatasetAssessment assessment = new DatasetAssessment();
        assessment.setDataset(dataset);
        assessment.setCreatorUsername(username);
        assessment.setConfiguration(configurationVersion.getConfiguration());
        assessment.setConfigurationVersion(configurationVersion);
        setScoringVersion(assessment, attributeScoringSystemService.getSelectedActiveVersion(
                dto.getAttributeScoringSystemId(), dto.getAttributeScoringSystemVersionId()));

        applyRequest(assessment, dto);
        return save(assessment, username, isAdmin);
    }

    /**
     * Creates an independent assessment of the same dataset with the saved answers and ratings of
     * an existing one.
     *
     * <p>Both refer to the same dataset, configuration version, and scoring system version. The
     * answers and ratings are new records, so that changes only affect one of the assessments. As
     * for every new assessment, the user has to manage the dataset.</p>
     */
    public DatasetAssessmentResponseDTO copyDatasetAssessment(Long datasetId, Long assessmentId, CopyRequestDTO dto, String username, boolean isAdmin) {
        DatasetAssessment source = findAssessment(datasetId, assessmentId);
        AccessPolicy.permissionsFor(source.getDataset(), username, isAdmin).requireEdit();
        source.requireVersion(dto.getVersion());
        // Refuses the copy at the end if somebody changes the assessment while it is read. This
        // neither blocks nor changes the original.
        entityManager.lock(source, LockModeType.OPTIMISTIC);
        source.requireAvailableConfiguration();

        DatasetAssessment copy = new DatasetAssessment();
        copy.setDataset(source.getDataset());
        copy.setCreatorUsername(username);
        copy.setName(dto.getName());
        copy.setDescription(source.getDescription());
        copy.setConfiguration(source.getConfiguration());
        copy.setConfigurationVersion(source.effectiveConfigurationVersion());
        copy.setAttributeScoringSystem(source.getAttributeScoringSystem());
        copy.setAttributeScoringSystemVersion(source.getAttributeScoringSystemVersion());
        copy.setAttributeIdentifiabilityThreshold(source.getAttributeIdentifiabilityThreshold());
        copy.setAttributeSensitivityThreshold(source.getAttributeSensitivityThreshold());
        AnswerRequestDTO.applyAllTo(copy, DATASET_PHASE, AnswerRequestDTO.answersOf(source));
        for (DatasetTableAssessment table : source.getTableAssessments()) {
            copyRatings(table, addTableAssessment(copy, table.getTable()));
        }
        requireCompleteRatings(copy);
        return save(copy, username, isAdmin);
    }

    /**
     * Updates an existing DatasetAssessment.
     *
     * <p>The request must include all required answers and ratings. Existing answers and
     * table scores are updated in place, and missing rows are created.
     * Accepted activities that use this assessment return to review if answers or
     * attribute scores change.</p>
     */
    public DatasetAssessmentResponseDTO updateDatasetAssessment(Long datasetId, Long assessmentId, DatasetAssessmentRequestDTO dto, String username, boolean isAdmin) {
        DatasetAssessment assessment = findAssessment(datasetId, assessmentId);
        AccessPolicy.permissionsFor(assessment, username, isAdmin).requireEdit();
        assessment.requireVersion(dto.getVersion());

        List<Object> previousInputs = reviewedInputs(assessment);

        // Older assessments have no recorded versions. From now on they keep the ones
        // they are edited with.
        assessment.setConfigurationVersion(assessment.effectiveConfigurationVersion());
        if (assessment.getAttributeScoringSystemVersion() == null) {
            setScoringVersion(assessment, attributeScoringSystemService.getDefaultActiveVersion());
        }
        if (dto.getAttributeScoringSystemId() != null
                && !assessment.getAttributeScoringSystem().getId().equals(dto.getAttributeScoringSystemId())) {
            throw new IllegalArgumentException("The attribute scoring system cannot be changed for an existing assessment.");
        }

        applyRequest(assessment, dto);
        DatasetAssessmentResponseDTO response = save(assessment, username, isAdmin);

        // This comes after the assessment is written, so that an acceptance made at the
        // same time is found.
        if (!previousInputs.equals(reviewedInputs(assessment))) {
            dependentActivityService.reopenUsing(List.of(assessment), username);
        }
        return response;
    }

    /**
     * Counts the activities that are deleted together with an assessment.
     */
    @Transactional(readOnly = true)
    public DeletionImpactDTO getDeletionImpact(Long datasetId, Long assessmentId, String username, boolean isAdmin) {
        DatasetAssessment assessment = findAssessment(datasetId, assessmentId);
        AccessPolicy.permissionsFor(assessment, username, isAdmin).requireDelete();
        return dependentActivityService.deletionImpact(List.of(assessment), username);
    }

    /**
     * Deletes a DatasetAssessment and the activities of the user that use it. The deletion
     * is refused if one of the activities is protected.
     */
    public void deleteDatasetAssessment(Long datasetId, Long assessmentId, Long version, String username, boolean isAdmin) {
        DatasetAssessment assessment = findAssessment(datasetId, assessmentId);
        AccessPolicy.permissionsFor(assessment, username, isAdmin).requireDelete();
        assessment.requireVersion(version);

        dependentActivityService.deleteUsing(List.of(assessment), username);
        assessmentRepository.delete(assessment);
    }

    private Dataset findDataset(Long datasetId) {
        return datasetRepository.findById(datasetId)
                .orElseThrow(() -> new EntityNotFoundException("Dataset not found: " + datasetId));
    }

    private DatasetAssessment findAssessment(Long datasetId, Long assessmentId) {
        return assessmentRepository.findById(assessmentId)
                .filter(assessment -> assessment.getDataset().getId().equals(datasetId))
                .orElseThrow(() -> new EntityNotFoundException(
                        "Assessment " + assessmentId + " not found in dataset " + datasetId));
    }

    private DatasetAssessmentResponseDTO save(DatasetAssessment assessment, String username, boolean isAdmin) {
        assessment.markModified(username);
        return toResponse(assessmentRepository.saveAndFlush(assessment), username, isAdmin);
    }

    private DatasetAssessmentResponseDTO toResponse(DatasetAssessment assessment, String username, boolean isAdmin) {
        return new DatasetAssessmentResponseDTO(assessment, AccessPolicy.permissionsFor(assessment, username, isAdmin));
    }

    private List<DatasetAssessmentResponseDTO> toResponses(List<DatasetAssessment> assessments, String username, boolean isAdmin) {
        return assessments.stream()
                .map(assessment -> toResponse(assessment, username, isAdmin))
                .toList();
    }

    /**
     * Collects the answers and attribute scores that an accepted review refers to.
     */
    private List<Object> reviewedInputs(DatasetAssessment assessment) {
        Map<Long, List<Object>> attributeScores = new HashMap<>();
        for (DatasetTableAssessment tableAssessment : assessment.getTableAssessments()) {
            for (DatasetTableAssessmentAttribute attribute : tableAssessment.getAttributes()) {
                attributeScores.put(attribute.getAttribute().getId(), Arrays.asList(
                        attribute.isDirectIdentifier(), attribute.getSensitivity(), attribute.getReplicability(),
                        attribute.getAvailability(), attribute.getDistinguishability()));
            }
        }
        return List.of(assessment.selectedOptionIds(), attributeScores);
    }

    /**
     * The thresholds of the scoring system are only starting values and are therefore
     * copied to the assessment.
     */
    private void setScoringVersion(DatasetAssessment assessment, AttributeScoringSystemVersion scoringVersion) {
        assessment.setAttributeScoringSystem(scoringVersion.getScoringSystem());
        assessment.setAttributeScoringSystemVersion(scoringVersion);
        assessment.setAttributeIdentifiabilityThreshold(scoringVersion.getDefaultIdentifiabilityThreshold());
        assessment.setAttributeSensitivityThreshold(scoringVersion.getDefaultSensitivityThreshold());
    }

    private void applyRequest(DatasetAssessment assessment, DatasetAssessmentRequestDTO dto) {
        assessment.setName(dto.getName());
        assessment.setDescription(dto.getDescription());
        AnswerRequestDTO.applyAllTo(assessment, DATASET_PHASE, dto.getAnswers());
        if (dto.getTableAssessments() != null) {
            dto.getTableAssessments().forEach(table -> applyTableScores(assessment, table));
        }
        requireCompleteRatings(assessment);
    }

    /**
     * No column may be left out unnoticed. The form requires all ratings as well, but it
     * does not know columns that were added to the dataset after it was opened.
     */
    private void requireCompleteRatings(DatasetAssessment assessment) {
        List<String> unratedColumns = assessment.findUnratedColumns().stream()
                .map(DatasetTableAttribute::getName)
                .toList();
        if (!unratedColumns.isEmpty()) {
            throw new RefusedActionException("ATTRIBUTE_RATINGS_MISSING",
                    "Rate all attributes before saving the assessment. Ratings are missing for: "
                            + String.join(", ", unratedColumns));
        }
    }

    private void applyTableScores(DatasetAssessment assessment, DatasetTableAssessmentRequestDTO dto) {
        DatasetTable table = assessment.getDataset().getTables().stream()
                .filter(candidate -> candidate.getId().equals(dto.getTableId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "The table does not belong to the assessed dataset: " + dto.getTableId()));
        DatasetTableAssessment tableAssessment = assessment.getTableAssessments().stream()
                .filter(candidate -> candidate.getTable().getId().equals(table.getId()))
                .findFirst()
                .orElseGet(() -> addTableAssessment(assessment, table));

        Map<Long, DatasetTableAttribute> columns = table.getAttributes().stream()
                .collect(Collectors.toMap(DatasetTableAttribute::getId, Function.identity()));
        Map<Long, DatasetTableAssessmentAttribute> existingScores = tableAssessment.getAttributes().stream()
                .collect(Collectors.toMap(attribute -> attribute.getAttribute().getId(), Function.identity()));

        if (dto.getAttributes() == null) {
            return;
        }
        for (DatasetTableAssessmentAttributeRequestDTO attributeDto : dto.getAttributes()) {
            DatasetTableAttribute column = columns.get(attributeDto.getAttributeId());
            if (column == null) {
                throw new IllegalArgumentException(
                        "The attribute does not belong to the assessed table: " + attributeDto.getAttributeId());
            }
            DatasetTableAssessmentAttribute attribute = existingScores.get(column.getId());
            if (attribute == null) {
                attribute = new DatasetTableAssessmentAttribute();
                attribute.setAssessment(tableAssessment);
                attribute.setAttribute(column);
                tableAssessment.getAttributes().add(attribute);
            }
            applyAttributeScores(attribute, attributeDto, assessment.getAttributeScoringSystemVersion());
        }
    }

    private DatasetTableAssessment addTableAssessment(DatasetAssessment assessment, DatasetTable table) {
        DatasetTableAssessment tableAssessment = new DatasetTableAssessment();
        tableAssessment.setDatasetAssessment(assessment);
        tableAssessment.setTable(table);
        assessment.getTableAssessments().add(tableAssessment);
        return tableAssessment;
    }

    /**
     * Copies all ratings of a table. This includes the ratings that a column had before it was
     * excluded, because they count again as soon as the column is included.
     */
    private void copyRatings(DatasetTableAssessment source, DatasetTableAssessment copy) {
        for (DatasetTableAssessmentAttribute rating : source.getAttributes()) {
            DatasetTableAssessmentAttribute ratingCopy = new DatasetTableAssessmentAttribute();
            ratingCopy.setAssessment(copy);
            ratingCopy.setAttribute(rating.getAttribute());
            ratingCopy.setDirectIdentifier(rating.isDirectIdentifier());
            ratingCopy.setSensitivity(rating.getSensitivity());
            ratingCopy.setReplicability(rating.getReplicability());
            ratingCopy.setAvailability(rating.getAvailability());
            ratingCopy.setDistinguishability(rating.getDistinguishability());
            copy.getAttributes().add(ratingCopy);
        }
    }

    private void applyAttributeScores(
            DatasetTableAssessmentAttribute attribute,
            DatasetTableAssessmentAttributeRequestDTO dto,
            AttributeScoringSystemVersion scoringVersion
    ) {
        boolean directIdentifier = Boolean.TRUE.equals(dto.getIsDirectIdentifier());
        attribute.setDirectIdentifier(directIdentifier);

        if (directIdentifier || attribute.getAttribute().isExcluded()) {
            attribute.setSensitivity(null);
            attribute.setReplicability(null);
            attribute.setAvailability(null);
            attribute.setDistinguishability(null);
            return;
        }

        String context = "Attribute " + dto.getAttributeId();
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
