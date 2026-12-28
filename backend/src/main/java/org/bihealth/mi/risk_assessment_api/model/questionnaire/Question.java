package org.bihealth.mi.risk_assessment_api.model.questionnaire;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.hibernate.annotations.BatchSize;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Questionnaire question owned by a risk configuration.
 *
 * <p>Questions are attached to risk categories. When an assessment is evaluated,
 * the selected option score is multiplied by {@code weight} and added to the
 * owning category's raw score.</p>
 */
@Getter
@Setter
@Entity
@Table(name = "questions")
public class Question {

    // A questionnaire is always read as a whole. Its texts and options are therefore
    // loaded for many questions at once instead of with several queries per question.
    static final int BATCH_SIZE = 100;

    // Database primary key for this question.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Long id;

    // Owning immutable framework version.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "configuration_version_id")
    @JsonBackReference
    private ConfigurationVersion configurationVersion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "configuration_id", insertable = false, updatable = false)
    @JsonIgnore
    private Configuration legacyConfiguration;

    // Category that receives this question's weighted score.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    @JsonIgnore
    private RiskCategory category;

    // Temporary JSON/input field used before ConfigLoader resolves categoryCode
    // to the actual RiskCategory entity.
    @Transient
    private String categoryCode;

    // Default display text.
    @Column(name = "text", length = 1024, nullable = false)
    @NotNull
    private String text;

    // Optional translated display text keyed by language code.
    @ElementCollection
    @BatchSize(size = BATCH_SIZE)
    @CollectionTable(name = "question_text_translations", joinColumns = @JoinColumn(name = "question_id"))
    @MapKeyColumn(name = "language_code", length = 10)
    @Column(name = "translated_text", length = 1024)
    private Map<String, String> textTranslations = new HashMap<>();

    // Optional help text that explains how to judge the question, with translations
    // keyed by language code.
    @Column(name = "explanation", length = 2048)
    private String explanation;

    @ElementCollection
    @BatchSize(size = BATCH_SIZE)
    @CollectionTable(name = "question_explanation_translations", joinColumns = @JoinColumn(name = "question_id"))
    @MapKeyColumn(name = "language_code", length = 10)
    @Column(name = "translated_text", length = 2048)
    private Map<String, String> explanationTranslations = new HashMap<>();

    // Marks whether assessment forms should require an answer.
    @Column(name = "is_required", nullable = false)
    private boolean isRequired = true;

    // Optional controlling option code for conditional display.
    @Column(name = "depends_on_option_code")
    private String dependsOnOptionCode;

    // Multiplier applied to the selected option score.
    @Column(name = "weight", nullable = false)
    private double weight;

    // Position in the questionnaire. Rows stored before the column existed have no
    // explicit position; ConfigLoader restores it for the bundled questions.
    @Column(name = "display_order", nullable = false, columnDefinition = "integer default -1")
    private int displayOrder = -1;

    // Selectable answer options owned by this question.
    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = BATCH_SIZE)
    @JsonManagedReference
    @OrderBy("displayOrder ASC, id ASC")
    private List<QuestionOption> options = new ArrayList<>();

    /**
     * Adds an option while maintaining both sides of the JPA relationship.
     */
    public void addOption(QuestionOption option) {
        option.setDisplayOrder(options.size());
        options.add(option);
        option.setQuestion(this);
    }

    /**
     * Returns the persisted category code when the category has been resolved,
     * otherwise falls back to the transient code loaded from JSON/input.
     */
    public String getCategoryCode() {
        if (this.category != null) {
            return this.category.getCode();
        }
        return this.categoryCode;
    }

    @JsonIgnore
    public Configuration getConfiguration() {
        return configurationVersion == null ? null : configurationVersion.getConfiguration();
    }

    @JsonIgnore
    public void setConfiguration(Configuration configuration) {
        // Compatibility no-op. Persisted ownership is version-based.
    }
}
