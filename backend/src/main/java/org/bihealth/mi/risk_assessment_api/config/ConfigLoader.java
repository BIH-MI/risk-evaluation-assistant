package org.bihealth.mi.risk_assessment_api.config;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.*;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.recipient.RecipientAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.configuration.ConfigurationVersionRepository;
import org.bihealth.mi.risk_assessment_api.repository.configuration.ReidentificationThresholdRepository;
import org.bihealth.mi.risk_assessment_api.repository.configuration.RiskConfigurationRepository;
import org.bihealth.mi.risk_assessment_api.repository.configuration.RiskCategoryRepository;
import org.bihealth.mi.risk_assessment_api.repository.configuration.RiskMatrixRepository;
import org.bihealth.mi.risk_assessment_api.repository.questionnaire.QuestionRepository;
import org.bihealth.mi.risk_assessment_api.service.ConfigurationService;
import org.bihealth.mi.risk_assessment_api.utils.RiskModelRules;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.io.support.ResourcePatternResolver;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.normalizeKey;

/**
 * Loads the bundled risk framework definitions before any sample data is created.
 *
 * <p>The JSON files in {@code src/main/resources/data} describe complete
 * {@link Configuration}: risk categories, risk bands,
 * questionnaire questions/options, matrices, and re-identification thresholds.
 * This loader turns those JSON documents into persistent JPA entities and
 * verifies that all cross-references used later by the computation service are
 * valid.</p>
 */
@Component
@Order(1)
public class ConfigLoader implements CommandLineRunner {

    private final RiskConfigurationRepository configRepo;
    private final RiskCategoryRepository riskCategoryRepository;
    private final QuestionRepository questionRepository;
    private final RiskMatrixRepository riskMatrixRepository;
    private final ReidentificationThresholdRepository reidentificationThresholdRepository;
    private final ConfigurationVersionRepository configurationVersionRepository;
    private final DatasetAssessmentRepository datasetAssessmentRepository;
    private final RecipientAssessmentRepository recipientAssessmentRepository;
    private final ConfigurationService configurationService;
    private final ObjectMapper objectMapper;

    // Matches every bundled framework JSON file on the application classpath.
    private static final String CONFIG_DIR_PATTERN = "classpath*:data/*.json";

    // El Emam risk model and description that were bundled before the IPC 2025
    // update. Only configurations that still match this model are updated. The
    // format is defined by RiskModelRules.signature.
    private static final String SUPERSEDED_DESCRIPTION = "Risk assessment split into Dataset Assessment (Data Risk) "
            + "and Recipient Assessment (Context Risk). This config is a combination of El Emam questions and IPC method.";
    private static final List<String> SUPERSEDED_RISK_MODEL = """
            band|CONTROLS|HIGH|30.0|100.0
            band|CONTROLS|LOW|5.0|15.0
            band|CONTROLS|MEDIUM|15.0|30.0
            band|CONTROLS|NONE|0.0|5.0
            band|IMPACT|HIGH|25.0|50.0
            band|IMPACT|LOW|0.0|10.0
            band|IMPACT|MAX|50.0|100.0
            band|IMPACT|MEDIUM|10.0|25.0
            band|LIKELIHOOD|HIGH|30.0|50.0
            band|LIKELIHOOD|LOW|0.0|10.0
            band|LIKELIHOOD|MAX|50.0|100.0
            band|LIKELIHOOD|MEDIUM|10.0|30.0
            category|CONTROLS|RECIPIENT_ASSESSMENT|DECREASES_RISK
            category|IMPACT|DATASET_ASSESSMENT|INCREASES_RISK
            category|LIKELIHOOD|RECIPIENT_ASSESSMENT|INCREASES_RISK
            matrix|{CONTROLS=HIGH, LIKELIHOOD=HIGH}|0.2
            matrix|{CONTROLS=HIGH, LIKELIHOOD=LOW}|0.05
            matrix|{CONTROLS=HIGH, LIKELIHOOD=MAX}|0.4
            matrix|{CONTROLS=HIGH, LIKELIHOOD=MEDIUM}|0.1
            matrix|{CONTROLS=LOW, LIKELIHOOD=HIGH}|0.6
            matrix|{CONTROLS=LOW, LIKELIHOOD=LOW}|0.4
            matrix|{CONTROLS=LOW, LIKELIHOOD=MAX}|0.8
            matrix|{CONTROLS=LOW, LIKELIHOOD=MEDIUM}|0.5
            matrix|{CONTROLS=MEDIUM, LIKELIHOOD=HIGH}|0.4
            matrix|{CONTROLS=MEDIUM, LIKELIHOOD=LOW}|0.2
            matrix|{CONTROLS=MEDIUM, LIKELIHOOD=MAX}|0.6
            matrix|{CONTROLS=MEDIUM, LIKELIHOOD=MEDIUM}|0.3
            matrix|{CONTROLS=NONE, LIKELIHOOD=HIGH}|0.9
            matrix|{CONTROLS=NONE, LIKELIHOOD=LOW}|0.6
            matrix|{CONTROLS=NONE, LIKELIHOOD=MAX}|1.0
            matrix|{CONTROLS=NONE, LIKELIHOOD=MEDIUM}|0.8
            threshold|HIGH|0.05
            threshold|LOW|0.1
            threshold|MAX|0.05
            threshold|MEDIUM|0.075
            """.lines().toList();

    /**
     * Uses a private ObjectMapper copy so lenient seed-file parsing is limited
     * to this loader and does not weaken JSON handling in the rest of the app.
     */
    public ConfigLoader(
            RiskConfigurationRepository configRepo,
            RiskCategoryRepository riskCategoryRepository,
            QuestionRepository questionRepository,
            RiskMatrixRepository riskMatrixRepository,
            ReidentificationThresholdRepository reidentificationThresholdRepository,
            ConfigurationVersionRepository configurationVersionRepository,
            DatasetAssessmentRepository datasetAssessmentRepository,
            RecipientAssessmentRepository recipientAssessmentRepository,
            ConfigurationService configurationService,
            ObjectMapper objectMapper
    ) {
        this.configRepo = configRepo;
        this.riskCategoryRepository = riskCategoryRepository;
        this.questionRepository = questionRepository;
        this.riskMatrixRepository = riskMatrixRepository;
        this.reidentificationThresholdRepository = reidentificationThresholdRepository;
        this.configurationVersionRepository = configurationVersionRepository;
        this.datasetAssessmentRepository = datasetAssessmentRepository;
        this.recipientAssessmentRepository = recipientAssessmentRepository;
        this.configurationService = configurationService;
        this.objectMapper = objectMapper.copy();
        this.objectMapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        System.out.println("Starting Universal Framework Config Loader...");

        // Discover all bundled framework files. ConfigLoader is @Order(1), so
        // these configurations exist before DataLoader creates demo assessments.
        ResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
        Resource[] resources = resolver.getResources(CONFIG_DIR_PATTERN);

        if (resources.length == 0) {
            System.out.println("No configuration files found in classpath:data/");
            return;
        }

        // Keep startup deterministic across operating systems and classpath
        // implementations; resource discovery order is otherwise unspecified.
        Arrays.sort(resources, Comparator.comparing(Resource::getFilename, Comparator.nullsLast(String::compareTo)));

        // The seed loader is idempotent by configuration name. Existing records
        // are left untouched so local edits made through the application are not
        // overwritten on each restart. The only exceptions are the one-time update
        // of a superseded bundled risk model, missing question positions, and missing
        // provenance. Corrections and the revised SPHN policy are only offered as a draft.
        List<Configuration> existingConfigs = configRepo.findAll();
        backfillLegacyVersions(existingConfigs);
        backfillAssessmentConfigurationVersions();

        Set<String> existingConfigNames = existingConfigs.stream()
                .map(Configuration::getName)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        for (Resource resource : resources) {
            loadConfig(resource, existingConfigNames);
        }

        System.out.println("Configuration loading complete.");
    }

    private void backfillLegacyVersions(List<Configuration> existingConfigs) {
        for (Configuration config : existingConfigs) {
            if (!config.getVersions().isEmpty()) {
                continue;
            }

            List<RiskCategory> legacyCategories =
                    riskCategoryRepository.findByConfigurationVersionIsNullAndLegacyConfigurationId(config.getId());
            List<Question> legacyQuestions =
                    questionRepository.findByConfigurationVersionIsNullAndLegacyConfigurationId(config.getId());
            List<RiskMatrix> legacyMatrices =
                    riskMatrixRepository.findByConfigurationVersionIsNullAndLegacyConfigurationId(config.getId());
            List<ReidentificationThreshold> legacyThresholds =
                    reidentificationThresholdRepository.findByConfigurationVersionIsNullAndLegacyConfigurationId(config.getId());

            if (legacyCategories.isEmpty()
                    && legacyQuestions.isEmpty()
                    && legacyMatrices.isEmpty()
                    && legacyThresholds.isEmpty()) {
                continue;
            }

            ConfigurationVersion version = new ConfigurationVersion();
            version.setCreatorUsername(config.getCreatorUsername());
            version.setName(config.getName());
            version.setDescription(config.getDescription());
            version.setDefaultLanguage(config.getDefaultLanguage());
            version.setVersionNumber(1);

            for (RiskCategory category : legacyCategories) {
                version.addRiskCategory(category);
            }
            for (Question question : legacyQuestions) {
                version.addQuestion(question);
            }
            for (RiskMatrix matrix : legacyMatrices) {
                version.addRiskMatrix(matrix);
            }
            for (ReidentificationThreshold threshold : legacyThresholds) {
                version.addReidThreshold(threshold);
            }

            config.addVersion(version);
            configRepo.save(config);
            System.out.println("   -> Backfilled version 1 for existing configuration '" + config.getName() + "'");
        }
    }

    private void backfillAssessmentConfigurationVersions() {
        int datasetCount = 0;
        List<DatasetAssessment> datasetAssessments = datasetAssessmentRepository.findAll();
        for (DatasetAssessment assessment : datasetAssessments) {
            if (assessment.getConfigurationVersion() != null || assessment.getConfiguration() == null) {
                continue;
            }

            ConfigurationVersion version = resolveCurrentVersion(assessment.getConfiguration());
            if (version == null) {
                continue;
            }

            assessment.setConfigurationVersion(version);
            datasetCount++;
        }

        if (datasetCount > 0) {
            datasetAssessmentRepository.saveAll(datasetAssessments);
            System.out.println("   -> Backfilled configuration versions for " + datasetCount + " dataset assessments");
        }

        int recipientCount = 0;
        List<RecipientAssessment> recipientAssessments = recipientAssessmentRepository.findAll();
        for (RecipientAssessment assessment : recipientAssessments) {
            if (assessment.getConfigurationVersion() != null || assessment.getConfiguration() == null) {
                continue;
            }

            ConfigurationVersion version = resolveCurrentVersion(assessment.getConfiguration());
            if (version == null) {
                continue;
            }

            assessment.setConfigurationVersion(version);
            recipientCount++;
        }

        if (recipientCount > 0) {
            recipientAssessmentRepository.saveAll(recipientAssessments);
            System.out.println("   -> Backfilled configuration versions for " + recipientCount + " recipient assessments");
        }
    }

    private ConfigurationVersion resolveCurrentVersion(Configuration config) {
        return config.getCurrentVersionEntity()
                .or(() -> configurationVersionRepository
                        .findTopByConfigurationIdAndDraftFalseOrderByVersionNumberDesc(config.getId()))
                .orElse(null);
    }

    private void loadConfig(Resource resource, Set<String> existingConfigNames) {
        try (InputStream is = resource.getInputStream()) {

            // Deserialize the JSON into the domain model. Jackson creates the
            // object graph, but it does not know about every JPA back-reference
            // that must be set before saving.
            Configuration config = objectMapper.readValue(is, Configuration.class);

            // Seed configurations must satisfy audit constraints and should be
            // immediately selectable by users.
            config.setCreatorUsername("admin");
            config.setActive(true);

            // Validate references before the aggregate is written. A malformed
            // framework would otherwise fail much later during risk computation.
            linkAndValidateConfig(config, resource.getFilename());
            restoreQuestionOrder(config);

            if (existingConfigNames.contains(config.getName())) {
                Configuration existing = findByName(config.getName());
                updateExistingConfiguration(existing, config);
                return;
            }

            // Both files contain the approved first published version. Only a
            // previously installed configuration needs a correction draft.
            // Reinstalling a missing bundle must not displace a local default.
            if (config.isDefault() && configRepo.findAll().stream().anyMatch(Configuration::isDefault)) {
                config.setDefault(false);
            }
            configurationService.createConfiguration(config, "admin");
            existingConfigNames.add(config.getName());
            System.out.println("   ✅ Successfully saved: '" + config.getName() + "'");

        } catch (Exception e) {
            System.err.println("   ❌ Failed to load file '" + resource.getFilename() + "': " + e.getMessage());
            e.printStackTrace();
            // Startup should fail loudly if a bundled framework cannot be loaded:
            // continuing would produce incomplete or misleading risk results.
            throw new IllegalStateException("Failed to load bundled configuration '" + resource.getFilename() + "'.", e);
        }
    }

    /**
     * Questions used to be stored in a random order and without a position. Those of
     * the bundled configuration get its order back, also in copies and earlier
     * versions of it. Any other question of such a version follows at the end.
     */
    private void restoreQuestionOrder(Configuration bundled) {
        List<String> bundledTexts = bundled.getQuestions().stream().map(Question::getText).toList();

        for (ConfigurationVersion version : configurationVersionRepository.findDistinctByQuestionsDisplayOrderLessThan(0)) {
            List<Question> questions = version.getQuestions();
            if (questions.stream().map(SphnConfigurationRevision::currentQuestionText)
                    .noneMatch(bundledTexts::contains)) {
                continue;
            }

            questions.sort(Comparator
                    .comparingInt((Question question) -> bundledPosition(question, bundledTexts))
                    .thenComparing(Question::getId));
            for (int position = 0; position < questions.size(); position++) {
                questions.get(position).setDisplayOrder(position);
            }
            System.out.println("   -> Restored the question order of '" + version.getName()
                    + "' (version " + version.getVersionNumber() + ")");
        }
    }

    private int bundledPosition(Question question, List<String> bundledTexts) {
        // Match the revised English wording for ordering only. Historical texts stay intact.
        String text = SphnConfigurationRevision.currentQuestionText(question);
        int position = bundledTexts.indexOf(BundledConfigurationCorrections.currentQuestionText(text));
        return position < 0 ? bundledTexts.size() : position;
    }

    private Configuration findByName(String name) {
        return configRepo.findAll().stream()
                .filter(config -> name.equals(config.getName()))
                .findFirst()
                .orElseThrow();
    }

    /**
     * Brings a configuration with the name of a bundled one up to date.
     *
     * <p>A customized risk model stays as it is. A customized questionnaire does not
     * prevent the update and is kept.</p>
     */
    private void updateExistingConfiguration(Configuration existing, Configuration bundled) {
        ConfigurationVersion current = resolveCurrentVersion(existing);
        if (current == null) {
            return;
        }
        List<String> bundledRiskModel = RiskModelRules.signature(
                bundled.getRiskCategories(), bundled.getRiskMatrices(), bundled.getReidThresholds());

        // This one-time update predates correction drafts and belongs only to El Emam.
        if ("El Emam Risk Exposure Model".equals(bundled.getName())
                && usesSupersededRiskModel(existing, current, bundledRiskModel)) {
            replaceRiskModel(existing, current, bundled);
        } else if (current.getProvenance() == null && RiskModelRules.signature(current).equals(bundledRiskModel)) {
            // Only document older versions whose parameters still match the bundle.
            current.setProvenance(BundledConfigurationCorrections.provenanceFor(current, bundled));
        }
        offerDraft(existing, bundled, bundledRiskModel);
    }

    /**
     * Adds one draft with all changes that REA proposes for a bundled configuration:
     * corrections of superseded content and the revised SPHN policy. An administrator decides
     * whether to publish it. Until then, the published version and all assessments stay as
     * they are.
     *
     * <p>An administrator's draft takes precedence. Check for remaining corrections
     * after it has been published, without modifying it on startup.</p>
     */
    private void offerDraft(Configuration existing, Configuration bundled, List<String> bundledRiskModel) {
        boolean hasDraft = existing.getVersions().stream().anyMatch(ConfigurationVersion::isDraft);
        if (!existing.isActive() || hasDraft) {
            return;
        }

        ConfigurationVersion draft = configurationService.copyPublishedVersion(existing, "admin");
        boolean corrected = BundledConfigurationCorrections.correct(draft, existing.getVersions(), bundled);
        boolean revised = SphnConfigurationRevision.apply(draft, existing.getVersions());
        if (corrected || revised) {
            // A legacy SPHN version with the previous boundary could not receive the
            // new source information above. Only its revised copy can match it.
            if (revised && draft.getProvenance() == null && RiskModelRules.signature(draft).equals(bundledRiskModel)) {
                draft.setProvenance(BundledConfigurationCorrections.provenanceFor(draft, bundled));
            }
            configurationService.addDraft(existing, draft);
            System.out.println("   ✅ Added a draft with proposed changes to '" + existing.getName()
                    + "' (version " + draft.getVersionNumber() + ")");
        }
    }

    /**
     * A configuration that received the bundled model before is not updated again,
     * even if the superseded model was restored on purpose afterwards.
     */
    private boolean usesSupersededRiskModel(
            Configuration existing,
            ConfigurationVersion current,
            List<String> bundledRiskModel
    ) {
        return SUPERSEDED_RISK_MODEL.equals(RiskModelRules.signature(current))
                && existing.getVersions().stream().map(RiskModelRules::signature).noneMatch(bundledRiskModel::equals);
    }

    /**
     * Adds a version with the bundled risk model. The earlier version and its assessments
     * stay as they are. A user decides whether to assess again with the new version.
     */
    private void replaceRiskModel(Configuration existing, ConfigurationVersion current, Configuration bundled) {
        String description = SUPERSEDED_DESCRIPTION.equals(current.getDescription())
                ? bundled.getDescription()
                : current.getDescription();
        ConfigurationVersion updated = configurationService.updateRiskModel(existing, bundled, description, "admin");
        System.out.println("   ✅ Updated the risk model of '" + existing.getName()
                + "' (version " + updated.getVersionNumber() + ")");
    }

    /**
     * Rebuilds the bidirectional entity links that are implicit in the JSON file
     * and validates category references used by questions, matrices, and
     * thresholds.
     */
    private void linkAndValidateConfig(Configuration config, String filename) {
        if (config.getRiskCategories() == null || config.getRiskCategories().isEmpty()) {
            throw new IllegalStateException("Configuration '" + config.getName() + "' in " + filename + " has no risk categories.");
        }

        // Build a normalized category lookup because JSON references sometimes
        // differ only by case or surrounding whitespace. The normalized key is
        // used only for matching; persisted codes remain exactly as configured.
        Map<String, RiskCategory> categoryMap = config.getRiskCategories().stream()
                .peek(cat -> {
                    cat.setConfiguration(config);
                    if (cat.getRiskBands() != null) {
                        for (RiskBand band : cat.getRiskBands()) {
                            band.setCategory(cat);
                        }
                    }
                })
                .collect(Collectors.toMap(
                        cat -> normalizeKey(cat.getCode()),
                        cat -> cat,
                        (first, duplicate) -> {
                            throw new IllegalStateException("Duplicate risk category code '" + first.getCode()
                                    + "' in " + filename);
                        }
                ));

        if (config.getQuestions() != null) {
            for (Question q : config.getQuestions()) {
                // Questions store categoryCode in JSON for readability. At load
                // time that code is resolved to the actual RiskCategory entity.
                q.setConfiguration(config);

                RiskCategory mappedCategory = categoryMap.get(normalizeKey(q.getCategoryCode()));
                if (mappedCategory == null) {
                    throw new IllegalStateException("Question '" + q.getText() + "' in " + filename
                            + " references unknown categoryCode '" + q.getCategoryCode() + "'.");
                }
                q.setCategory(mappedCategory);

                if (q.getOptions() != null) {
                    for (QuestionOption opt : q.getOptions()) {
                        // Required for JPA cascade persistence and for later
                        // answer creation that expects each option to know its
                        // owning question.
                        opt.setQuestion(q);
                    }
                }
            }
        }

        validateMatrices(config, categoryMap, filename);
        validateThresholds(config, categoryMap, filename);
    }

    /**
     * Ensures each configured matrix condition points to an existing category
     * and to a valid band label within that category.
     *
     * <p>The computation service uses these matrices to convert normalized
     * CONTROLS/LIKELIHOOD/IMPACT classifications into the final context-risk
     * value, so misspelled labels must be rejected at startup.</p>
     */
    private void validateMatrices(Configuration config, Map<String, RiskCategory> categoryMap, String filename) {
        if (config.getRiskMatrices() == null) {
            return;
        }

        for (RiskMatrix matrix : config.getRiskMatrices()) {
            matrix.setConfiguration(config);
            if (matrix.getConditions() == null || matrix.getConditions().isEmpty()) {
                throw new IllegalStateException("Risk matrix in " + filename + " has no conditions.");
            }

            for (Map.Entry<String, String> condition : matrix.getConditions().entrySet()) {
                RiskCategory category = categoryMap.get(normalizeKey(condition.getKey()));
                if (category == null) {
                    throw new IllegalStateException("Risk matrix in " + filename
                            + " references unknown category '" + condition.getKey() + "'.");
                }

                boolean bandExists = category.getRiskBands() != null && category.getRiskBands().stream()
                        .anyMatch(band -> normalizeKey(band.getLabel()).equals(normalizeKey(condition.getValue())));
                if (!bandExists) {
                    throw new IllegalStateException("Risk matrix in " + filename + " references unknown band '"
                            + condition.getValue() + "' for category '" + category.getCode() + "'.");
                }
            }
        }
    }

    /**
     * Ensures every re-identification threshold can be selected by the dataset
     * IMPACT classification.
     *
     * <p>During risk calculation, the dataset answers determine an IMPACT band;
     * the matching threshold supplies {@code T} in {@code R = min(1, T / P_attack)}.
     * If a threshold label does not match an IMPACT band, the calculation cannot
     * select the intended threshold.</p>
     */
    private void validateThresholds(Configuration config, Map<String, RiskCategory> categoryMap, String filename) {
        if (config.getReidThresholds() == null) {
            return;
        }

        RiskCategory impactCategory = categoryMap.get(RiskModelRules.IMPACT_CATEGORY);
        if (impactCategory == null || impactCategory.getRiskBands() == null) {
            throw new IllegalStateException("Configuration '" + config.getName()
                    + "' in " + filename + " must define an IMPACT category with bands.");
        }

        Set<String> impactBands = impactCategory.getRiskBands().stream()
                .map(RiskBand::getLabel)
                .map(RiskModelRules::normalizeKey)
                .collect(Collectors.toSet());

        for (ReidentificationThreshold threshold : config.getReidThresholds()) {
            threshold.setConfiguration(config);
            if (!impactBands.contains(normalizeKey(threshold.getRiskClassification()))) {
                throw new IllegalStateException("Threshold '" + threshold.getRiskClassification()
                        + "' in " + filename + " does not match an IMPACT band.");
            }
        }
    }
}
