package org.bihealth.mi.risk_assessment_api.dto.request.configuration;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;
import java.util.Map;

/**
 * One answer option of a question in a configuration request.
 */
@Data
public class QuestionOptionRequestDTO {
    // Not used; options are not stored with a code.
    private String code;

    // Text that is shown if there is no translation.
    private String text;

    // Translations by language code, e.g. "en" or "de".
    private Map<String, String> textTranslations;

    // Score before the question weight and the normalization are applied.
    @JsonAlias("score")
    private double riskLevel;

    // True if selecting this option assigns the worst class to the category.
    private boolean isHighRiskTrigger;

    // POSITIVE, NEUTRAL, or NEGATIVE. Only used to count the answers for the report.
    private String impact;
}
