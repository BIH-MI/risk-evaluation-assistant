package org.bihealth.mi.risk_assessment_api.config;

import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationProvenance;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.QuestionOption;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.ToDoubleFunction;
import java.util.stream.Stream;

import static org.bihealth.mi.risk_assessment_api.config.BundledConfigurationCorrections.identifierOf;
import static org.bihealth.mi.risk_assessment_api.config.BundledConfigurationCorrections.replaceTexts;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.normalizeKey;

/**
 * Revised policy for the bundled SPHN configuration: complete wording of five questions,
 * other points for the infrastructure in CIT-08 and a higher boundary for HIGH Controls.
 *
 * <p>Fresh installations publish the revised JSON directly. These replacements describe
 * the transition from the previous bundle for existing installations only. They are
 * applied to a copy for administrator review, never to an assessment's version.</p>
 *
 * <p>Only bundled content is replaced. Texts, points and boundaries that an institution has
 * changed stay as they are.</p>
 */
final class SphnConfigurationRevision {

    private record ScoreChange(double bundled, double revised) {
    }

    // Bundled texts that leave out a part of the SPHN template v2.1.2, and their complete
    // wording in English and German, by question. Without the missing parts, an agreement
    // that allows disclosure only with equivalent safeguards would be a "No" in CIT-02, for
    // example, although the template expects a "Yes".
    private static final Map<String, Map<String, String>> COMPLETE_TEXTS = Map.of(
            "[CIT-02]", Map.of(
                    "[CIT-02] Does the legal agreement forbid the recipient(s) from disclosing the data to third "
                            + "parties?",
                    "[CIT-02] Does the legal agreement between the data provider(s) and the data recipient(s) forbid "
                            + "the recipient(s) from disclosing the data to third parties, or allow it only with "
                            + "measures equivalent to those contractually agreed between the data provider and the "
                            + "data recipient?",
                    "[CIT-02] Verbietet die rechtliche Vereinbarung dem/den Empfänger(n), die Daten an Dritte "
                            + "weiterzugeben?",
                    "[CIT-02] Verbietet die rechtliche Vereinbarung zwischen dem/den Datenanbieter(n) und dem/den "
                            + "Datenempfänger(n) die Weitergabe der Daten an Dritte oder erlaubt sie diese nur mit "
                            + "Maßnahmen, die den vertraglich zwischen Datenanbieter und Datenempfänger "
                            + "vereinbarten gleichwertig sind?"),
            "[CIT-06]", Map.of(
                    "[CIT-06] Are the recipient's staff members personally bound by a duty of confidentiality?",
                    "[CIT-06] Are the recipient's staff members personally bound by a duty of confidentiality "
                            + "(e.g. confidentiality agreement, access policy imposing a duty of confidentiality, "
                            + "personal legal obligation of confidentiality)?",
                    "[CIT-06] Sind die Mitarbeiter des Empfängers persönlich an eine Schweigepflicht gebunden?",
                    "[CIT-06] Sind die Mitarbeiter des Empfängers persönlich an eine Schweigepflicht gebunden "
                            + "(z. B. durch eine Vertraulichkeitsvereinbarung, eine Zugriffsrichtlinie, die zur "
                            + "Vertraulichkeit verpflichtet, oder eine persönliche gesetzliche Schweigepflicht)?"),
            "[CIT-08]", Map.of(
                    "[CIT-08] Where does the project data will be stored and processed?",
                    "[CIT-08] Where will the project data be stored and processed (select the worst answer that "
                            + "applies)?",
                    "[CIT-08] Wo werden die Projektdaten gespeichert und verarbeitet?",
                    "[CIT-08] Wo werden die Projektdaten gespeichert und verarbeitet (wählen Sie die ungünstigste "
                            + "zutreffende Antwort)?",
                    "On an external IT infrastructure that complies with BioMedIT Information Security Policy",
                    "On an external IT infrastructure that complies with BioMedIT Information Security Policy or "
                            + "similar policies (e.g., BioMedIT network)",
                    "Auf einer externen IT-Infrastruktur, die der BioMedIT-Informationssicherheitsrichtlinie "
                            + "entspricht",
                    "Auf einer externen IT-Infrastruktur, die der BioMedIT-Informationssicherheitsrichtlinie oder "
                            + "ähnlichen Richtlinien entspricht (z. B. BioMedIT-Netzwerk)",
                    "On an external IT infrastructure that DOES NOT comply with BioMedIT Information Security Policy "
                            + "(e.g., public cloud)",
                    "On an external IT infrastructure that DOES NOT comply with BioMedIT Information Security Policy "
                            + "or similar policies (e.g., public cloud)",
                    "Auf einer externen IT-Infrastruktur, die NICHT der BioMedIT-Informationssicherheitsrichtlinie "
                            + "entspricht (z. B. Public Cloud)",
                    "Auf einer externen IT-Infrastruktur, die NICHT der BioMedIT-Informationssicherheitsrichtlinie "
                            + "oder ähnlichen Richtlinien entspricht (z. B. Public Cloud)"),
            "[D-01]", Map.of(
                    "Original values of one or more direct identifiers are kept",
                    "Original values of one or more direct identifiers are kept (if this rule is selected, the data "
                            + "set is not considered de-identified)",
                    "Originalwerte eines oder mehrerer direkter Identifikatoren werden beibehalten",
                    "Originalwerte eines oder mehrerer direkter Identifikatoren werden beibehalten (wird diese Regel "
                            + "gewählt, gilt der Datensatz nicht als de-identifiziert)"),
            "[D-02]", Map.of(
                    "Identifiers are replaced by pseudonyms and the mapping table is securely stored by the data "
                            + "provider and not accessible by the research team",
                    "Identifiers are replaced by pseudonyms (project specific patient identifier) and the mapping "
                            + "table is securely stored by the data provider and not accessible by the research team",
                    "Identifikatoren werden durch Pseudonyme ersetzt und die Zuordnungstabelle wird vom Datenanbieter "
                            + "sicher aufbewahrt und ist für das Forschungsteam nicht zugänglich",
                    "Identifikatoren werden durch Pseudonyme ersetzt (projektspezifischer Patientenidentifikator) und "
                            + "die Zuordnungstabelle wird vom Datenanbieter sicher aufbewahrt und ist für das "
                            + "Forschungsteam nicht zugänglich",
                    "Original values are kept (hospital internal patient identifier)",
                    "Original values are kept (hospital internal patient identifier) (if this rule is selected, the "
                            + "data set is not considered de-identified)",
                    "Originalwerte werden beibehalten (krankenhausinterner Patientenidentifikator)",
                    "Originalwerte werden beibehalten (krankenhausinterner Patientenidentifikator) (wird diese Regel "
                            + "gewählt, gilt der Datensatz nicht als de-identifiziert)"));

    private static final String INFRASTRUCTURE_QUESTION = "[CIT-08]";

    // Scores of CIT-08 by the bundled answer texts. The SPHN template rates a hospital's own
    // infrastructure with the risk level -2, a compliant external one with -1 and computers
    // that the hospital IT only controls with 0. The revision gives 10 points per level. This
    // is also what a "Yes" receives in the other Controls questions, where it has the level
    // -1. The template itself has no such points, so the mapping is an adaptation of REA.
    //
    // The two other answers have no level. They stay high-risk answers without points.
    private static final Map<String, ScoreChange> INFRASTRUCTURE_SCORES = Map.of(
            "On the hospital IT infrastructure of the data recipient", new ScoreChange(10, 20),
            "On computer(s) controlled by the hospital IT department of the data recipient", new ScoreChange(8, 0),
            "On an external IT infrastructure that complies with BioMedIT Information Security Policy",
            new ScoreChange(10, 10));

    // Lowest normalized score in percent with which Controls are HIGH. The revised value is a
    // policy decision of REA; neither SPHN nor the IPC specifies such a boundary.
    private static final double PREVIOUS_HIGH_BOUNDARY = 30.0;
    private static final double REVISED_HIGH_BOUNDARY = 67.0;

    private static final String SCORES_EXPLANATION =
            "The scores in CIT-08 are an REA mapping of the risk levels in the SPHN template.";
    private static final String BOUNDARY_EXPLANATION =
            "The boundary for HIGH Controls is a policy decision of REA and not part of the SPHN template.";

    private SphnConfigurationRevision() {
    }

    /**
     * Applies the revision to a draft. It is left out if a stored version already contains a
     * part of it, because an administrator may have rejected or changed the rest on purpose.
     *
     * @param draft unsaved copy of the published version
     * @param storedVersions all versions of the configuration
     * @return false if there was nothing to change
     */
    static boolean apply(ConfigurationVersion draft, List<ConfigurationVersion> storedVersions) {
        // The El Emam configuration has the same boundary, but it is not revised.
        boolean isSphn = infrastructureAnswers(draft).findAny().isPresent();
        if (!isSphn || storedVersions.stream().anyMatch(SphnConfigurationRevision::isIncludedIn)) {
            return false;
        }

        // The scores come first, because their answers are found by the bundled texts.
        boolean revised = reviseInfrastructureScores(draft);
        revised |= completeTexts(draft);
        revised |= raiseHighBoundary(draft);
        return revised;
    }

    private static boolean isIncludedIn(ConfigurationVersion version) {
        return version.getQuestions().stream().anyMatch(SphnConfigurationRevision::hasCompleteText)
                || hasInfrastructureScores(version, ScoreChange::revised)
                || hasHighBoundary(version, REVISED_HIGH_BOUNDARY);
    }

    private static boolean hasCompleteText(Question question) {
        return BundledConfigurationCorrections.textsOf(question).anyMatch(textsFor(question)::containsValue);
    }

    private static boolean completeTexts(ConfigurationVersion draft) {
        boolean completed = false;
        for (Question question : draft.getQuestions()) {
            completed |= replaceTexts(question, textsFor(question));
        }
        return completed;
    }

    private static Map<String, String> textsFor(Question question) {
        return COMPLETE_TEXTS.getOrDefault(identifierOf(question), Map.of());
    }

    static String currentQuestionText(Question question) {
        return textsFor(question).getOrDefault(question.getText(), question.getText());
    }

    /** Leaves the question out if an institution has changed one of the scores. */
    private static boolean reviseInfrastructureScores(ConfigurationVersion draft) {
        if (!hasInfrastructureScores(draft, ScoreChange::bundled)) {
            return false;
        }
        infrastructureAnswers(draft)
                .filter(answer -> INFRASTRUCTURE_SCORES.containsKey(answer.getText()))
                .forEach(answer -> answer.setScore(INFRASTRUCTURE_SCORES.get(answer.getText()).revised()));
        explain(draft, SCORES_EXPLANATION);
        return true;
    }

    private static boolean hasInfrastructureScores(
            ConfigurationVersion version,
            ToDoubleFunction<ScoreChange> expectedScore
    ) {
        List<QuestionOption> answers = infrastructureAnswers(version)
                .filter(answer -> INFRASTRUCTURE_SCORES.containsKey(answer.getText()))
                .toList();
        return answers.size() == INFRASTRUCTURE_SCORES.size() && answers.stream().allMatch(answer ->
                answer.getScore() == expectedScore.applyAsDouble(INFRASTRUCTURE_SCORES.get(answer.getText())));
    }

    private static Stream<QuestionOption> infrastructureAnswers(ConfigurationVersion version) {
        return version.getQuestions().stream()
                .filter(question -> identifierOf(question).equals(INFRASTRUCTURE_QUESTION))
                .flatMap(question -> question.getOptions().stream());
    }

    /**
     * Moves the boundary between MEDIUM and HIGH. Both bands receive the same value, so no
     * score is left without a class. A score of exactly this value is HIGH, because the lower
     * end belongs to a band.
     */
    private static boolean raiseHighBoundary(ConfigurationVersion draft) {
        if (!hasHighBoundary(draft, PREVIOUS_HIGH_BOUNDARY)) {
            return false;
        }
        controlsBand(draft, "MEDIUM").ifPresent(band -> band.setRangeMaximum(REVISED_HIGH_BOUNDARY));
        controlsBand(draft, "HIGH").ifPresent(band -> band.setRangeMinimum(REVISED_HIGH_BOUNDARY));
        explain(draft, BOUNDARY_EXPLANATION);
        return true;
    }

    private static boolean hasHighBoundary(ConfigurationVersion version, double boundary) {
        return controlsBand(version, "MEDIUM").filter(band -> band.getRangeMaximum() == boundary).isPresent()
                && controlsBand(version, "HIGH").filter(band -> band.getRangeMinimum() == boundary).isPresent();
    }

    private static Optional<RiskBand> controlsBand(ConfigurationVersion version, String label) {
        return version.getRiskCategories().stream()
                .filter(category -> normalizeKey(category.getCode()).equals("CONTROLS"))
                .flatMap(category -> category.getRiskBands().stream())
                .filter(band -> normalizeKey(band.getLabel()).equals(label))
                .findFirst();
    }

    /**
     * Adds a sentence to the explanation of the source. The existing explanation is kept,
     * because an institution may have written it.
     */
    private static void explain(ConfigurationVersion draft, String sentence) {
        ConfigurationProvenance provenance = draft.getProvenance();
        if (provenance == null) {
            return;
        }
        String explanation = provenance.getModificationRationale();
        provenance.setModificationRationale(explanation == null ? sentence : explanation + " " + sentence);
    }
}
