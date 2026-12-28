package org.bihealth.mi.risk_assessment_api.service;

import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.configuration.RiskConfigurationUpdateRequest;
import org.bihealth.mi.risk_assessment_api.dto.response.report.RiskOutcomesResponseDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.report.RiskOutcomesResponseDTO.ImpactOutcomes;
import org.bihealth.mi.risk_assessment_api.dto.response.report.RiskOutcomesResponseDTO.Outcome;
import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskBand;
import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.bihealth.mi.risk_assessment_api.utils.RiskComputationService;
import org.bihealth.mi.risk_assessment_api.utils.RiskComputationService.AnonymizationThreshold;
import org.bihealth.mi.risk_assessment_api.utils.RiskComputationService.ParameterLookup;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Predicate;

import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.*;

/**
 * Lists the recommendations that a configuration can produce, so that
 * administrators see the effect of its parameters before saving them.
 *
 * <p>The values come from the same calculation engine as assessment results. They
 * cover all theoretical combinations of classifications; whether questionnaire
 * answers can lead to each of them is not examined.</p>
 *
 * <p>Only non-public releases are covered. For public and semi-public releases
 * P_attack is always 1.0, so the recommended threshold equals T of the impact
 * class.</p>
 */
@Service
@RequiredArgsConstructor
public class RiskOutcomeService {

    private final RiskComputationService riskComputationService;
    private final ConfigurationService configurationService;

    /**
     * Evaluates a (possibly unsaved) configuration for every combination of impact,
     * controls, and likelihood bands. The number of bands follows the configuration.
     */
    @Transactional(readOnly = true)
    public RiskOutcomesResponseDTO previewOutcomes(RiskConfigurationUpdateRequest request) {
        ConfigurationVersion version = configurationService.toUnsavedVersion(request);

        RiskCategory impact = findCategory(version,
                category -> IMPACT_CATEGORY.equals(normalizeKey(category.getCode())));
        RiskCategory controls = findCategory(version,
                category -> isInPhase(category, RECIPIENT_PHASE) && isProtective(category));
        RiskCategory likelihood = findCategory(version,
                category -> isInPhase(category, RECIPIENT_PHASE) && !isProtective(category));

        List<String> controlsBands = new ArrayList<>(bandLabels(controls));
        Collections.reverse(controlsBands);
        List<String> likelihoodBands = bandLabels(likelihood);

        List<ImpactOutcomes> impacts = new ArrayList<>();
        for (String impactBand : bandLabels(impact)) {
            ParameterLookup threshold = riskComputationService.lookUpThreshold(version, impactBand);
            List<Outcome> outcomes = new ArrayList<>();
            for (String controlsBand : controlsBands) {
                for (String likelihoodBand : likelihoodBands) {
                    ParameterLookup attackProbability = riskComputationService.lookUpAttackProbability(version,
                            Map.of(controls.getCode(), controlsBand, likelihood.getCode(), likelihoodBand));
                    outcomes.add(toOutcome(controlsBand, likelihoodBand, threshold, attackProbability));
                }
            }
            impacts.add(new ImpactOutcomes(impactBand, threshold.getValue(), outcomes));
        }

        return new RiskOutcomesResponseDTO(controlsBands, likelihoodBands, impacts);
    }

    private Outcome toOutcome(
            String controlsBand,
            String likelihoodBand,
            ParameterLookup threshold,
            ParameterLookup attackProbability
    ) {
        Outcome outcome = new Outcome();
        outcome.setControlsBand(controlsBand);
        outcome.setLikelihoodBand(likelihoodBand);
        outcome.setAttackProbability(attackProbability.getValue());
        outcome.setProblem(threshold.getProblem() != null ? threshold.getProblem() : attackProbability.getProblem());

        if (outcome.getProblem() == null) {
            AnonymizationThreshold result = riskComputationService.calculateAnonymizationThreshold(
                    threshold.getValue(), attackProbability.getValue());
            outcome.setAnonymizationThreshold(result.getValue().doubleValue());
            outcome.setEquivalentK(result.getEquivalentK());
        }
        return outcome;
    }

    private RiskCategory findCategory(ConfigurationVersion version, Predicate<RiskCategory> condition) {
        return version.getRiskCategories().stream().filter(condition).findFirst().orElse(null);
    }

    private List<String> bandLabels(RiskCategory category) {
        return sortedBands(category).stream().map(RiskBand::getLabel).filter(Objects::nonNull).toList();
    }
}
