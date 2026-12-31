package org.bihealth.mi.risk_assessment_api.model.questionnaire;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;

import java.util.HashMap;
import java.util.Map;

/**
 * One answer option of a question. Its score counts before the question weight is applied.
 */
@Getter
@Setter
@Entity
@Table(name = "question_options")
public class QuestionOption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    @JsonBackReference
    private Question question;

    // Text that is shown if there is no translation.
    @Column(length = 1024, nullable = false)
    private String text;

    // Translations by language code.
    @ElementCollection
    @BatchSize(size = Question.BATCH_SIZE)
    @CollectionTable(name = "question_option_translations", joinColumns = @JoinColumn(name = "option_id"))
    @MapKeyColumn(name = "language_code", length = 10)
    @Column(name = "translated_text", length = 1024)
    private Map<String, String> textTranslations = new HashMap<>();

    // Options of earlier versions have no position and are sorted by ID.
    @Column(name = "display_order", nullable = false, columnDefinition = "integer default -1")
    private int displayOrder = -1;

    @Column(name = "score", nullable = false)
    private double score;

    // True if selecting this option assigns the worst class to the category.
    @JsonProperty("isHighRiskTrigger")
    @Column(name = "is_high_risk_trigger", nullable = false)
    private boolean isHighRiskTrigger;

    // POSITIVE, NEUTRAL, or NEGATIVE. Only used to count the answers for the report.
    @Column(name = "impact", length = 50)
    private String impact;
}
