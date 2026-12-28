package org.bihealth.mi.risk_assessment_api.config.demo.cohort;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.bihealth.mi.risk_assessment_api.config.AttributeScoringSystemSeeder;
import org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetTableAssessmentAttribute;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.scoring.AttributeScoringSystemVersion;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetTableAssessmentAttributeRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.dataset.DatasetTableAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.service.AttributeScoringSystemService;
import org.springframework.stereotype.Component;
import static java.util.Map.entry;
import static org.bihealth.mi.risk_assessment_api.config.demo.cohort.IllustrativeCohortDatasetSeeder.PARTICIPANT_ID;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.applyConfiguration;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.existingDatasetAssessment;

/**
 * Creates the El Emam assessment of the fictional epidemiological cohort.
 *
 * <p>The sensitive health data lead to a high impact, so this example shows
 * stricter requirements than the LEOSS example.</p>
 */
@Component
public class IllustrativeCohortAssessmentSeeder {
    static final String ASSESSMENT_NAME = "Illustrative Cohort Assessment (El Emam)";
    private static final String ASSESSMENT_DESCRIPTION =
            "Dataset impact and attribute-level assessment for a fictional epidemiological cohort.";

    /**
     * REA marks an attribute as a quasi-identifier when replicability + availability +
     * distinguishability is greater than this value. 6 therefore selects the
     * attributes scored 7 or 8. The scoring default of 5 would also select weight,
     * waist, BMI, alcohol, smoking and employment.
     */
    private static final double IDENTIFIABILITY_THRESHOLD = 6.0;

    /** 3 is the highest score, so this example marks no attribute as sensitive. */
    private static final double SENSITIVITY_THRESHOLD = 3.0;

    private record AttributeScores(String name, Double replicability, Double availability,
                                   Double distinguishability, Double sensitivity) {}

    /**
     * Illustrative expert scores from 1 (low) to 3 (high). REA does not calculate them from
     * the statistics of the dataset. The participant ID is a direct identifier and has none.
     */
    private static final List<AttributeScores> ATTRIBUTE_SCORES = List.of(
            new AttributeScores(PARTICIPANT_ID, null, null, null, null),
            new AttributeScores("sex", 3.0, 3.0, 1.0, 1.0),
            new AttributeScores("age_at_baseline", 3.0, 3.0, 2.0, 2.0),
            new AttributeScores("region_of_residence", 2.0, 3.0, 2.0, 1.0),
            new AttributeScores("country_of_birth", 3.0, 2.0, 2.0, 2.0),
            new AttributeScores("marital_status", 2.0, 2.0, 1.0, 1.0),
            new AttributeScores("education_level", 3.0, 2.0, 2.0, 1.0),
            new AttributeScores("employment_status", 2.0, 2.0, 2.0, 2.0),
            new AttributeScores("household_size", 2.0, 2.0, 1.0, 1.0),
            new AttributeScores("height_cm", 3.0, 2.0, 2.0, 1.0),
            new AttributeScores("weight_kg", 2.0, 2.0, 2.0, 2.0),
            new AttributeScores("body_mass_index", 2.0, 2.0, 2.0, 2.0),
            new AttributeScores("waist_circumference_cm", 2.0, 2.0, 2.0, 2.0),
            new AttributeScores("systolic_blood_pressure", 1.0, 1.0, 2.0, 2.0),
            new AttributeScores("diastolic_blood_pressure", 1.0, 1.0, 2.0, 2.0),
            new AttributeScores("smoking_status", 2.0, 2.0, 2.0, 2.0),
            new AttributeScores("alcohol_intake_g_per_day", 1.0, 2.0, 3.0, 3.0),
            new AttributeScores("physical_activity_hours_per_week", 1.0, 1.0, 2.0, 1.0),
            new AttributeScores("sleep_duration_hours", 1.0, 1.0, 1.0, 1.0),
            new AttributeScores("self_rated_health", 1.0, 1.0, 1.0, 2.0),
            new AttributeScores("energy_intake_kcal_per_day", 1.0, 1.0, 3.0, 1.0),
            new AttributeScores("fruit_intake_g_per_day", 1.0, 1.0, 3.0, 1.0),
            new AttributeScores("vegetable_intake_g_per_day", 1.0, 1.0, 3.0, 1.0),
            new AttributeScores("whole_grain_intake_g_per_day", 1.0, 1.0, 3.0, 1.0),
            new AttributeScores("family_history_of_diabetes", 3.0, 1.0, 1.0, 3.0),
            new AttributeScores("antihypertensive_medication", 2.0, 1.0, 1.0, 3.0),
            new AttributeScores("total_cholesterol_mmol_per_l", 1.0, 1.0, 3.0, 2.0),
            new AttributeScores("hba1c_percent", 1.0, 1.0, 2.0, 3.0),
            new AttributeScores("follow_up_time_years", 1.0, 1.0, 2.0, 1.0),
            new AttributeScores("incident_diabetes", 2.0, 1.0, 1.0, 3.0),
            new AttributeScores("age_at_diabetes_diagnosis", 3.0, 1.0, 3.0, 2.0),
            new AttributeScores("incident_cancer", 2.0, 1.0, 1.0, 3.0),
            new AttributeScores("age_at_cancer_diagnosis", 3.0, 1.0, 3.0, 2.0)
    );

    private final DatasetAssessmentRepository assessmentRepo;
    private final DatasetTableAssessmentRepository tableAssessmentRepo;
    private final DatasetTableAssessmentAttributeRepository tableAssessmentAttributeRepo;
    private final AttributeScoringSystemService attributeScoringSystemService;
    private final DemoSeedSupport support;

    public IllustrativeCohortAssessmentSeeder(DatasetAssessmentRepository assessmentRepo,
                                              DatasetTableAssessmentRepository tableAssessmentRepo,
                                              DatasetTableAssessmentAttributeRepository tableAssessmentAttributeRepo,
                                              AttributeScoringSystemService attributeScoringSystemService,
                                              DemoSeedSupport support) {
        this.assessmentRepo = assessmentRepo;
        this.tableAssessmentRepo = tableAssessmentRepo;
        this.tableAssessmentAttributeRepo = tableAssessmentAttributeRepo;
        this.attributeScoringSystemService = attributeScoringSystemService;
        this.support = support;
    }

    public DatasetAssessment ensureAssessment(Dataset dataset, Configuration config) {
        Optional<DatasetAssessment> existing = existingDatasetAssessment(dataset, config);
        if (existing.isPresent()) return existing.get();
        DatasetAssessment assessment = new DatasetAssessment();
        assessment.setCreatorUsername("user");
        assessment.setName(ASSESSMENT_NAME);
        assessment.setDescription(ASSESSMENT_DESCRIPTION);
        assessment.setDataset(dataset);
        applyConfiguration(assessment, config);
        // Select the named REA scale even if a user has changed the global default.
        Long scoringId = attributeScoringSystemService.listSystems(true, true).stream()
                .filter(system -> AttributeScoringSystemSeeder.DEFAULT_SCORING_SYSTEM_NAME.equals(system.getName()))
                .map(system -> system.getId()).findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "REA Default Scoring System is required for the illustrative cohort."));
        AttributeScoringSystemVersion scoringVersion = attributeScoringSystemService.getSelectedActiveVersion(scoringId, null);
        assessment.setAttributeScoringSystem(scoringVersion.getScoringSystem());
        assessment.setAttributeScoringSystemVersion(scoringVersion);
        assessment.setAttributeIdentifiabilityThreshold(IDENTIFIABILITY_THRESHOLD);
        assessment.setAttributeSensitivityThreshold(SENSITIVITY_THRESHOLD);
        assessment = assessmentRepo.save(assessment);
        List<Question> questions = config.getQuestions().stream()
                .filter(q -> q.getCategory() != null && "DATASET_ASSESSMENT".equals(q.getCategory().getAssessmentPhase()))
                .sorted(Comparator.comparing(Question::getId, Comparator.nullsLast(Long::compareTo))).toList();
        // N/A marks governance/consent conditions that cannot be established
        // from the dataset itself and must not be guessed in this example.
        support.applyAnswers(assessment, questions, Map.ofEntries(
                entry("potential injury", "yes"),
                entry("conditions that were established", "n/a"),
                entry("sensitive context", "yes"),
                entry("compiled or obtained under guarantees", "n/a"),
                entry("highly detailed", "yes"),
                entry("unsolicited or given freely", "no"),
                entry("foreign laws", "no"),
                entry("commitment or promise not to disclose", "n/a"),
                entry("database is large", "yes"),
                entry("highly sensitive personal nature", "yes"),
                entry("caveat stating", "n/a")));
        applyAttributeScores(dataset, assessment);
        dataset.getDatasetAssessments().add(assessment);
        return assessmentRepo.save(assessment);
    }

    private void applyAttributeScores(Dataset dataset, DatasetAssessment assessment) {
        DatasetTable table = dataset.getTables().stream().filter(t -> "Participants".equals(t.getName()))
                .findFirst().orElseThrow(() -> new IllegalStateException(
                        "The Participants table of the illustrative cohort is missing"));
        DatasetTableAssessment tableAssessment = new DatasetTableAssessment();
        tableAssessment.setDatasetAssessment(assessment);
        tableAssessment.setTable(table);
        tableAssessment = tableAssessmentRepo.save(tableAssessment);
        assessment.getTableAssessments().add(tableAssessment);
        for (DatasetTableAttribute attribute : table.getAttributes()) {
            AttributeScores scores = ATTRIBUTE_SCORES.stream().filter(s -> s.name().equals(attribute.getName()))
                    .findFirst().orElseThrow(() -> new IllegalStateException(
                            "Unexpected attribute of the illustrative cohort: " + attribute.getName()));
            DatasetTableAssessmentAttribute assessedAttribute = new DatasetTableAssessmentAttribute();
            assessedAttribute.setAssessment(tableAssessment);
            assessedAttribute.setAttribute(attribute);
            assessedAttribute.setDirectIdentifier(PARTICIPANT_ID.equals(scores.name()));
            // As in assessments created by users, excluded columns are not scored.
            if (!attribute.isExcluded()) {
                assessedAttribute.setReplicability(scores.replicability());
                assessedAttribute.setAvailability(scores.availability());
                assessedAttribute.setDistinguishability(scores.distinguishability());
                assessedAttribute.setSensitivity(scores.sensitivity());
            }
            tableAssessmentAttributeRepo.save(assessedAttribute);
            tableAssessment.getAttributes().add(assessedAttribute);
        }
    }
}
