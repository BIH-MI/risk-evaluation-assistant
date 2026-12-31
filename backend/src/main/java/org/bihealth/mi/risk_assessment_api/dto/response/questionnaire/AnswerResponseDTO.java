package org.bihealth.mi.risk_assessment_api.dto.response.questionnaire;

import lombok.Data;
import lombok.NoArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Answer;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;

/**
 * One saved answer. It contains the texts as well as the IDs, so that the client does not have to
 * look them up.
 */
@Data
@NoArgsConstructor
public class AnswerResponseDTO {
    private Long id;

    private Long questionId;
    private String questionText;

    private Long selectedOptionId;
    private String selectedOptionText;

    private Double weight;
    private Double score;

    public AnswerResponseDTO(Answer entity) {
        if (entity != null) {
            this.id = entity.getId();

            if (entity.getSelectedOption() != null) {
                this.selectedOptionId = entity.getSelectedOption().getId();
                this.selectedOptionText = entity.getSelectedOption().getText();
                this.score = entity.getSelectedOption().getScore();
            }

            Question q = entity.getQuestion();
            if (q != null) {
                this.questionId = q.getId();
                this.questionText = q.getText();
                this.weight = q.getWeight();
            }
        }
    }
}
