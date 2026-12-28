package org.bihealth.mi.risk_assessment_api.dto.request.questionnaire;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;
import org.bihealth.mi.risk_assessment_api.utils.RiskModelRules;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Request DTO for one selected questionnaire answer.
 *
 * <p>The DTO carries IDs only. The question is resolved from the configuration
 * version of the assessment, and the selected option is verified to belong to that
 * question.</p>
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AnswerRequestDTO {
    // Question being answered.
    private Long questionId;

    // Option selected for that question.
    private Long selectedOptionId;

    /**
     * Check the submitted questionnaire, including tabs the user did not visit.
     * A saved answer from an earlier edit must not fill a gap in the submission.
     * An explicit zero-point option counts just like any other selection.
     */
    public static void applyAllTo(BaseAssessment assessment, String phase, List<AnswerRequestDTO> answers) {
        Set<Long> answeredQuestionIds = new HashSet<>();
        if (answers != null) {
            for (AnswerRequestDTO answer : answers) {
                if (answer == null || answer.questionId == null || answer.selectedOptionId == null) {
                    throw new IllegalArgumentException("An answer must specify a question and an option.");
                }
                answer.applyTo(assessment, phase);
                answeredQuestionIds.add(answer.questionId);
            }
        }
        if (RiskModelRules.hasUnansweredRequiredQuestions(assessment.getConfigurationVersion(), phase, answeredQuestionIds)) {
            throw new IllegalArgumentException("Answer all required questions before saving the assessment.");
        }
    }

    /**
     * Records this answer in an assessment.
     *
     * <p>The option lookup is deliberately constrained to the resolved question
     * so a client cannot pair a question with an option from another question.</p>
     */
    private void applyTo(BaseAssessment assessment, String phase) {
        Question question = assessment.getConfigurationVersion().getQuestions().stream()
                .filter(candidate -> candidate.getId().equals(questionId))
                .filter(candidate -> RiskModelRules.isInPhase(candidate.getCategory(), phase))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Question does not belong to this assessment's questionnaire: " + questionId));

        QuestionOption selectedOption = question.getOptions().stream()
                .filter(candidate -> candidate.getId().equals(selectedOptionId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid option ID: " + selectedOptionId + " for question: " + questionId));

        assessment.recordAnswer(question, selectedOption);
    }
}
