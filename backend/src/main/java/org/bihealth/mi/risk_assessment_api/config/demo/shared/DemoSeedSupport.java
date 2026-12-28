package org.bihealth.mi.risk_assessment_api.config.demo.shared;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Answer;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;
import org.bihealth.mi.risk_assessment_api.repository.questionnaire.AnswerRepository;
import org.springframework.stereotype.Component;

/**
 * Helpers shared by the seeders of the demo datasets.
 *
 * <p>Demo records are recognized by their name and by the user "user", who owns all
 * of them. Records that already exist are reused, so repeated startups do not
 * create duplicates.</p>
 */
@Component
public class DemoSeedSupport {
    private final AnswerRepository answerRepo;

    public DemoSeedSupport(AnswerRepository answerRepo) {
        this.answerRepo = answerRepo;
    }

    /**
     * Creates one {@link Answer} per question of an assessment.
     *
     * <p>The answers are keyed by fragments of the question text, such as an SPHN
     * question code, and not by position, because JPA does not guarantee the order
     * of collections.</p>
     */
    public void applyAnswers(BaseAssessment assessment, List<Question> questions, Map<String, String> predefinedAnswers) {
        if (assessment.getAnswers() == null) {
            assessment.setAnswers(new ArrayList<>());
        }

        for (Question q : questions) {
            String preferredAnswer = findAnswerForQuestion(q, predefinedAnswers);
            QuestionOption opt = findOption(q, preferredAnswer);

            Answer ans = new Answer(assessment, q, opt);
            ans = answerRepo.save(ans);
            assessment.getAnswers().add(ans);
        }
    }

    /**
     * Fails if a question has no answer, so that changed question texts are noticed
     * instead of silently leading to a wrong classification.
     */
    private String findAnswerForQuestion(Question question, Map<String, String> predefinedAnswers) {
        String questionText = question.getText() == null ? "" : question.getText().toLowerCase(Locale.ROOT);

        return predefinedAnswers.entrySet().stream()
                .filter(entry -> questionText.contains(entry.getKey().toLowerCase(Locale.ROOT)))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "No predefined seed answer for question '" + question.getText() + "'."
                ));
    }

    private QuestionOption findOption(Question q, String preferredText) {
        if (q.getOptions() == null || q.getOptions().isEmpty()) {
            return null;
        }

        String normalizedPreferredText = preferredText == null ? "" : preferredText.trim().toLowerCase(Locale.ROOT);

        return q.getOptions().stream()
                .filter(opt -> opt.getText() != null && opt.getText().trim().equalsIgnoreCase(preferredText))
                .findFirst()
                .or(() -> q.getOptions().stream()
                        .filter(opt -> opt.getText() != null
                                && opt.getText().toLowerCase(Locale.ROOT).contains(normalizedPreferredText))
                        .findFirst())
                .orElseThrow(() -> new IllegalArgumentException(
                        "No option matching '" + preferredText + "' for question '" + q.getText() + "'."
                ));
    }

    public static boolean sameName(String left, String right) {
        return left != null && right != null && left.trim().equalsIgnoreCase(right.trim());
    }

    public static void applyConfiguration(BaseAssessment assessment, Configuration config) {
        ConfigurationVersion version = config.getCurrentVersionEntity()
                .orElseThrow(() -> new IllegalStateException("Configuration has no versions: " + config.getName()));
        assessment.setConfiguration(config);
        assessment.setConfigurationVersion(version);
    }

    public static Optional<DatasetAssessment> existingDatasetAssessment(Dataset dataset, Configuration config) {
        return latestAssessment(dataset.getDatasetAssessments(), config);
    }

    /**
     * Finds the assessment that the examples should use. If there are several, this is the
     * one with the newest configuration version.
     */
    public static <T extends BaseAssessment> Optional<T> latestAssessment(List<T> assessments, Configuration config) {
        return assessments.stream()
                .filter(a -> Objects.equals(a.getConfiguration().getId(), config.getId()))
                .min(Comparator.comparing(DemoSeedSupport::configurationVersionNumber, Comparator.<Integer>reverseOrder())
                        .thenComparing(BaseAssessment::getId, Comparator.nullsLast(Long::compareTo)));
    }

    private static int configurationVersionNumber(BaseAssessment assessment) {
        return assessment.getConfigurationVersion() == null ? 0 : assessment.getConfigurationVersion().getVersionNumber();
    }

    public static Optional<Dataset> findDataset(List<Dataset> datasets, String name, String assessmentName) {
        Optional<Dataset> named = datasets.stream()
                .filter(dataset -> sameName(dataset.getName(), name)).findFirst();
        if (named.isPresent()) return named;
        // Retain a renamed demo dataset when its seeded assessment still identifies it.
        return datasets.stream().filter(dataset -> dataset.getDatasetAssessments().stream()
                .anyMatch(a -> "user".equals(a.getCreatorUsername()) && sameName(a.getName(), assessmentName)))
                .findFirst();
    }

    /**
     * Adds the statistics of a demo dataset. This also completes datasets from earlier
     * versions, which have no statistics or only the number of records. Complete
     * statistics and everything that users entered are left alone.
     */
    public static void addMissingStatistics(Dataset dataset, List<DemoColumn> columns, long recordCount) {
        Map<String, DemoColumn> columnsByName = columns.stream()
                .collect(Collectors.toMap(DemoColumn::name, Function.identity()));

        dataset.getTables().stream()
                .flatMap(table -> table.getAttributes().stream())
                .filter(attribute -> columnsByName.containsKey(attribute.getName()))
                .filter(attribute -> !hasCompleteStatistics(attribute))
                .forEach(attribute -> applyStatistics(
                        attribute, columnsByName.get(attribute.getName()), recordCount));
    }

    private static boolean hasCompleteStatistics(DatasetTableAttribute attribute) {
        return Stream.of(attribute.getRecordCount(), attribute.getMissingCount(),
                        attribute.getDistinctNonMissingValueCount(), attribute.getSingletonNonMissingRecordCount())
                .allMatch(Objects::nonNull);
    }

    private static void applyStatistics(DatasetTableAttribute attribute, DemoColumn column, long recordCount) {
        if (attribute.getMeasurementScale() == null) {
            attribute.setMeasurementScale(column.scale());
        }
        attribute.setRecordCount(recordCount);
        attribute.setMissingCount(column.missingRecords());
        attribute.setDistinctNonMissingValueCount(column.distinctValues());
        attribute.setSingletonNonMissingRecordCount(column.singletonRecords());
    }
}
