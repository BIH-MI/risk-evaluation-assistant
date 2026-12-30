package org.bihealth.mi.risk_assessment_api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.IntNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.AcceptanceSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.AnswerSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.AssessmentSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.AttributeScoringSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.AttributeSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.ConfigurationSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.DatasetSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.RecipientSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.activity.ActivitySnapshotDTO.TableSnapshot;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.GenericRiskResponseDTO.QuestionResult;
import org.bihealth.mi.risk_assessment_api.model.activity.ActivityReviewEntry;
import org.bihealth.mi.risk_assessment_api.model.activity.ActivitySnapshot;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.assessment.AttributeRating;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystemVersion;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.recipient.RecipientAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.recipient.RecipientRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.bihealth.mi.risk_assessment_api.security.Permissions;
import org.bihealth.mi.risk_assessment_api.utils.AttributeClassification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Records the state of an activity when it is accepted and reads it again later.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class ActivitySnapshotService {

    // What everybody may see of the recorded categories, questions, and configurations. All
    // other fields explain how the answers were scored. The lists name the visible fields,
    // so that a field that is added later is not shown to everybody by accident.
    private static final Set<String> VISIBLE_CATEGORY_FIELDS = Set.of(
            "categoricalValue", "bandLabels", "isProtective", "isHighRiskTriggered",
            "positiveCount", "neutralCount", "negativeCount", "highRiskCount");
    private static final Set<String> VISIBLE_QUESTION_FIELDS = Set.of(
            "categoryCode", "questionText", "questionTextTranslations",
            "answerText", "answerTextTranslations", "impact");
    private static final Set<String> VISIBLE_CONFIGURATION_FIELDS = Set.of("name", "version");

    private final DatasetAssessmentRepository datasetAssessmentRepository;
    private final RecipientAssessmentRepository recipientAssessmentRepository;
    private final RecipientRepository recipientRepository;
    private final UserAccountService userAccountService;
    private final ObjectMapper objectMapper;

    /**
     * Copies the activity, its assessments, and its result.
     *
     * <p>Questions with their scores and the configuration parameters are copied as well.
     * An export of the accepted state therefore needs no later calculation and does not
     * depend on the current records.</p>
     *
     * @param acceptance review entry of the decision, which must have been saved already
     * @param result     result of the activity that was checked for the acceptance. It must
     *                   contain all answers, which are moved to the copies of the assessments.
     */
    public ActivitySnapshot capture(ActivityReviewEntry acceptance, GenericRiskResponseDTO result) {
        DataSharingActivity activity = acceptance.getActivity();
        AssessmentSnapshot datasetAssessment =
                toSnapshot(activity.getDatasetAssessment(), activity, result.getDatasetQuestions());
        AssessmentSnapshot recipientAssessment =
                toSnapshot(activity.getRecipientAssessment(), result.getRecipientQuestions());
        removeAnswers(result);

        ActivitySnapshotDTO content = new ActivitySnapshotDTO(
                ActivitySnapshotDTO.SCHEMA_VERSION,
                new AcceptanceSnapshot(acceptance.getId(), acceptance.getCreationInstant(),
                        userAccountService.getAccountId(acceptance.getUsername())),
                activity.getName(),
                activity.getDescription(),
                activity.getReleaseModel(),
                datasetAssessment,
                recipientAssessment,
                toSnapshot(activity.getRecipientWithoutAssessment()),
                result
        );
        try {
            return new ActivitySnapshot(objectMapper.writeValueAsString(content));
        } catch (JsonProcessingException e) {
            throw new UncheckedIOException("The accepted state could not be recorded.", e);
        }
    }

    /**
     * Users who may not view an assessment can still read the result. It must therefore not
     * repeat any answers.
     */
    private void removeAnswers(GenericRiskResponseDTO result) {
        result.setDatasetQuestions(null);
        result.setRecipientQuestions(null);
        result.getCategoryBreakdown().values().forEach(category -> category.setTriggeringAnswers(List.of()));
    }

    /**
     * Returns a snapshot without the records that the user cannot view. Only administrators
     * get the details of the scoring. Nobody gets the original names from the imported file or
     * the account of the reviewer, whose name is part of the review history.
     *
     * <p>A missing assessment is hidden from the user, while null means that the
     * activity had none.</p>
     */
    @Transactional(readOnly = true)
    public JsonNode read(ActivitySnapshot snapshot, String username, boolean isAdmin) {
        try {
            ObjectNode content = (ObjectNode) objectMapper.readTree(snapshot.getContent());
            // Snapshots of version 1 do not state it.
            content.putIfAbsent("schemaVersion", IntNode.valueOf(1));
            if (content.path("acceptance") instanceof ObjectNode acceptance) {
                acceptance.remove("accountId");
            }
            removeOriginalNames(content);
            if (isAdmin) {
                return content;
            }
            removeScoringDetails(content);

            Function<BaseAssessment, Permissions> assessmentPermissions =
                    assessment -> AccessPolicy.permissionsFor(assessment, username, false);
            removeUnlessVisible(content, "datasetAssessment", datasetAssessmentRepository, assessmentPermissions);
            removeUnlessVisible(content, "recipientAssessment", recipientAssessmentRepository, assessmentPermissions);

            boolean isRecipientHidden = removeUnlessVisible(content, "recipientWithoutAssessment", recipientRepository,
                    recipient -> AccessPolicy.permissionsFor(recipient, username, false));
            if (isRecipientHidden) {
                // Otherwise the activity would seem to have had no recipient.
                content.remove("recipientAssessment");
            }
            return content;
        } catch (JsonProcessingException e) {
            throw new UncheckedIOException("The accepted state cannot be read.", e);
        }
    }

    /**
     * Removes the names from the imported file, because no page of REA shows them. The stored
     * state keeps them.
     */
    private void removeOriginalNames(ObjectNode content) {
        JsonNode datasetAssessment = content.path("datasetAssessment");
        datasetAssessment.path("attributes")
                .forEach(attribute -> ((ObjectNode) attribute).remove("originalColumnName"));
        // The name of the file is no longer recorded, but some snapshots contain it.
        datasetAssessment.path("dataset").path("tables")
                .forEach(table -> ((ObjectNode) table).remove("originalTableName"));
    }

    /**
     * Removes the same values as GenericRiskResponseDTO.removeScoringDetails, and the
     * parameters of the configurations. The stored state stays complete.
     *
     * <p>This works on the JSON content, because earlier versions of REA recorded states
     * with fewer fields.</p>
     */
    private void removeScoringDetails(ObjectNode content) {
        ObjectNode result = (ObjectNode) content.get("result");
        result.remove(List.of("appliedMatrixRule", "uncappedRatio", "ratioState"));
        result.path("categoryBreakdown").forEach(category -> keepFields(category, VISIBLE_CATEGORY_FIELDS));
        result.path("descriptiveCategories").forEach(category -> keepFields(category, VISIBLE_CATEGORY_FIELDS));

        for (String assessmentField : List.of("datasetAssessment", "recipientAssessment")) {
            JsonNode assessment = content.path(assessmentField);
            assessment.path("questions").forEach(question -> keepFields(question, VISIBLE_QUESTION_FIELDS));
            keepFields(assessment.path("configuration"), VISIBLE_CONFIGURATION_FIELDS);
        }
    }

    private void keepFields(JsonNode node, Set<String> fields) {
        // The node is missing if it was not recorded.
        if (node instanceof ObjectNode object) {
            object.retain(fields);
        }
    }

    /**
     * The access rights of today apply. If the record no longer exists, only
     * administrators can view the copy.
     *
     * @return true if the field was removed
     */
    private <T> boolean removeUnlessVisible(
            ObjectNode content,
            String field,
            JpaRepository<T, Long> records,
            Function<? super T, Permissions> permissionsOf
    ) {
        if (!content.path(field).isObject()) {
            return false;
        }
        boolean visible = records.findById(content.path(field).path("id").asLong())
                .map(permissionsOf)
                .map(Permissions::canView)
                .orElse(false);
        if (!visible) {
            content.remove(field);
        }
        return !visible;
    }

    private RecipientSnapshot toSnapshot(Recipient recipient) {
        return recipient == null ? null : new RecipientSnapshot(recipient.getId(), recipient.getName());
    }

    private AssessmentSnapshot toSnapshot(
            DatasetAssessment assessment,
            DataSharingActivity activity,
            List<QuestionResult> questions
    ) {
        String scoringSystemName = assessment.getAttributeScoringSystemVersion() == null
                ? null
                : assessment.getAttributeScoringSystemVersion().getName();
        return toSnapshot(assessment, assessment.getDataset().getName(), questions,
                scoringSystemName, copyAttributes(activity), copyAttributeScoring(assessment),
                copyDataset(assessment.getDataset()));
    }

    private AssessmentSnapshot toSnapshot(RecipientAssessment assessment, List<QuestionResult> questions) {
        return assessment == null
                ? null
                : toSnapshot(assessment, assessment.getRecipient().getName(), questions, null, null, null, null);
    }

    private AssessmentSnapshot toSnapshot(
            BaseAssessment assessment,
            String assessedRecordName,
            List<QuestionResult> questions,
            String scoringSystemName,
            List<AttributeSnapshot> attributes,
            AttributeScoringSnapshot attributeScoring,
            DatasetSnapshot dataset
    ) {
        ConfigurationVersion configuration = assessment.effectiveConfigurationVersion();
        Map<Long, String> answers = assessment.getAnswers().stream()
                .collect(Collectors.toMap(answer -> answer.getQuestion().getId(),
                        answer -> answer.getSelectedOption().getText()));

        return new AssessmentSnapshot(
                assessment.getId(),
                assessment.getVersion(),
                assessment.getName(),
                assessedRecordName,
                configuration.getName(),
                configuration.getVersionNumber(),
                // Keeps the order of the questionnaire.
                configuration.getQuestions().stream()
                        .filter(question -> answers.containsKey(question.getId()))
                        .map(question -> new AnswerSnapshot(question.getText(), answers.get(question.getId())))
                        .toList(),
                scoringSystemName,
                attributes,
                assessment.getCreationTime(),
                copyConfiguration(assessment),
                questions,
                attributeScoring,
                dataset
        );
    }

    /**
     * Copies the version that the assessment was made with, which can be older than the
     * current version of the configuration.
     */
    private ConfigurationSnapshot copyConfiguration(BaseAssessment assessment) {
        ConfigurationResponseDTO configuration = new ConfigurationResponseDTO(
                assessment.getConfiguration(), assessment.effectiveConfigurationVersion(), 0);
        return new ConfigurationSnapshot(
                configuration.getName(),
                configuration.getVersion(),
                configuration.getProvenance(),
                configuration.getCategories(),
                configuration.getRiskMatrix(),
                configuration.getThresholds(),
                configuration.getMinimumEquivalenceClassSize(),
                configuration.getId()
        );
    }

    private AttributeScoringSnapshot copyAttributeScoring(DatasetAssessment assessment) {
        AttributeScoringSystemVersion scoringSystem = assessment.getAttributeScoringSystemVersion();
        return scoringSystem == null
                ? null
                : new AttributeScoringSnapshot(
                        scoringSystem.getVersionNumber(),
                        assessment.getAttributeIdentifiabilityThreshold(),
                        assessment.getAttributeSensitivityThreshold(),
                        scoringSystem.getScoringSystem().getId()
                );
    }

    private DatasetSnapshot copyDataset(Dataset dataset) {
        List<TableSnapshot> tables = dataset.getTables().stream()
                .sorted(Comparator.comparing(DatasetTable::getId))
                .map(table -> new TableSnapshot(table.getId(), table.getName()))
                .toList();
        return new DatasetSnapshot(dataset.getId(), dataset.getVersion(), tables);
    }

    /**
     * Lists all current columns of the dataset, including excluded ones, with their ratings
     * and classification. Ratings made for this activity replace those of the dataset
     * assessment.
     */
    private List<AttributeSnapshot> copyAttributes(DataSharingActivity activity) {
        DatasetAssessment assessment = activity.getDatasetAssessment();

        Map<Long, DataSharingActivityTableAssessmentAttribute> overrides = activity.getTableAssessments().stream()
                .flatMap(table -> table.getAttributes().stream())
                .filter(override -> !override.isRatingMissing())
                .collect(Collectors.toMap(override -> override.getTableAssessmentAttribute().getId(), Function.identity()));

        Map<Long, DatasetTableAssessmentAttribute> ratingsByColumn =
                assessment.getTableAssessments().stream()
                        .flatMap(table -> table.getAttributes().stream())
                        .collect(Collectors.toMap(rating -> rating.getAttribute().getId(), Function.identity()));

        List<AttributeSnapshot> snapshots = new ArrayList<>();
        for (DatasetTable table : assessment.getDataset().getTables()) {
            table.getAttributes().stream()
                    .sorted(Comparator.comparing(DatasetTableAttribute::getId))
                    .map(column -> {
                        // A column that was added to the dataset after the assessment has no
                        // rating. It is excluded, because all others have to be rated before
                        // an activity can be accepted.
                        DatasetTableAssessmentAttribute rating =
                                ratingsByColumn.getOrDefault(column.getId(), new DatasetTableAssessmentAttribute());
                        return toSnapshot(column, rating, overrides.get(rating.getId()), assessment);
                    })
                    .forEach(snapshots::add);
        }
        return snapshots;
    }

    /**
     * @param override rating that this activity uses instead; null if it has none
     */
    private AttributeSnapshot toSnapshot(
            DatasetTableAttribute column,
            DatasetTableAssessmentAttribute assessmentRating,
            DataSharingActivityTableAssessmentAttribute override,
            DatasetAssessment assessment
    ) {
        AttributeRating rating = override == null ? assessmentRating : override;
        AttributeClassification classification = AttributeClassification.of(rating, column.isExcluded(),
                assessment.getAttributeIdentifiabilityThreshold(), assessment.getAttributeSensitivityThreshold());

        return new AttributeSnapshot(
                column.getTable().getName(),
                column.getName(),
                rating.isDirectIdentifier(),
                column.isExcluded(),
                rating.getSensitivity(),
                rating.getReplicability(),
                rating.getAvailability(),
                rating.getDistinguishability(),
                column.getId(),
                column.getTable().getId(),
                column.getOriginalColumnName(),
                column.getDataType(),
                column.getMeasurementScale(),
                override != null && !column.isExcluded() && override.changesRating(),
                classification.quasiIdentifier(),
                classification.sensitiveAttribute()
        );
    }
}
