package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import lombok.Data;
import java.util.List;
import java.util.Map;

/**
 * One question in a configuration request. The score of the selected option is multiplied by the
 * question weight and added to the score of the category.
 */
@Data
public class QuestionRequestDTO {
    // Not used; every save creates new questions.
    private Long id;

    // Code of the category that the question belongs to.
    private String categoryCode;

    // Text that is shown if there is no translation.
    private String text;

    // Translations by language code.
    private Map<String, String> textTranslations;

    // Help text shown to explain why the question matters.
    private String explanation;
    private Map<String, String> explanationTranslations;

    // An assessment can only be saved when all required questions are answered.
    private boolean isRequired = true;

    // Code of the option that the question depends on. Questions with such a code are optional.
    private String dependsOnOptionCode;

    private double weight;

    private List<QuestionOptionRequestDTO> options;
}
