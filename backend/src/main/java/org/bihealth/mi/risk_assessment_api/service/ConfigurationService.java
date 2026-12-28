package org.bihealth.mi.risk_assessment_api.service;

import jakarta.persistence.EntityNotFoundException;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.QuestionOptionRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.QuestionRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.ReidThresholdRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.RiskBandRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.RiskCategoryRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.RiskConfigurationUpdateRequest;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.RiskMatrixRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.configuration.ConfigurationResponseDTO;
import org.bihealth.mi.risk_assessment_api.enums.ConfigurationOrigin;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.exception.StaleVersionException;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.configuration.ReidentificationThreshold;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskMatrix;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;
import org.bihealth.mi.risk_assessment_api.repository.activity.DataSharingActivityRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.recipient.RecipientAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.configuration.ConfigurationVersionRepository;
import org.bihealth.mi.risk_assessment_api.repository.configuration.RiskConfigurationRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.bihealth.mi.risk_assessment_api.utils.ConfigurationCompletenessValidator;
import org.bihealth.mi.risk_assessment_api.utils.RiskModelRules;
import org.bihealth.mi.risk_assessment_api.utils.RiskModelValidator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.normalizeKey;

/**
 * Service that owns the lifecycle of risk framework configurations.
 *
 * <p>The root configuration is mutable metadata. The actual framework content
 * is stored in {@link ConfigurationVersion} rows. Published versions are immutable,
 * so later edits do not change questions, options, matrices, bands, or thresholds
 * used by saved assessments.</p>
 *
 * <p>Changes are prepared in a draft next to the published version. Only administrators
 * see it. It affects neither assessments nor their reviews until it is published and
 * thereby becomes the current version.</p>
 */
@Service
@Transactional
public class ConfigurationService {

    private final RiskConfigurationRepository configRepository;
    private final ConfigurationVersionRepository versionRepository;
    private final DatasetAssessmentRepository datasetAssessmentRepository;
    private final RecipientAssessmentRepository recipientAssessmentRepository;
    private final DataSharingActivityRepository activityRepository;
    private final ConfigurationCompletenessValidator completenessValidator;

    public ConfigurationService(
            RiskConfigurationRepository configRepository,
            ConfigurationVersionRepository versionRepository,
            DatasetAssessmentRepository datasetAssessmentRepository,
            RecipientAssessmentRepository recipientAssessmentRepository,
            DataSharingActivityRepository activityRepository,
            ConfigurationCompletenessValidator completenessValidator
    ) {
        this.configRepository = configRepository;
        this.versionRepository = versionRepository;
        this.datasetAssessmentRepository = datasetAssessmentRepository;
        this.recipientAssessmentRepository = recipientAssessmentRepository;
        this.activityRepository = activityRepository;
        this.completenessValidator = completenessValidator;
    }

    public void validateUniqueName(String newName, Long excludeId) {
        if (newName == null || newName.trim().isEmpty()) return;

        String normalizedNewName = normalizeName(newName);
        boolean nameExists = configRepository.findAll().stream()
                .filter(existing -> excludeId == null || !existing.getId().equals(excludeId))
                .map(Configuration::getName)
                .filter(Objects::nonNull)
                .map(this::normalizeName)
                .anyMatch(normalizedNewName::equals);

        if (nameExists) {
            throw new IllegalArgumentException("A configuration with this name already exists.");
        }
    }

    /**
     * Returns all configurations with their published content. Administrators also get
     * those that were never published, with the content of the draft.
     */
    @Transactional(readOnly = true)
    public List<ConfigurationResponseDTO> getAllConfigurations(String username, boolean isAdmin) {
        return configRepository.findAll().stream()
                .sorted(Comparator.comparing(Configuration::isDefault, Comparator.reverseOrder())
                        .thenComparing(config -> config.getLastModifiedDate() == null
                                ? config.getCreationDate()
                                : config.getLastModifiedDate(), Comparator.nullsLast(Comparator.reverseOrder())))
                .flatMap(config -> findVisibleVersion(config.getId(), isAdmin).stream()
                        .map(version -> toResponse(config, version, isAdmin)))
                .collect(Collectors.toList());
    }

    /** For regular users, a configuration that was never published does not exist. */
    @Transactional(readOnly = true)
    public ConfigurationResponseDTO getConfigurationById(Long id, String username, boolean isAdmin) {
        ConfigurationVersion version = findVisibleVersion(id, isAdmin).orElseThrow(() -> notFound(id));
        return toResponse(version.getConfiguration(), version, isAdmin);
    }

    /**
     * Returns the content that the editor starts with: the draft or, if there is none,
     * the published version. In the second case the first save creates the draft.
     */
    @Transactional(readOnly = true)
    public ConfigurationResponseDTO getDraft(Long id, boolean isAdmin) {
        AccessPolicy.requireAdmin(isAdmin);
        ConfigurationVersion version = getLatestVersion(id);
        return toResponse(version.getConfiguration(), version, true);
    }

    /**
     * Returns the version of a configuration that a new assessment uses. Drafts cannot be
     * selected, not even by administrators.
     *
     * @param versionId version the assessment form was filled in with; null selects the
     *                  current one. It can be an earlier version if a newer one was
     *                  published while the form was open.
     */
    @Transactional(readOnly = true)
    public ConfigurationVersion getSelectedActiveVersion(Long configurationId, Long versionId) {
        ConfigurationVersion version = versionId == null
                ? findPublishedVersion(configurationId)
                        .orElseThrow(() -> new EntityNotFoundException("Configuration not found: " + configurationId))
                : versionRepository.findByIdAndConfigurationIdAndDraftFalse(versionId, configurationId)
                        .orElseThrow(() -> new EntityNotFoundException("Configuration version not found: " + versionId));

        if (!version.getConfiguration().isActive()) {
            throw new IllegalArgumentException("Archived configurations cannot be used for new assessments.");
        }
        return version;
    }

    /** Creates a draft from the content that an administrator entered. */
    public ConfigurationResponseDTO createConfiguration(
            RiskConfigurationUpdateRequest request,
            String username,
            boolean isAdmin
    ) {
        AccessPolicy.requireAdmin(isAdmin);

        ConfigurationVersion draft = copyVersion(toUnsavedVersion(request), username, 1);
        RiskModelValidator.validate(draft);
        return saveNewDraft(draft);
    }

    /**
     * Creates a configuration from a bundled JSON file. It is published at once, so that
     * users can work with it immediately after the installation.
     */
    public ConfigurationResponseDTO createConfiguration(Configuration bundled, String username) {
        ConfigurationVersion version = copyVersion(toUnsavedVersion(bundled), username, 1);
        RiskModelValidator.validate(version);
        completenessValidator.requireComplete(version);
        return saveNewConfiguration(bundled, version);
    }

    /**
     * Copies a configuration into a new draft.
     *
     * <p>The content is not validated here. An old version may contain values that are no
     * longer accepted; they are checked when the copy is edited or published.</p>
     */
    public ConfigurationResponseDTO forkConfiguration(Long sourceId, String newName, String username, boolean isAdmin) {
        AccessPolicy.requireAdmin(isAdmin);

        ConfigurationVersion source = findVisibleVersion(sourceId, true)
                .orElseThrow(() -> new EntityNotFoundException("Source configuration not found: " + sourceId));

        ConfigurationVersion draft = copyVersion(source, username, 1);
        draft.setName(requiredName(newName));
        return saveNewDraft(draft);
    }

    private ConfigurationResponseDTO saveNewDraft(ConfigurationVersion draft) {
        draft.setDraft(true);

        Configuration config = new Configuration();
        config.setActive(true);
        return saveNewConfiguration(config, draft);
    }

    private ConfigurationResponseDTO saveNewConfiguration(Configuration config, ConfigurationVersion firstVersion) {
        validateUniqueName(firstVersion.getName(), null);

        config.setCreatorUsername(firstVersion.getCreatorUsername());
        applyRootMetadataFromVersion(config, firstVersion);
        config.addVersion(firstVersion);
        if (config.isDefault()) {
            clearOtherDefaults(null);
        }

        configRepository.save(config);
        return toResponse(config, firstVersion, true);
    }

    /**
     * Saves the edited content as the draft of a configuration.
     *
     * <p>A published version stays as it is and remains available until the draft is
     * published. Saving a draft therefore neither changes recommendations nor requires a
     * new review.</p>
     */
    public ConfigurationResponseDTO saveDraft(
            Long id,
            RiskConfigurationUpdateRequest request,
            String username,
            boolean isAdmin
    ) {
        AccessPolicy.requireAdmin(isAdmin);

        Configuration config = findForChange(id);
        ConfigurationVersion previous = requireLoadedVersion(config, request.getVersionId());
        ConfigurationVersion draft = createRevision(previous, request, username);
        draft.setDraft(true);

        // Users know a published configuration by its published name, which therefore
        // does not change before the next publication.
        if (findPublishedVersion(id).isEmpty()) {
            applyRootMetadataFromVersion(config, draft);
        }
        return toResponse(config, replaceDraft(config, previous, draft), true);
    }

    /**
     * Publishes the edited content of a draft, which becomes the current version for new
     * assessments.
     *
     * <p>Earlier published versions are kept, and existing assessments continue to use
     * them. Whether the configuration is the default does not change.</p>
     */
    public ConfigurationResponseDTO publishDraft(
            Long id,
            RiskConfigurationUpdateRequest request,
            String username,
            boolean isAdmin
    ) {
        AccessPolicy.requireAdmin(isAdmin);

        Configuration config = findForChange(id);
        ConfigurationVersion draft = requireLoadedVersion(config, request.getVersionId());
        if (!draft.isDraft()) {
            throw new IllegalStateException("There is no draft to publish.");
        }

        ConfigurationVersion nextVersion = createRevision(draft, request, username);
        completenessValidator.requireComplete(nextVersion);

        // Reviewers accepted recommendations of the version that was published until now,
        // so the draft is compared with this version and not with its own earlier state.
        findPublishedVersion(id)
                .filter(previousVersion -> changesAssessmentResults(previousVersion, nextVersion))
                .ifPresent(previousVersion -> reopenAcceptedActivities(id, username));

        applyRootMetadataFromVersion(config, nextVersion);
        return toResponse(config, replaceDraft(config, draft, nextVersion), true);
    }

    /**
     * Loads a configuration for a change. The row lock makes simultaneous changes wait for
     * each other. The version check of the second one then finds the result of the first,
     * so two administrators can never publish different versions at the same time.
     */
    private Configuration findForChange(Long id) {
        return configRepository.findWithLockById(id).orElseThrow(() -> notFound(id));
    }

    /**
     * Returns the latest version if the client has edited exactly this one.
     *
     * @throws StaleVersionException if someone else saved or published a newer version
     */
    private ConfigurationVersion requireLoadedVersion(Configuration config, Long loadedVersionId) {
        if (!config.isActive()) {
            throw new IllegalStateException("Archived configurations can no longer be changed.");
        }

        ConfigurationVersion latest = getLatestVersion(config.getId());
        if (!Objects.equals(loadedVersionId, latest.getId())) {
            throw new StaleVersionException();
        }
        return latest;
    }

    /**
     * Creates the version that replaces the previous draft or follows the published
     * version. A draft keeps its number, so the published versions are numbered without
     * gaps.
     */
    private ConfigurationVersion createRevision(
            ConfigurationVersion previous,
            RiskConfigurationUpdateRequest request,
            String username
    ) {
        validateUniqueName(request.getName(), previous.getConfiguration().getId());

        int versionNumber = previous.isDraft() ? previous.getVersionNumber() : previous.getVersionNumber() + 1;
        ConfigurationVersion revision = copyVersion(toUnsavedVersion(request), username, versionNumber);
        RiskModelValidator.validate(revision);
        if (changesAssessmentResults(previous, revision)) {
            withdrawPublishedOrigin(previous, revision);
        }
        return revision;
    }

    /**
     * Stores a revision and removes the draft that it was created from. A configuration
     * therefore never has more than one draft. Published versions are not removed.
     */
    private ConfigurationVersion replaceDraft(
            Configuration config,
            ConfigurationVersion previous,
            ConfigurationVersion revision
    ) {
        if (previous.isDraft()) {
            // No assessment refers to a draft, so its rows can be deleted. This must happen
            // before the revision is inserted, because both have the same version number.
            // While the draft is still in the list of versions, JPA would keep it.
            config.getVersions().remove(previous);
            versionRepository.delete(previous);
            versionRepository.flush();
        }
        config.addVersion(revision);
        return versionRepository.save(revision);
    }

    /**
     * Copies the published version as a basis for a draft. The copy is not stored, so it can
     * be changed first.
     */
    public ConfigurationVersion copyPublishedVersion(Configuration config, String username) {
        ConfigurationVersion published = getPublishedVersion(config.getId());
        return copyVersion(published, username, published.getVersionNumber() + 1);
    }

    /** Stores a changed copy of the published version as the draft of a configuration without one. */
    public void addDraft(Configuration config, ConfigurationVersion draft) {
        draft.setDraft(true);
        config.addVersion(draft);
        versionRepository.save(draft);
    }

    /**
     * Publishes a version with the risk model and provenance of a bundled configuration.
     *
     * <p>Questions are kept; only missing help texts are added. The minimum
     * equivalence class size is kept, too, and earlier versions remain unchanged.</p>
     *
     * <p>Databases with the superseded model are older than reviews and drafts.
     * Accepted activities therefore need not be reopened, and the next version number
     * is not used by a draft.</p>
     */
    public ConfigurationVersion updateRiskModel(
            Configuration config,
            Configuration bundled,
            String description,
            String username
    ) {
        ConfigurationVersion current = getPublishedVersion(config.getId());

        ConfigurationVersion content = toUnsavedVersion(bundled);
        content.setName(current.getName());
        content.setDescription(description);
        content.setDefaultLanguage(current.getDefaultLanguage());
        content.setQuestions(withBundledExplanations(current.getQuestions(), bundled.getQuestions()));
        content.setMinimumEquivalenceClassSize(current.getMinimumEquivalenceClassSize());

        ConfigurationVersion updated = copyVersion(content, username, config.getCurrentVersion() + 1);
        applyRootMetadataFromVersion(config, updated);
        config.addVersion(updated);

        // Saving persists a copy of the new version, so the saved one is returned.
        configRepository.saveAndFlush(config);
        return getPublishedVersion(config.getId());
    }

    /**
     * Converts an edit request into an unsaved version, e.g. to preview its
     * outcomes. The content may be incomplete, so nothing is validated here.
     */
    public ConfigurationVersion toUnsavedVersion(RiskConfigurationUpdateRequest request) {
        ConfigurationVersion version = new ConfigurationVersion();
        version.setName(request.getName());
        version.setDescription(request.getDescription());
        version.setDefaultLanguage(request.getDefaultLanguage());
        version.setMinimumEquivalenceClassSize(request.getMinimumEquivalenceClassSize());
        version.setProvenance(request.getProvenance());
        version.setRiskCategories(categoriesFromDtos(request.getCategories()));
        version.setQuestions(questionsFromDtos(request.getQuestions()));
        version.setRiskMatrices(matricesFromDtos(request.getRiskMatrix()));
        version.setReidThresholds(thresholdsFromDtos(request.getThresholds()));
        return version;
    }

    public ConfigurationResponseDTO archiveConfiguration(Long id, boolean isAdmin) {
        AccessPolicy.requireAdmin(isAdmin);

        Configuration config = findForChange(id);
        config.setActive(false);
        config.setDefault(false);

        configRepository.save(config);
        return toAdminResponse(config);
    }

    public ConfigurationResponseDTO setDefaultConfiguration(Long id, boolean isAdmin) {
        AccessPolicy.requireAdmin(isAdmin);

        Configuration config = findForChange(id);
        if (!config.isActive()) {
            throw new IllegalArgumentException("Archived configurations cannot be set as default.");
        }
        if (findPublishedVersion(id).isEmpty()) {
            throw new IllegalArgumentException("Only published configurations can be set as default.");
        }

        clearOtherDefaults(config.getId());
        config.setDefault(true);

        configRepository.save(config);
        return toAdminResponse(config);
    }

    public void deleteConfiguration(Long id, boolean isAdmin) {
        AccessPolicy.requireAdmin(isAdmin);

        Configuration config = findForChange(id);
        long usageCount = getAssessmentCount(id);
        if (usageCount > 0) {
            throw new IllegalStateException("Cannot delete a configuration that has already been used by assessments.");
        }

        configRepository.delete(config);
    }

    private ConfigurationResponseDTO toAdminResponse(Configuration config) {
        ConfigurationVersion version = findVisibleVersion(config.getId(), true)
                .orElseThrow(() -> notFound(config.getId()));
        return toResponse(config, version, true);
    }

    private ConfigurationResponseDTO toResponse(Configuration config, ConfigurationVersion version, boolean isAdmin) {
        ConfigurationResponseDTO response =
                new ConfigurationResponseDTO(config, version, getAssessmentCount(config.getId()));
        if (isAdmin) {
            findDraft(config.getId()).ifPresent(response::addDraftDetails);
        }
        return response;
    }

    public ConfigurationResponseDTO toSnapshotResponse(ConfigurationVersion version) {
        return new ConfigurationResponseDTO(
                version.getConfiguration(),
                version,
                getAssessmentCount(version.getConfiguration().getId())
        );
    }

    // The versions are queried one by one, because reading the version list of a
    // configuration would load its entire history.

    /** Returns the current version, which new assessments use. */
    private Optional<ConfigurationVersion> findPublishedVersion(Long configurationId) {
        return versionRepository.findTopByConfigurationIdAndDraftFalseOrderByVersionNumberDesc(configurationId);
    }

    private ConfigurationVersion getPublishedVersion(Long configurationId) {
        return findPublishedVersion(configurationId)
                .orElseThrow(() -> new IllegalStateException("Configuration has no versions: " + configurationId));
    }

    private Optional<ConfigurationVersion> findDraft(Long configurationId) {
        return versionRepository.findByConfigurationIdAndDraftTrue(configurationId);
    }

    /** Returns the draft or, if there is none, the published version. */
    private ConfigurationVersion getLatestVersion(Long configurationId) {
        return versionRepository.findTopByConfigurationIdOrderByVersionNumberDesc(configurationId)
                .orElseThrow(() -> notFound(configurationId));
    }

    /**
     * Returns the content under which a user sees a configuration. A draft is only shown
     * to administrators and only as long as nothing was published.
     */
    private Optional<ConfigurationVersion> findVisibleVersion(Long configurationId, boolean isAdmin) {
        Optional<ConfigurationVersion> published = findPublishedVersion(configurationId);
        return isAdmin ? published.or(() -> findDraft(configurationId)) : published;
    }

    private EntityNotFoundException notFound(Long configurationId) {
        return new EntityNotFoundException("Configuration ID " + configurationId + " not found.");
    }

    private long getAssessmentCount(Long configurationId) {
        return datasetAssessmentRepository.countByConfigurationId(configurationId)
                + recipientAssessmentRepository.countByConfigurationId(configurationId);
    }

    /**
     * Collects the content of a configuration that has no versions yet, such as a
     * bundled JSON file.
     */
    private ConfigurationVersion toUnsavedVersion(Configuration config) {
        ConfigurationVersion version = new ConfigurationVersion();
        version.setName(config.getName());
        version.setDescription(config.getDescription());
        version.setDefaultLanguage(config.getDefaultLanguage());
        version.setMinimumEquivalenceClassSize(config.getMinimumEquivalenceClassSize());
        version.setProvenance(config.getProvenance());
        version.setRiskCategories(config.getRiskCategories());
        version.setQuestions(config.getQuestions());
        version.setRiskMatrices(config.getRiskMatrices());
        version.setReidThresholds(config.getReidThresholds());
        return version;
    }

    /**
     * Copies questions and adds bundled help texts to those that have none. All
     * other question content stays as it is.
     */
    private List<Question> withBundledExplanations(List<Question> questions, List<Question> bundledQuestions) {
        Map<String, Question> bundledByText = bundledQuestions.stream()
                .filter(question -> question.getExplanation() != null)
                .collect(Collectors.toMap(Question::getText, question -> question, (first, duplicate) -> first));

        List<Question> copies = new ArrayList<>();
        for (Question question : questions) {
            Question copy = copyQuestion(question);
            Question bundled = bundledByText.get(question.getText());
            if (copy.getExplanation() == null && bundled != null) {
                copy.setExplanation(bundled.getExplanation());
                copy.setExplanationTranslations(new HashMap<>(bundled.getExplanationTranslations()));
            }
            copies.add(copy);
        }
        return copies;
    }

    private List<RiskCategory> categoriesFromDtos(List<RiskCategoryRequestDTO> dtos) {
        if (dtos == null) return List.of();
        List<RiskCategory> categories = new ArrayList<>();
        for (RiskCategoryRequestDTO dto : dtos) {
            RiskCategory category = new RiskCategory();
            category.setCode(dto.getCode());
            category.setName(dto.getName());
            category.setAssessmentPhase(dto.getAssessmentPhase());
            category.setRiskEffect(dto.getRiskEffect());
            if (dto.getRiskBands() != null) {
                for (RiskBandRequestDTO bandDto : dto.getRiskBands()) {
                    RiskBand band = new RiskBand();
                    band.setLabel(bandDto.getLabel());
                    band.setDescription(bandDto.getDescription());
                    band.setRangeMinimum(bandDto.getRangeMinimum());
                    band.setRangeMaximum(bandDto.getRangeMaximum());
                    band.setColor(bandDto.getColor());
                    category.addRiskBand(band);
                }
            }
            categories.add(category);
        }
        return categories;
    }

    private List<Question> questionsFromDtos(List<QuestionRequestDTO> dtos) {
        if (dtos == null) return List.of();
        List<Question> questions = new ArrayList<>();
        for (QuestionRequestDTO dto : dtos) {
            Question question = new Question();
            question.setCategoryCode(dto.getCategoryCode());
            question.setText(dto.getText());
            question.setTextTranslations(dto.getTextTranslations() == null
                    ? new HashMap<>()
                    : new HashMap<>(dto.getTextTranslations()));
            question.setExplanation(dto.getExplanation());
            question.setExplanationTranslations(dto.getExplanationTranslations() == null
                    ? new HashMap<>() : new HashMap<>(dto.getExplanationTranslations()));
            question.setRequired(dto.isRequired());
            question.setDependsOnOptionCode(dto.getDependsOnOptionCode());
            question.setWeight(dto.getWeight());
            if (dto.getOptions() != null) {
                for (QuestionOptionRequestDTO optionDto : dto.getOptions()) {
                    QuestionOption option = new QuestionOption();
                    option.setText(optionDto.getText());
                    option.setTextTranslations(optionDto.getTextTranslations() == null
                            ? new HashMap<>()
                            : new HashMap<>(optionDto.getTextTranslations()));
                    option.setScore(optionDto.getRiskLevel());
                    option.setHighRiskTrigger(optionDto.isHighRiskTrigger());
                    option.setImpact(optionDto.getImpact());
                    question.addOption(option);
                }
            }
            questions.add(question);
        }
        return questions;
    }

    private List<RiskMatrix> matricesFromDtos(List<RiskMatrixRequestDTO> dtos) {
        if (dtos == null) return List.of();
        List<RiskMatrix> matrices = new ArrayList<>();
        for (RiskMatrixRequestDTO dto : dtos) {
            RiskMatrix matrix = new RiskMatrix();
            matrix.setConditions(dto.getConditions() == null
                    ? Map.of()
                    : new HashMap<>(dto.getConditions()));
            matrix.setContextRisk(dto.getContextRisk());
            matrices.add(matrix);
        }
        return matrices;
    }

    private List<ReidentificationThreshold> thresholdsFromDtos(List<ReidThresholdRequestDTO> dtos) {
        if (dtos == null) return List.of();
        List<ReidentificationThreshold> thresholds = new ArrayList<>();
        for (ReidThresholdRequestDTO dto : dtos) {
            ReidentificationThreshold threshold = new ReidentificationThreshold();
            threshold.setRiskClassification(dto.getRiskClassification());
            threshold.setThresholdValue(dto.getThresholdValue() == null ? 0.0 : dto.getThresholdValue());
            thresholds.add(threshold);
        }
        return thresholds;
    }

    /**
     * Copies the content of a saved or unsaved version into a new version.
     *
     * <p>Every version owns its rows. Sharing them would let a later edit change the
     * content behind existing assessments.</p>
     */
    private ConfigurationVersion copyVersion(ConfigurationVersion source, String username, int versionNumber) {
        ConfigurationVersion version = new ConfigurationVersion();
        version.setCreatorUsername(username);
        version.setName(requiredName(source.getName()));
        version.setDescription(trimToNull(source.getDescription()));
        version.setDefaultLanguage(defaultLanguage(source.getDefaultLanguage()));
        version.setMinimumEquivalenceClassSize(source.getMinimumEquivalenceClassSize());
        version.setProvenance(copyProvenance(source.getProvenance()));
        version.setVersionNumber(versionNumber);

        List<RiskCategory> sourceCategories = withoutNulls(source.getRiskCategories());
        if (sourceCategories.isEmpty()) {
            sourceCategories = defaultCategories();
        }

        Map<String, RiskCategory> categoryMap = new LinkedHashMap<>();
        for (RiskCategory sourceCategory : sourceCategories) {
            RiskCategory category = copyCategory(sourceCategory);
            version.addRiskCategory(category);
            String key = normalizeKey(category.getCode());
            if (categoryMap.containsKey(key)) {
                throw new IllegalArgumentException("Duplicate risk category code: " + category.getCode());
            }
            categoryMap.put(key, category);
        }

        for (Question sourceQuestion : withoutNulls(source.getQuestions())) {
            Question question = copyQuestion(sourceQuestion);
            RiskCategory category = categoryMap.get(normalizeKey(sourceQuestion.getCategoryCode()));
            if (category == null) {
                throw new IllegalArgumentException("Question '" + sourceQuestion.getText()
                        + "' references unknown category code: " + sourceQuestion.getCategoryCode());
            }
            question.setCategory(category);
            question.setDisplayOrder(version.getQuestions().size());
            version.addQuestion(question);
        }

        withoutNulls(source.getRiskMatrices()).forEach(matrix -> version.addRiskMatrix(copyMatrix(matrix)));
        withoutNulls(source.getReidThresholds()).forEach(threshold -> version.addReidThreshold(copyThreshold(threshold)));

        validateVersion(version, categoryMap);
        return version;
    }

    private void applyRootMetadataFromVersion(Configuration config, ConfigurationVersion version) {
        config.setName(version.getName());
        config.setDescription(version.getDescription());
        config.setDefaultLanguage(version.getDefaultLanguage());
    }

    private <T> List<T> withoutNulls(List<T> values) {
        return values == null ? List.of() : values.stream().filter(Objects::nonNull).toList();
    }

    private ConfigurationProvenance copyProvenance(ConfigurationProvenance source) {
        if (source == null) {
            return null;
        }

        // The URL is displayed as a link, so only web addresses are accepted.
        String sourceUrl = trimToNull(source.getSourceUrl());
        if (sourceUrl != null && !sourceUrl.matches("(?i)https?://\\S+")) {
            throw new IllegalArgumentException("The source URL must start with http:// or https://.");
        }
        return new ConfigurationProvenance(
                trimToNull(source.getFrameworkName()),
                trimToNull(source.getFrameworkEdition()),
                trimToNull(source.getSourceReference()),
                sourceUrl,
                source.getOrigin(),
                trimToNull(source.getModificationRationale())
        );
    }

    private RiskCategory copyCategory(RiskCategory source) {
        RiskCategory category = new RiskCategory();
        category.setCode(requiredText(source.getCode(), "Risk category code is required."));
        category.setName(requiredText(source.getName(), "Risk category name is required."));
        category.setAssessmentPhase(requiredText(source.getAssessmentPhase(), "Risk category assessment phase is required."));
        category.setRiskEffect(requiredText(source.getRiskEffect(), "Risk category risk effect is required."));

        if (source.getRiskBands() != null) {
            for (RiskBand sourceBand : source.getRiskBands()) {
                RiskBand band = new RiskBand();
                band.setLabel(requiredText(sourceBand.getLabel(), "Risk band label is required."));
                band.setDescription(trimToNull(sourceBand.getDescription()));
                band.setValue(sourceBand.getValue());
                band.setRangeMinimum(sourceBand.getRangeMinimum());
                band.setRangeMaximum(sourceBand.getRangeMaximum());
                band.setColor(trimToNull(sourceBand.getColor()));
                category.addRiskBand(band);
            }
        }
        return category;
    }

    /** The texts can still be missing in a draft; publishing it requires them. */
    private Question copyQuestion(Question source) {
        Question question = new Question();
        question.setCategoryCode(requiredText(source.getCategoryCode(), "Question category code is required."));
        question.setText(textOrEmpty(source.getText()));
        question.setTextTranslations(source.getTextTranslations() == null
                ? new HashMap<>()
                : new HashMap<>(source.getTextTranslations()));
        question.setExplanation(trimToNull(source.getExplanation()));
        question.setExplanationTranslations(source.getExplanationTranslations() == null
                ? new HashMap<>() : new HashMap<>(source.getExplanationTranslations()));
        question.setRequired(source.isRequired());
        question.setDependsOnOptionCode(trimToNull(source.getDependsOnOptionCode()));
        question.setWeight(source.getWeight());

        if (source.getOptions() != null) {
            for (QuestionOption sourceOption : source.getOptions()) {
                QuestionOption option = new QuestionOption();
                option.setText(textOrEmpty(sourceOption.getText()));
                option.setTextTranslations(sourceOption.getTextTranslations() == null
                        ? new HashMap<>()
                        : new HashMap<>(sourceOption.getTextTranslations()));
                option.setScore(sourceOption.getScore());
                option.setHighRiskTrigger(sourceOption.isHighRiskTrigger());
                option.setImpact(trimToNull(sourceOption.getImpact()));
                question.addOption(option);
            }
        }
        return question;
    }

    private RiskMatrix copyMatrix(RiskMatrix source) {
        RiskMatrix matrix = new RiskMatrix();
        matrix.setConditions(source.getConditions() == null
                ? Map.of()
                : new HashMap<>(source.getConditions()));
        matrix.setContextRisk(source.getContextRisk());
        return matrix;
    }

    private ReidentificationThreshold copyThreshold(ReidentificationThreshold source) {
        ReidentificationThreshold threshold = new ReidentificationThreshold();
        threshold.setRiskClassification(requiredText(
                source.getRiskClassification(),
                "Re-identification threshold risk classification is required."
        ));
        threshold.setThresholdValue(source.getThresholdValue());
        return threshold;
    }

    private List<RiskCategory> defaultCategories() {
        RiskCategory impact = new RiskCategory();
        impact.setCode("IMPACT");
        impact.setName("Impact");
        impact.setAssessmentPhase("DATASET_ASSESSMENT");
        impact.setRiskEffect("INCREASES_RISK");

        RiskCategory controls = new RiskCategory();
        controls.setCode("CONTROLS");
        controls.setName("Controls");
        controls.setAssessmentPhase("RECIPIENT_ASSESSMENT");
        controls.setRiskEffect("DECREASES_RISK");

        RiskCategory likelihood = new RiskCategory();
        likelihood.setCode("LIKELIHOOD");
        likelihood.setName("Likelihood");
        likelihood.setAssessmentPhase("RECIPIENT_ASSESSMENT");
        likelihood.setRiskEffect("INCREASES_RISK");

        return List.of(impact, controls, likelihood);
    }

    private void validateVersion(ConfigurationVersion version, Map<String, RiskCategory> categoryMap) {
        validateMatrices(version, categoryMap);
        validateThresholds(version, categoryMap);
    }

    private void validateMatrices(ConfigurationVersion version, Map<String, RiskCategory> categoryMap) {
        for (RiskMatrix matrix : version.getRiskMatrices()) {
            if (matrix.getConditions() == null || matrix.getConditions().isEmpty()) {
                throw new IllegalArgumentException("Risk matrix rows require at least one condition.");
            }

            for (Map.Entry<String, String> condition : matrix.getConditions().entrySet()) {
                RiskCategory category = categoryMap.get(normalizeKey(condition.getKey()));
                if (category == null) {
                    throw new IllegalArgumentException("Risk matrix references unknown category: " + condition.getKey());
                }

                boolean bandExists = category.getRiskBands() != null && category.getRiskBands().stream()
                        .anyMatch(band -> normalizeKey(band.getLabel()).equals(normalizeKey(condition.getValue())));
                if (!bandExists) {
                    throw new IllegalArgumentException("Risk matrix references unknown band '"
                            + condition.getValue() + "' for category '" + category.getCode() + "'.");
                }
            }
        }
    }

    private void validateThresholds(ConfigurationVersion version, Map<String, RiskCategory> categoryMap) {
        if (version.getReidThresholds().isEmpty()) return;

        RiskCategory impactCategory = categoryMap.get(RiskModelRules.IMPACT_CATEGORY);
        if (impactCategory == null || impactCategory.getRiskBands() == null) {
            throw new IllegalArgumentException("Configuration must define an IMPACT category with bands.");
        }

        Set<String> impactBands = impactCategory.getRiskBands().stream()
                .map(RiskBand::getLabel)
                .map(RiskModelRules::normalizeKey)
                .collect(Collectors.toSet());

        for (ReidentificationThreshold threshold : version.getReidThresholds()) {
            if (!impactBands.contains(normalizeKey(threshold.getRiskClassification()))) {
                throw new IllegalArgumentException("Threshold '" + threshold.getRiskClassification()
                        + "' does not match an IMPACT band.");
            }
        }
    }

    /**
     * Tells whether the same answers could lead to a different recommendation.
     *
     * <p>Descriptions, translations, help texts, colors, and the question order do not
     * count. A reworded question or option does, because earlier answers may no longer
     * have the same meaning.</p>
     */
    private boolean changesAssessmentResults(ConfigurationVersion previous, ConfigurationVersion next) {
        return !Objects.equals(previous.getMinimumEquivalenceClassSize(), next.getMinimumEquivalenceClassSize())
                || !RiskModelRules.signature(previous).equals(RiskModelRules.signature(next))
                || !questionnaireSignature(previous.getQuestions()).equals(questionnaireSignature(next.getQuestions()));
    }

    /**
     * Edited parameters no longer match the publication, so an origin that was only
     * carried over from the previous version becomes "adapted".
     */
    private void withdrawPublishedOrigin(ConfigurationVersion previous, ConfigurationVersion next) {
        if (hasPublishedOrigin(previous) && hasPublishedOrigin(next)) {
            next.getProvenance().setOrigin(ConfigurationOrigin.ADAPTED);
        }
    }

    private boolean hasPublishedOrigin(ConfigurationVersion version) {
        return version.getProvenance() != null
                && version.getProvenance().getOrigin() == ConfigurationOrigin.PUBLISHED;
    }

    private List<String> questionnaireSignature(List<Question> questions) {
        List<String> signature = new ArrayList<>();
        for (Question question : questions) {
            String key = normalizeKey(question.getCategoryCode()) + "|" + normalizeKey(question.getText());
            signature.add(String.join("|", "question", key, String.valueOf(question.getWeight()),
                    String.valueOf(question.isRequired()), normalizeKey(question.getDependsOnOptionCode())));
            for (QuestionOption option : question.getOptions()) {
                signature.add(String.join("|", "option", key, normalizeKey(option.getText()),
                        String.valueOf(option.getScore()), String.valueOf(option.isHighRiskTrigger())));
            }
        }
        signature.sort(Comparator.naturalOrder());
        return signature;
    }

    /**
     * Assessments keep their configuration version. A changed questionnaire, risk
     * model, or class size nevertheless means that an earlier acceptance has to be
     * confirmed again.
     */
    private void reopenAcceptedActivities(Long configurationId, String username) {
        activityRepository.findByReviewStatusAndDatasetAssessmentConfigurationId(ReviewStatus.ACCEPTED, configurationId)
                .forEach(activity -> activity.reopenReview(username));
        activityRepository.findByReviewStatusAndRecipientAssessmentConfigurationId(ReviewStatus.ACCEPTED, configurationId)
                .forEach(activity -> activity.reopenReview(username));
    }

    private void clearOtherDefaults(Long keepId) {
        configRepository.findAll().forEach(existing -> {
            if ((keepId == null || !existing.getId().equals(keepId)) && existing.isDefault()) {
                existing.setDefault(false);
                configRepository.save(existing);
            }
        });
    }

    private String requiredName(String name) {
        return requiredText(name, "Configuration name is required.");
    }

    private String requiredText(String value, String message) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private String textOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String defaultLanguage(String value) {
        String language = trimToNull(value);
        return language == null ? "en" : language;
    }

    private String normalizeName(String value) {
        return value.replaceAll("[^a-zA-Z0-9]", "").toLowerCase(Locale.ROOT);
    }
}
