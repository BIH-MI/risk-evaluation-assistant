package org.bihealth.mi.risk_assessment_api.model.assessment;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.exception.RefusedActionException;
import org.bihealth.mi.risk_assessment_api.model.EditableEntity;
import org.bihealth.mi.risk_assessment_api.model.Shareable;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Answer;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;


/**
 * Common fields of dataset and recipient assessments: the configuration and the answers to its
 * questions.
 */
@Getter
@Setter
@Entity
@Inheritance(strategy = InheritanceType.JOINED)
public abstract class BaseAssessment extends EditableEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "configuration_id", nullable = false)
    private Configuration configuration;

    // The version stays the same when the configuration is changed. It is null for assessments from
    // before versions were recorded.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "configuration_version_id")
    private ConfigurationVersion configurationVersion;

    // ID of the assessment that an earlier version of REA copied automatically to create
    // this one. REA no longer sets it, but keeps it for the records of older databases.
    @Column(name = "original_assessment_id")
    private Long originalAssessmentId;

    @OneToMany(mappedBy = "assessment", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<Answer> answers = new ArrayList<>();

    /**
     * Returns the dataset or recipient that this assessment describes.
     */
    public abstract Shareable assessedRecord();

    /**
     * Returns the configuration version that applies to this assessment. Assessments
     * from before versions were recorded use the current one.
     */
    public ConfigurationVersion effectiveConfigurationVersion() {
        return configurationVersion != null
                ? configurationVersion
                : configuration.getCurrentVersionEntity().orElseThrow(() -> new IllegalStateException(
                        "Configuration has no versions: " + configuration.getId()));
    }

    /**
     * Tells whether the configuration was changed after this assessment was made.
     */
    public boolean usesOutdatedConfiguration() {
        return configurationVersion != null
                && configurationVersion.getVersionNumber() < configuration.getCurrentVersion();
    }

    /**
     * Refuses a copy if new assessments can no longer use the configuration of this one, because it
     * was archived or a newer version was published.
     *
     * <p>The answers belong to the questions of one version. REA never transfers them to another
     * one, because the questions and scores can have changed.</p>
     */
    public void requireAvailableConfiguration() {
        if (!configuration.isActive() || usesOutdatedConfiguration()) {
            throw new RefusedActionException("CONFIGURATION_UNAVAILABLE",
                    "The configuration of the assessment is no longer available for new assessments.");
        }
    }

    /**
     * Sets the answer to a question. An earlier answer to it is replaced.
     */
    public void recordAnswer(Question question, QuestionOption selectedOption) {
        for (Answer answer : answers) {
            if (answer.getQuestion().getId().equals(question.getId())) {
                answer.setSelectedOption(selectedOption);
                return;
            }
        }
        answers.add(new Answer(this, question, selectedOption));
    }

    /**
     * Returns the ID of the selected option for each answered question ID.
     */
    public Map<Long, Long> selectedOptionIds() {
        Map<Long, Long> selectedOptionIds = new HashMap<>();
        for (Answer answer : answers) {
            selectedOptionIds.put(answer.getQuestion().getId(), answer.getSelectedOption().getId());
        }
        return selectedOptionIds;
    }
}
