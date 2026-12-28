package org.bihealth.mi.risk_assessment_api.utils;

import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.IMPACT_CATEGORY;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.RECIPIENT_PHASE;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.isInPhase;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.normalizeKey;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.sortedBands;

/**
 * Checks before a configuration is published that no part of it is missing.
 *
 * <p>A configuration is complete if users can answer every question and if every
 * possible classification leads to a recommendation. Otherwise assessments made with it
 * would remain without a result.</p>
 *
 * <p>Invalid values are not examined here, because {@link RiskModelValidator} already
 * rejects them in drafts. Whether weights, scores, and thresholds are appropriate is a
 * methodological decision and not examined either.</p>
 */
@Component
@RequiredArgsConstructor
public class ConfigurationCompletenessValidator {

    private final RiskComputationService riskComputationService;

    /**
     * @throws IllegalArgumentException with a message for the user if a part is missing
     */
    public void requireComplete(ConfigurationVersion version) {
        if (version.getMinimumEquivalenceClassSize() == null) {
            throw new IllegalArgumentException("A minimum equivalence class size is required.");
        }
        version.getRiskCategories().forEach(category -> requireBandsAndQuestions(category, version));
        version.getQuestions().forEach(this::requireTextAndOptions);
        requireThresholds(version);
        requireAttackProbabilities(version);
    }

    private void requireBandsAndQuestions(RiskCategory category, ConfigurationVersion version) {
        if (sortedBands(category).isEmpty()) {
            throw new IllegalArgumentException("The category '" + category.getCode() + "' needs risk bands.");
        }

        String code = normalizeKey(category.getCode());
        boolean hasQuestions = version.getQuestions().stream()
                .anyMatch(question -> code.equals(normalizeKey(question.getCategoryCode())));
        if (!hasQuestions) {
            throw new IllegalArgumentException("The category '" + category.getCode() + "' needs questions.");
        }
    }

    private void requireTextAndOptions(Question question) {
        if (question.getText().isBlank()) {
            throw new IllegalArgumentException("Every question needs a text.");
        }
        if (question.getOptions().isEmpty()) {
            throw new IllegalArgumentException("The question '" + question.getText() + "' needs answer options.");
        }
        if (question.getOptions().stream().anyMatch(option -> option.getText().isBlank())) {
            throw new IllegalArgumentException("Every answer option of the question '" + question.getText()
                    + "' needs a text.");
        }
    }

    /** The impact classification selects the overall risk threshold. */
    private void requireThresholds(ConfigurationVersion version) {
        List<RiskBand> impactBands = version.getRiskCategories().stream()
                .filter(category -> IMPACT_CATEGORY.equals(normalizeKey(category.getCode())))
                .flatMap(category -> sortedBands(category).stream())
                .toList();
        if (impactBands.isEmpty()) {
            throw new IllegalArgumentException("The category '" + IMPACT_CATEGORY + "' is missing.");
        }

        for (RiskBand band : impactBands) {
            if (riskComputationService.lookUpThreshold(version, band.getLabel()).getProblem() != null) {
                throw new IllegalArgumentException("The overall risk threshold for '" + band.getLabel()
                        + "' is missing.");
            }
        }
    }

    /**
     * Uses the lookup of the risk calculation, so that a row which applies to several
     * classifications is accepted here as well.
     */
    private void requireAttackProbabilities(ConfigurationVersion version) {
        for (Map<String, String> classification : recipientClassifications(version)) {
            if (riskComputationService.lookUpAttackProbability(version, classification).getProblem() != null) {
                throw new IllegalArgumentException("The attack probability for " + classification + " is missing.");
            }
        }
    }

    /**
     * Returns every combination of bands that a recipient can be classified with, e.g.
     * {CONTROLS=LOW, LIKELIHOOD=HIGH}. Each recipient category multiplies the number of
     * combinations by the number of its bands.
     */
    private List<Map<String, String>> recipientClassifications(ConfigurationVersion version) {
        List<Map<String, String>> classifications = List.of(Map.of());
        for (RiskCategory category : version.getRiskCategories()) {
            if (!isInPhase(category, RECIPIENT_PHASE)) {
                continue;
            }

            List<Map<String, String>> extended = new ArrayList<>();
            for (Map<String, String> classification : classifications) {
                for (RiskBand band : sortedBands(category)) {
                    Map<String, String> withBand = new TreeMap<>(classification);
                    withBand.put(category.getCode(), band.getLabel());
                    extended.add(withBand);
                }
            }
            classifications = extended;
        }
        return classifications;
    }
}
