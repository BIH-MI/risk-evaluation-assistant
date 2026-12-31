package org.bihealth.mi.risk_assessment_api.config;

import org.bihealth.mi.risk_assessment_api.dto.request.scoring.AttributeScoringOptionRequestDTO;
import org.bihealth.mi.risk_assessment_api.dto.request.scoring.AttributeScoringSystemRequestDTO;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringDimension;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystem;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystemVersion;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.scoring.AttributeScoringSystemRepository;
import org.bihealth.mi.risk_assessment_api.service.AttributeScoringSystemService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Creates the default attribute scoring system.
 *
 * <p>Dataset assessments from versions without configurable scoring systems have no reference to
 * one. They were made with the scale of the default system and are linked to it.</p>
 */
@Order(2)
@Component
public class AttributeScoringSystemSeeder implements CommandLineRunner {

    public static final String DEFAULT_SCORING_SYSTEM_NAME = "REA Default Scoring System";
    private static final String LEGACY_DEFAULT_SCORING_SYSTEM_NAME = "REA Default Attribute Scoring System";

    private final AttributeScoringSystemRepository scoringSystemRepository;
    private final AttributeScoringSystemService scoringSystemService;
    private final DatasetAssessmentRepository datasetAssessmentRepository;

    public AttributeScoringSystemSeeder(
            AttributeScoringSystemRepository scoringSystemRepository,
            AttributeScoringSystemService scoringSystemService,
            DatasetAssessmentRepository datasetAssessmentRepository
    ) {
        this.scoringSystemRepository = scoringSystemRepository;
        this.scoringSystemService = scoringSystemService;
        this.datasetAssessmentRepository = datasetAssessmentRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        // The default system is only created once. If it already exists, there only has to be an
        // active default.
        AttributeScoringSystem existingSeedSystem = scoringSystemRepository.findAll().stream()
                .filter(system -> DEFAULT_SCORING_SYSTEM_NAME.equalsIgnoreCase(system.getName())
                        || LEGACY_DEFAULT_SCORING_SYSTEM_NAME.equalsIgnoreCase(system.getName()))
                .findFirst()
                .orElse(null);

        if (existingSeedSystem == null) {
            scoringSystemService.createSystem(defaultRequest(), "admin", true);
        } else {
            if (existingSeedSystem.isActive()) {
                boolean hasDefault = scoringSystemRepository
                        .findFirstByDefaultSystemTrueAndActiveTrueOrderByIdAsc()
                        .isPresent();
                if (!hasDefault) {
                    scoringSystemService.setDefault(existingSeedSystem.getId(), true);
                }
            }
        }

        AttributeScoringSystemVersion defaultVersion = scoringSystemService.getDefaultActiveVersion();
        List<DatasetAssessment> legacyAssessments = datasetAssessmentRepository.findByAttributeScoringSystemIsNull();
        for (DatasetAssessment assessment : legacyAssessments) {
            assessment.setAttributeScoringSystem(defaultVersion.getScoringSystem());
            assessment.setAttributeScoringSystemVersion(defaultVersion);
            assessment.setAttributeIdentifiabilityThreshold(defaultVersion.getDefaultIdentifiabilityThreshold());
            assessment.setAttributeSensitivityThreshold(defaultVersion.getDefaultSensitivityThreshold());
        }
        datasetAssessmentRepository.saveAll(legacyAssessments);
    }

    private AttributeScoringSystemRequestDTO defaultRequest() {
        AttributeScoringSystemRequestDTO dto = new AttributeScoringSystemRequestDTO();
        dto.setName(DEFAULT_SCORING_SYSTEM_NAME);
        dto.setDescription("Legacy REA 1-3 Low/Moderate/High attribute scoring scale.");
        dto.setActive(true);
        dto.setDefaultSystem(true);
        dto.setDefaultIdentifiabilityThreshold(5.0);
        dto.setDefaultSensitivityThreshold(2.0);

        Map<String, List<AttributeScoringOptionRequestDTO>> options = new LinkedHashMap<>();
        for (AttributeScoringDimension dimension : AttributeScoringDimension.values()) {
            // All dimensions use the same scale.
            options.put(dimension.getApiKey(), List.of(
                    new AttributeScoringOptionRequestDTO(null, "Low", 1.0, null, 1),
                    new AttributeScoringOptionRequestDTO(null, "Moderate", 2.0, null, 2),
                    new AttributeScoringOptionRequestDTO(null, "High", 3.0, null, 3)
            ));
        }
        dto.setScoreOptions(options);
        return dto;
    }
}
