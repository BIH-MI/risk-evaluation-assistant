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
 * One selected answer. It only contains IDs. The question is taken from the configuration version
 * of the assessment, and the option must belong to that question.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AnswerRequestDTO {
    private Long questionId;

    private Long selectedOptionId;

    /**
     * Lists the saved answers of an assessment. A copy submits them again, so that it gets its own
     * records and has to pass the same checks as a new assessment.
     */
    public static List<AnswerRequestDTO> answersOf(BaseAssessment assessment) {
        return assessment.getAnswers().stream()
                .map(answer -> new AnswerRequestDTO(answer.getQuestion().getId(), answer.getSelectedOption().getId()))
                .toList();
    }

    /**
     * Records all submitted answers and checks that no required answer is missing, including those
     * of tabs the user did not open. A saved answer from an earlier edit must not fill a gap in the
     * submission. An option with zero points is an answer like any other.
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
     * <p>The option is only searched among the options of the question, so that a client cannot
     * combine a question with the option of another one.</p>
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
