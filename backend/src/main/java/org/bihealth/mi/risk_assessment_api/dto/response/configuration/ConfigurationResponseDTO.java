package org.bihealth.mi.risk_assessment_api.dto.response.configuration;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.enums.ConfigurationStatus;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.configuration.ReidentificationThreshold;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskMatrix;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;

import java.time.LocalDateTime;
import java.time.temporal.Temporal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Frontend-facing configuration snapshot.
 *
 * <p>The shape intentionally mirrors the legacy Configuration JSON, while the
 * contents come from one {@link ConfigurationVersion}. Nested values
 * are copied into plain DTOs so assessment responses never serialize Hibernate
 * proxies from lazy entity relationships.</p>
 *
 * <p>Categories, matrix rows, and thresholds are also part of accepted snapshots (see
 * ActivitySnapshotDTO). Their existing fields must therefore keep name and meaning.</p>
 */
@Data
@NoArgsConstructor
public class ConfigurationResponseDTO {
    private Long id;
    private Long versionId;
    private Integer version;
    private Integer currentVersion;
    private String name;
    private String description;
    private String defaultLanguage;
    private boolean active;

    // Lifecycle state of the version that this response contains.
    private ConfigurationStatus status;

    // Version number of the unpublished draft; only set for administrators.
    private Integer draftVersion;

    @JsonProperty("default")
    private boolean defaultConfiguration;

    private String creatorUsername;
    private Integer assessmentCount;
    private Temporal creationDate;
    private Temporal lastModifiedDate;

    private List<RiskCategoryDTO> riskCategories;
    private List<QuestionDTO> questions;
    private List<RiskMatrixDTO> riskMatrices;
    private List<ReidentificationThresholdDTO> reidThresholds;

    // Null if the version was stored without the safeguard for non-public releases.
    private Integer minimumEquivalenceClassSize;

    // Source of the parameters; null if it was never documented.
    private ConfigurationProvenance provenance;

    // Date on which this version was created, i.e. the parameters were last changed.
    private Temporal modificationDate;

    // User who created this version.
    private String modifiedBy;

    public ConfigurationResponseDTO(Configuration config, ConfigurationVersion version, long assessmentCount) {
        this.id = config.getId();
        this.versionId = version.getId();
        this.version = version.getVersionNumber();
        this.currentVersion = config.getCurrentVersion();
        this.name = version.getName();
        this.description = version.getDescription();
        this.defaultLanguage = version.getDefaultLanguage();
        this.active = config.isActive();
        this.status = version.getStatus();
        this.defaultConfiguration = config.isDefault();
        this.creatorUsername = config.getCreatorUsername();
        this.assessmentCount = (int) assessmentCount;
        this.creationDate = config.getCreationTime();
        this.lastModifiedDate = config.getLastModificationTime();
        this.riskCategories = toRiskCategories(version.getRiskCategories());
        this.questions = toQuestions(version.getQuestions());
        this.riskMatrices = toRiskMatrices(version.getRiskMatrices());
        this.reidThresholds = toReidThresholds(version.getReidThresholds());
        this.minimumEquivalenceClassSize = version.getMinimumEquivalenceClassSize();
        this.provenance = version.getProvenance();
        this.modificationDate = version.getCreationTime();
        this.modifiedBy = version.getCreatorUsername();
    }

    /**
     * Adds what only administrators may know: that there is an unpublished draft, and
     * that it can be the last change of the configuration.
     */
    public void addDraftDetails(ConfigurationVersion draft) {
        this.draftVersion = draft.getVersionNumber();

        // The clock times can be compared, because both come from the server.
        LocalDateTime lastChange = draft.getConfiguration().getLastModifiedDate();
        if (lastChange == null || draft.getCreationDate().isAfter(lastChange)) {
            this.lastModifiedDate = draft.getCreationTime();
        }
    }

    @JsonProperty("isDefault")
    public boolean isDefault() {
        return defaultConfiguration;
    }

    @JsonProperty("isActive")
    public boolean isActive() {
        return active;
    }

    public List<RiskCategoryDTO> getCategories() {
        return riskCategories;
    }

    public List<RiskMatrixDTO> getRiskMatrix() {
        return riskMatrices;
    }

    public List<ReidentificationThresholdDTO> getThresholds() {
        return reidThresholds;
    }

    private List<RiskCategoryDTO> toRiskCategories(List<RiskCategory> categories) {
        return categories == null
                ? List.of()
                : categories.stream().map(RiskCategoryDTO::new).collect(Collectors.toList());
    }

    private List<QuestionDTO> toQuestions(List<Question> questions) {
        return questions == null
                ? List.of()
                : questions.stream().map(QuestionDTO::new).collect(Collectors.toList());
    }

    private List<RiskMatrixDTO> toRiskMatrices(List<RiskMatrix> matrices) {
        return matrices == null
                ? List.of()
                : matrices.stream().map(RiskMatrixDTO::new).collect(Collectors.toList());
    }

    private List<ReidentificationThresholdDTO> toReidThresholds(List<ReidentificationThreshold> thresholds) {
        return thresholds == null
                ? List.of()
                : thresholds.stream().map(ReidentificationThresholdDTO::new).collect(Collectors.toList());
    }

    @Data
    @NoArgsConstructor
    public static class RiskCategoryDTO {
        private Long id;
        private String code;
        private String name;
        private String assessmentPhase;
        private String riskEffect;
        private List<RiskBandDTO> riskBands;

        public RiskCategoryDTO(RiskCategory category) {
            this.id = category.getId();
            this.code = category.getCode();
            this.name = category.getName();
            this.assessmentPhase = category.getAssessmentPhase();
            this.riskEffect = category.getRiskEffect();
            this.riskBands = category.getRiskBands() == null
                    ? List.of()
                    : category.getRiskBands().stream()
                    .map(RiskBandDTO::new)
                    .collect(Collectors.toList());
        }
    }

    @Data
    @NoArgsConstructor
    public static class RiskBandDTO {
        private Long id;
        private Double value;
        private String label;
        private String description;
        private double rangeMinimum;
        private double rangeMaximum;
        private String color;
        private double rangeMidpoint;

        public RiskBandDTO(RiskBand band) {
            this.id = band.getId();
            this.value = band.getValue();
            this.label = band.getLabel();
            this.description = band.getDescription();
            this.rangeMinimum = band.getRangeMinimum();
            this.rangeMaximum = band.getRangeMaximum();
            this.color = band.getColor();
            this.rangeMidpoint = band.getRangeMidpoint();
        }
    }

    @Data
    @NoArgsConstructor
    public static class QuestionDTO {
        private Long id;
        private String categoryCode;
        private String text;
        private Map<String, String> textTranslations;
        private boolean required;
        @JsonProperty("isRequired")
        private boolean isRequired;
        private String explanation;
        private Map<String, String> explanationTranslations;
        private String dependsOnOptionCode;
        private double weight;
        private List<QuestionOptionDTO> options;

        public QuestionDTO(Question question) {
            this.id = question.getId();
            this.categoryCode = question.getCategoryCode();
            this.text = question.getText();
            this.textTranslations = question.getTextTranslations() == null
                    ? new HashMap<>()
                    : new HashMap<>(question.getTextTranslations());
            this.explanation = question.getExplanation();
            this.explanationTranslations = new HashMap<>(question.getExplanationTranslations());
            this.required = question.isRequired();
            this.isRequired = question.isRequired();
            this.dependsOnOptionCode = question.getDependsOnOptionCode();
            this.weight = question.getWeight();
            this.options = question.getOptions() == null
                    ? List.of()
                    : question.getOptions().stream()
                    .map(QuestionOptionDTO::new)
                    .collect(Collectors.toList());
        }
    }

    @Data
    @NoArgsConstructor
    public static class QuestionOptionDTO {
        private Long id;
        private String text;
        private Map<String, String> textTranslations;
        private double score;
        private boolean highRiskTrigger;
        @JsonProperty("isHighRiskTrigger")
        private boolean isHighRiskTrigger;
        private String impact;

        public QuestionOptionDTO(QuestionOption option) {
            this.id = option.getId();
            this.text = option.getText();
            this.textTranslations = option.getTextTranslations() == null
                    ? new HashMap<>()
                    : new HashMap<>(option.getTextTranslations());
            this.score = option.getScore();
            this.highRiskTrigger = option.isHighRiskTrigger();
            this.isHighRiskTrigger = option.isHighRiskTrigger();
            this.impact = option.getImpact();
        }
    }

    @Data
    @NoArgsConstructor
    public static class RiskMatrixDTO {
        private Long id;
        private Map<String, String> conditions;
        private Double contextRisk;

        public RiskMatrixDTO(RiskMatrix matrix) {
            this.id = matrix.getId();
            this.conditions = matrix.getConditions() == null
                    ? new HashMap<>()
                    : new HashMap<>(matrix.getConditions());
            this.contextRisk = matrix.getContextRisk();
        }
    }

    @Data
    @NoArgsConstructor
    public static class ReidentificationThresholdDTO {
        private Long id;
        private String riskClassification;
        private double thresholdValue;

        public ReidentificationThresholdDTO(ReidentificationThreshold threshold) {
            this.id = threshold.getId();
            this.riskClassification = threshold.getRiskClassification();
            this.thresholdValue = threshold.getThresholdValue();
        }
    }
}
