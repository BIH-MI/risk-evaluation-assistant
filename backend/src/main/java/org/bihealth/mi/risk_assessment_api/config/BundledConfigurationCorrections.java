package org.bihealth.mi.risk_assessment_api.config;

import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static java.util.Map.entry;

/**
 * Corrections of the bundled configurations for databases that still contain the
 * superseded content. New databases receive the corrected files.
 *
 * <p>Only superseded content is replaced. Scores, weights and texts that an institution
 * has changed stay as they are.</p>
 */
final class BundledConfigurationCorrections {

    /**
     * Rating of an answer to one of the reversed Impact questions. Their triggers are not
     * corrected, but they show whether an institution changed the answer.
     */
    private record AnswerRating(double score, String impact, boolean highRiskTrigger) {
    }

    private record WeightCorrection(double superseded, double original) {
    }

    /** Superseded and corrected rating of an SPHN answer. No corrected answer is a trigger. */
    private record RatingCorrection(
            String questionIdentifier,
            String answer,
            double supersededScore,
            boolean supersededTrigger,
            double correctedScore
    ) {
    }

    // The Impact score rises with the invasion of privacy that a disclosure would cause.
    // It is lower if the recipient's purpose fits the conditions of the collection, if such
    // disclosures were announced, or if little confidentiality was expected. "Yes" therefore
    // has the lowest score and "No" the highest. They were bundled the other way around.
    //
    // For the last question, this direction is described by El Emam. For the first two, it
    // is a methodological decision of REA, which has not been validated empirically.
    private static final Set<String> REVERSED_IMPACT_QUESTIONS = Set.of(
            "The conditions that were established at the time the information was first collected "
                    + "are consistent with the intended purpose of the recipient",
            "There is a caveat stating that information can be disclosed in a manner consistent "
                    + "with the original purpose for its collection",
            "The information was unsolicited or given freely or voluntarily with little "
                    + "expectation of it being maintained in total confidence");

    private static final Map<String, AnswerRating> SUPERSEDED_RATINGS = Map.of(
            "Yes", new AnswerRating(10.0, "NEGATIVE", false),
            "N/A", new AnswerRating(3.0, "NEUTRAL", false),
            "No", new AnswerRating(0.0, "POSITIVE", false));

    private static final Map<String, AnswerRating> CORRECTED_RATINGS = Map.of(
            "Yes", new AnswerRating(0.0, "POSITIVE", false),
            "N/A", new AnswerRating(3.0, "NEUTRAL", false),
            "No", new AnswerRating(10.0, "NEGATIVE", false));

    // Superseded texts and their corrections in English and German, by question. The sample
    // identifier in D-05 is a slip of the SPHN template itself; in D-03, the same text is
    // right. In D-06, the German "Daten" reads as "data" instead of "dates".
    private static final Map<String, Map<String, String>> CORRECTED_TEXTS = Map.of(
            "There is no public access to areas where computers holding the data will be", Map.ofEntries(
                    entry("There is no public access to areas where computers holding the data will be",
                            "Areas with computers holding the data are closed to the public"),
                    entry("Es gibt keinen öffentlichen Zugang zu Bereichen, in denen sich die datenhaltenden Computer befinden",
                            "Die Bereiche, in denen sich die Computer mit den Daten befinden, sind für die Öffentlichkeit gesperrt")),
            "[D-05] Lab report identifier", Map.ofEntries(
                    entry("Original values are kept (hospital internal sample identifier)",
                            "Original values are kept (hospital internal lab report identifier)"),
                    entry("Originalwerte werden beibehalten (krankenhausinterner Probenidentifikator)",
                            "Originalwerte werden beibehalten (krankenhausinterner Laborberichtidentifikator)")),
            "[D-06] Dates in the patient record (dates of birth and death excluded)", Map.ofEntries(
                    entry("[D-06] Daten in der Patientenakte (Geburts- und Sterbedaten ausgeschlossen)",
                            "[D-06] Datumsangaben in der Patientenakte (Geburts- und Sterbedaten ausgeschlossen)"),
                    entry("Daten werden unterdrückt, durch ein Ersatzdatum ersetzt oder im Projekt nicht verwendet",
                            "Datumsangaben werden unterdrückt, durch ein Ersatzdatum ersetzt oder im Projekt nicht verwendet"),
                    entry("Daten werden um eine zufällige Anzahl von Tagen innerhalb von +/- 365 Tagen verschoben",
                            "Datumsangaben werden um eine zufällige Anzahl von Tagen innerhalb von +/- 365 Tagen verschoben"),
                    entry("Daten werden um eine zufällige Anzahl von Tagen innerhalb von +/- 90 Tagen verschoben",
                            "Datumsangaben werden um eine zufällige Anzahl von Tagen innerhalb von +/- 90 Tagen verschoben"),
                    entry("Daten werden um eine zufällige Anzahl von Tagen innerhalb von +/- 30 Tagen verschoben",
                            "Datumsangaben werden um eine zufällige Anzahl von Tagen innerhalb von +/- 30 Tagen verschoben"),
                    entry("Daten werden um eine zufällige Anzahl von Tagen innerhalb von +/- 7 Tagen verschoben",
                            "Datumsangaben werden um eine zufällige Anzahl von Tagen innerhalb von +/- 7 Tagen verschoben"),
                    entry("Originaldaten werden beibehalten",
                            "Ursprüngliche Datumsangaben werden beibehalten")));

    private static final Set<String> SUPERSEDED_SPHN_DESCRIPTIONS = Set.of(
            "Complete SPHN framework utilizing dynamic nested options and standardized to the new IPC "
                    + "probability methodology.",
            "Questions and answer options from the SPHN risk assessment template v2.1.2. Scores, weights, "
                    + "additional high-risk answers, classification boundaries, attack probabilities and risk "
                    + "thresholds were adapted or added for REA.");

    // The SPHN template only offers "Yes" and "No" here and expects "No" from projects without
    // an external provider. In CIT-10, "No" is a high-risk answer of REA, so these projects
    // were rated like projects whose provider has no agreement. REA therefore adds "Not
    // applicable". It has no points, because the lack of a provider is not a safeguard.
    private static final Set<String> EXTERNAL_PROVIDER_QUESTIONS = Set.of(
            "[CIT-09] If external, does the Management System of the provider's Information Security "
                    + "has been audited and certified (e.g., ISO 27001)?",
            "[CIT-10] If external, is there a legal processing agreement with the external provider "
                    + "of the infrastructure?");

    private static final String NOT_APPLICABLE = "Not applicable";

    // 28 of the 40 SPHN questions were bundled with other weights than in the template v2.1.2.
    // No reason is documented for the differences, so the original weights are restored.
    private static final Map<String, WeightCorrection> SPHN_WEIGHT_CORRECTIONS = Map.ofEntries(
            entry("[C-01]", new WeightCorrection(5, 2)),
            entry("[C-03]", new WeightCorrection(1, 2)),
            entry("[C-04]", new WeightCorrection(1, 2)),
            entry("[C-06]", new WeightCorrection(5, 3)),
            entry("[C-07]", new WeightCorrection(10, 3)),
            entry("[D-01]", new WeightCorrection(10, 2)),
            entry("[D-02]", new WeightCorrection(5, 1)),
            entry("[D-03]", new WeightCorrection(3, 1)),
            entry("[D-04]", new WeightCorrection(3, 1)),
            entry("[D-05]", new WeightCorrection(3, 2)),
            entry("[D-06]", new WeightCorrection(5, 3)),
            entry("[D-07]", new WeightCorrection(5, 6)),
            entry("[D-08]", new WeightCorrection(5, 6)),
            entry("[D-09]", new WeightCorrection(3, 4)),
            entry("[D-10]", new WeightCorrection(1, 2)),
            entry("[D-11]", new WeightCorrection(5, 3)),
            entry("[D-12]", new WeightCorrection(1, 2)),
            entry("[D-13]", new WeightCorrection(1, 2)),
            entry("[M-02]", new WeightCorrection(10, 5)),
            entry("[G-01]", new WeightCorrection(10, 3)),
            entry("[CIT-01]", new WeightCorrection(10, 4)),
            entry("[CIT-02]", new WeightCorrection(10, 4)),
            entry("[CIT-03]", new WeightCorrection(3, 4)),
            entry("[CIT-04]", new WeightCorrection(3, 4)),
            entry("[CIT-05]", new WeightCorrection(3, 4)),
            entry("[CIT-06]", new WeightCorrection(10, 6)),
            entry("[CIT-07]", new WeightCorrection(10, 7)),
            entry("[CIT-09]", new WeightCorrection(5, 10)));

    // In the SPHN template, an answer either has a risk level or is marked as high-risk. For
    // Impact and Likelihood, REA gives 0, 1, 3, 5 and 5 points for the levels 0 to 4. The answers
    // below have a level, but all except the one in D-10 were also bundled as triggers. A single
    // one of them then decided the class of the whole category, whatever the other answers were.
    private static final List<RatingCorrection> SPHN_RATING_CORRECTIONS = List.of(
            // Levels 3 and 4: the points stay, only the trigger is removed.
            new RatingCorrection("[C-03]", "1.000 to 5.000 patients", 5, true, 5),
            new RatingCorrection("[C-03]", "> 5.000 patients", 5, true, 5),
            new RatingCorrection("[C-04]", "100 to 1000 datapoints", 5, true, 5),
            new RatingCorrection("[C-04]", "> 1000 datapoints", 5, true, 5),
            new RatingCorrection("[C-06]", "Project staff affiliated to the hospital WITH access to the "
                    + "Electronic Health Records (EHR)", 5, true, 5),
            new RatingCorrection("[D-06]", "Dates are shifted by a random number of days within +/- 30 days",
                    5, true, 5),
            new RatingCorrection("[D-06]", "Dates are shifted by a random number of days within +/- 7 days",
                    5, true, 5),
            new RatingCorrection("[D-06]", "Original dates are kept", 5, true, 5),
            new RatingCorrection("[D-07]", "Only the year and month of the original date of birth are kept",
                    5, true, 5),
            new RatingCorrection("[D-07]", "Full original date of birth is kept (dd/mm/yyyy)", 5, true, 5),
            new RatingCorrection("[D-08]", "Only the year and month of the original date of death are kept",
                    5, true, 5),
            new RatingCorrection("[D-08]", "Full original date of death is kept (dd/mm/yyyy)", 5, true, 5),
            new RatingCorrection("[D-09]", "Original age is kept", 5, true, 5),
            new RatingCorrection("[D-11]", "Location is generalized to the city level (pop > 20,000)", 5, true, 5),
            new RatingCorrection("[D-11]", "Location is generalized to the zip level (pop > 20,000)", 5, true, 5),
            // Level 1 in C-05 and D-10, level 2 in O-01: they had more points than their level gives.
            new RatingCorrection("[C-05]", "Yes", 5, true, 1),
            new RatingCorrection("[D-10]", "Original profession is kept, but replaced by a random profession "
                    + "for identifying ones", 3, false, 1),
            new RatingCorrection("[O-01]", "Additional quasi-identifiers exist and original values are kept",
                    5, true, 3));

    // Explanation of the source for versions that still have the superseded weights.
    private static final String RATIONALE_FOR_SUPERSEDED_WEIGHTS = "The questions and answer options follow the "
            + "SPHN template. Answer scores, most question weights, additional high-risk answers, classification "
            + "boundaries, attack probabilities, and risk thresholds are specific to REA.";

    private BundledConfigurationCorrections() {
    }

    /**
     * Corrects the superseded content of a draft. Corrections that a stored version already
     * contains are left out, because an administrator may have changed them on purpose.
     *
     * @param draft unsaved copy of the published version
     * @param storedVersions all versions of the configuration
     * @param bundled content of the corrected file
     * @return false if there was nothing to correct
     */
    static boolean correct(
            ConfigurationVersion draft,
            List<ConfigurationVersion> storedVersions,
            Configuration bundled
    ) {
        boolean corrected = false;
        if (storedVersions.stream().noneMatch(BundledConfigurationCorrections::hasCorrectedTexts)) {
            corrected = correctScoresAndTexts(draft);
        }
        if (storedVersions.stream().noneMatch(BundledConfigurationCorrections::hasNotApplicableAnswer)) {
            corrected |= addNotApplicableAnswers(draft);
        }
        if (storedVersions.stream().noneMatch(BundledConfigurationCorrections::hasOriginalWeight)) {
            corrected |= restoreOriginalWeights(draft);
        }
        if (storedVersions.stream().noneMatch(BundledConfigurationCorrections::hasCorrectedSphnRating)) {
            corrected |= correctSphnRatings(draft);
        }
        if (corrected) {
            updateSourceInformation(draft, bundled);
        }
        return corrected;
    }

    /**
     * Returns the provenance for a published version that was stored without it. The
     * explanation in the bundled file says that the weights follow the template. A version
     * that still has superseded weights therefore receives a different explanation.
     */
    static ConfigurationProvenance provenanceFor(ConfigurationVersion version, Configuration bundled) {
        ConfigurationProvenance provenance = bundled.getProvenance();
        if (version.getQuestions().stream().noneMatch(BundledConfigurationCorrections::hasSupersededWeight)) {
            return provenance;
        }
        return new ConfigurationProvenance(
                provenance.getFrameworkName(),
                provenance.getFrameworkEdition(),
                provenance.getSourceReference(),
                provenance.getSourceUrl(),
                provenance.getOrigin(),
                RATIONALE_FOR_SUPERSEDED_WEIGHTS);
    }

    /** Returns the current text of a bundled question, also for a superseded text. */
    static String currentQuestionText(String text) {
        return CORRECTED_TEXTS.getOrDefault(text, Map.of()).getOrDefault(text, text);
    }

    /**
     * Tells whether a version contains corrected texts. This is also the case if an
     * administrator kept them but rejected the corrected scores.
     */
    private static boolean hasCorrectedTexts(ConfigurationVersion version) {
        return version.getQuestions().stream()
                .flatMap(BundledConfigurationCorrections::textsOf)
                .anyMatch(BundledConfigurationCorrections::isCorrectedText);
    }

    private static boolean correctScoresAndTexts(ConfigurationVersion draft) {
        boolean corrected = false;
        for (Question question : draft.getQuestions()) {
            corrected |= correctRatings(question);
            corrected |= correctTexts(question);
        }
        return corrected;
    }

    private static boolean correctRatings(Question question) {
        if (!REVERSED_IMPACT_QUESTIONS.contains(question.getText())
                || !SUPERSEDED_RATINGS.equals(ratingsOf(question))) {
            return false;
        }

        for (QuestionOption option : question.getOptions()) {
            AnswerRating rating = CORRECTED_RATINGS.get(option.getText());
            option.setScore(rating.score());
            option.setImpact(rating.impact());
        }
        return true;
    }

    private static Map<String, AnswerRating> ratingsOf(Question question) {
        return question.getOptions().stream().collect(Collectors.toMap(
                QuestionOption::getText,
                option -> new AnswerRating(option.getScore(), option.getImpact(), option.isHighRiskTrigger()),
                (first, duplicate) -> first));
    }

    private static boolean correctTexts(Question question) {
        return replaceTexts(question, CORRECTED_TEXTS.getOrDefault(question.getText(), Map.of()));
    }

    /**
     * Replaces texts of a question and its options in all languages. Texts without a
     * replacement, such as those that an institution has changed, stay as they are.
     *
     * @param replacements new texts by the texts that they replace
     * @return false if the question contains none of the texts to replace
     */
    static boolean replaceTexts(Question question, Map<String, String> replacements) {
        if (textsOf(question).noneMatch(replacements::containsKey)) {
            return false;
        }

        question.setText(replacements.getOrDefault(question.getText(), question.getText()));
        question.getTextTranslations().replaceAll((language, text) -> replacements.getOrDefault(text, text));
        for (QuestionOption option : question.getOptions()) {
            option.setText(replacements.getOrDefault(option.getText(), option.getText()));
            option.getTextTranslations().replaceAll((language, text) -> replacements.getOrDefault(text, text));
        }
        return true;
    }

    private static boolean isCorrectedText(String text) {
        return CORRECTED_TEXTS.values().stream().anyMatch(corrections -> corrections.containsValue(text));
    }

    /** Returns the texts of a question and its options in all languages. */
    static Stream<String> textsOf(Question question) {
        Stream<String> optionTexts = question.getOptions().stream()
                .flatMap(option -> withTranslations(option.getText(), option.getTextTranslations()));
        return Stream.concat(withTranslations(question.getText(), question.getTextTranslations()), optionTexts);
    }

    private static Stream<String> withTranslations(String text, Map<String, String> translations) {
        return Stream.concat(Stream.of(text), translations.values().stream());
    }

    private static boolean hasNotApplicableAnswer(ConfigurationVersion version) {
        return version.getQuestions().stream()
                .filter(question -> EXTERNAL_PROVIDER_QUESTIONS.contains(question.getText()))
                .anyMatch(question -> answerTextsOf(question).contains(NOT_APPLICABLE));
    }

    /**
     * Adds the answer without changing "Yes" and "No". Questions with other answers of an
     * institution are left out.
     */
    private static boolean addNotApplicableAnswers(ConfigurationVersion draft) {
        List<Question> questions = draft.getQuestions().stream()
                .filter(question -> EXTERNAL_PROVIDER_QUESTIONS.contains(question.getText()))
                .filter(question -> answerTextsOf(question).equals(Set.of("Yes", "No")))
                .toList();
        questions.forEach(BundledConfigurationCorrections::addNotApplicableAnswer);
        return !questions.isEmpty();
    }

    private static void addNotApplicableAnswer(Question question) {
        QuestionOption answer = new QuestionOption();
        answer.setText(NOT_APPLICABLE);
        answer.getTextTranslations().put("de", "Nicht zutreffend");
        answer.setScore(0.0);
        answer.setImpact("NEUTRAL");
        question.addOption(answer);

        if (question.getExplanation() == null) {
            question.setExplanation("Select \"Not applicable\" if no external infrastructure provider is involved.");
            question.getExplanationTranslations().putIfAbsent("de", "Wählen Sie „Nicht zutreffend“, "
                    + "wenn kein externer Infrastrukturanbieter beteiligt ist.");
        }
    }

    private static Set<String> answerTextsOf(Question question) {
        return question.getOptions().stream().map(QuestionOption::getText).collect(Collectors.toSet());
    }

    /**
     * Tells whether a version contains one of the original weights. The earlier bundled
     * files contained none of them. One is enough, because an administrator may have
     * rejected the others.
     */
    private static boolean hasOriginalWeight(ConfigurationVersion version) {
        return version.getQuestions().stream().anyMatch(question -> {
            WeightCorrection correction = SPHN_WEIGHT_CORRECTIONS.get(identifierOf(question));
            return correction != null && question.getWeight() == correction.original();
        });
    }

    private static boolean hasSupersededWeight(Question question) {
        WeightCorrection correction = SPHN_WEIGHT_CORRECTIONS.get(identifierOf(question));
        return correction != null && question.getWeight() == correction.superseded();
    }

    private static boolean restoreOriginalWeights(ConfigurationVersion draft) {
        List<Question> questions = draft.getQuestions().stream()
                .filter(BundledConfigurationCorrections::hasSupersededWeight)
                .toList();
        questions.forEach(question ->
                question.setWeight(SPHN_WEIGHT_CORRECTIONS.get(identifierOf(question)).original()));
        return !questions.isEmpty();
    }

    /**
     * Tells whether a version contains one of the corrected SPHN ratings. The earlier bundled
     * files contained none of them. As with the weights, one is enough.
     */
    private static boolean hasCorrectedSphnRating(ConfigurationVersion version) {
        return SPHN_RATING_CORRECTIONS.stream().anyMatch(correction -> answersFor(correction, version)
                .anyMatch(answer -> answer.getScore() == correction.correctedScore() && !answer.isHighRiskTrigger()));
    }

    /** Leaves out answers whose points or trigger were changed by an institution. */
    private static boolean correctSphnRatings(ConfigurationVersion draft) {
        boolean corrected = false;
        for (RatingCorrection correction : SPHN_RATING_CORRECTIONS) {
            List<QuestionOption> answers = answersFor(correction, draft)
                    .filter(answer -> answer.getScore() == correction.supersededScore()
                            && answer.isHighRiskTrigger() == correction.supersededTrigger())
                    .toList();
            for (QuestionOption answer : answers) {
                answer.setScore(correction.correctedScore());
                answer.setHighRiskTrigger(false);
            }
            corrected |= !answers.isEmpty();
        }
        return corrected;
    }

    /** Finds an answer by its question and its English text, because its position may differ. */
    private static Stream<QuestionOption> answersFor(RatingCorrection correction, ConfigurationVersion version) {
        return version.getQuestions().stream()
                .filter(question -> identifierOf(question).equals(correction.questionIdentifier()))
                .flatMap(question -> question.getOptions().stream())
                .filter(answer -> answer.getText().equals(correction.answer()));
    }

    /**
     * Returns the SPHN identifier at the start of a question, such as "[C-01]", or an empty
     * text. It still identifies a question whose position or wording was changed.
     */
    static String identifierOf(Question question) {
        String text = question.getText();
        return text.substring(0, text.indexOf(']') + 1);
    }

    /** Adapts the description and the explanation of the source to the corrected content. */
    private static void updateSourceInformation(ConfigurationVersion draft, Configuration bundled) {
        String description = draft.getDescription();
        if (description != null && SUPERSEDED_SPHN_DESCRIPTIONS.contains(description)) {
            draft.setDescription(bundled.getDescription());
        }

        // Versions without provenance use a different risk model than the bundled file, so
        // its explanation would not be true for them.
        if (draft.getProvenance() != null) {
            draft.getProvenance().setOrigin(bundled.getProvenance().getOrigin());
            draft.getProvenance().setModificationRationale(bundled.getProvenance().getModificationRationale());
        }
    }
}
