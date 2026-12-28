package org.bihealth.mi.risk_assessment_api.config.demo.cohort;

import java.util.List;
import org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoColumn;
import org.bihealth.mi.risk_assessment_api.enums.DataType;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTableAttribute;
import org.bihealth.mi.risk_assessment_api.repository.dataset.DatasetRepository;
import org.bihealth.mi.risk_assessment_api.repository.dataset.DatasetTableRepository;
import org.springframework.stereotype.Component;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.addMissingStatistics;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.findDataset;

/**
 * Creates the demo dataset of a fictional epidemiological cohort.
 *
 * <p>The cohort does not exist. Its variables are common in epidemiological studies, and
 * all counts were chosen for this example. They must never be replaced by counts from a
 * real study, because the source code of REA is public.</p>
 *
 * <p>Example datasets that earlier versions created under another name stay unchanged in
 * existing databases.</p>
 */
@Component
public class IllustrativeCohortDatasetSeeder {
    private static final String DATASET_NAME = "Illustrative Epidemiological Cohort";
    private static final String DATASET_DESCRIPTION =
            "This demonstration dataset represents a fictional epidemiological cohort of 25,000 participants. " +
                    "All descriptive statistics are illustrative and do not originate from individual-level research data.";

    /** The only direct identifier. It is excluded from the shared dataset. */
    static final String PARTICIPANT_ID = "participant_id";

    private static final long PARTICIPANT_COUNT = 25_000;

    /**
     * Columns in display order. The three numbers are the participants without a value,
     * the different values, and the values that occur only once.
     *
     * <p>The numbers follow from simple assumptions:</p>
     * <ul>
     *   <li>The participants are 20 to 79 years old, which gives 60 different ages.</li>
     *   <li>Rounding limits the different values of a measurement. Weight in steps of
     *       0.1 kg has many different values, height in whole centimeters has few.</li>
     *   <li>Participants who skipped the examination, a questionnaire, the blood sample or
     *       the follow-up have no value in any of its columns. In the other groups, single
     *       answers are missing.</li>
     *   <li>An age at diagnosis exists only for participants who developed the disease:
     *       1,500 with diabetes and 1,250 with cancer.</li>
     * </ul>
     */
    private static final List<DemoColumn> COLUMNS = List.of(
            new DemoColumn(PARTICIPANT_ID, DataType.INTEGER, MeasurementScale.NOMINAL, 0, PARTICIPANT_COUNT, PARTICIPANT_COUNT),

            // Personal characteristics
            new DemoColumn("sex", DataType.STRING, MeasurementScale.NOMINAL, 0, 2, 0),
            new DemoColumn("age_at_baseline", DataType.INTEGER, MeasurementScale.RATIO, 0, 60, 0),
            new DemoColumn("region_of_residence", DataType.STRING, MeasurementScale.NOMINAL, 125, 40, 0),
            new DemoColumn("country_of_birth", DataType.STRING, MeasurementScale.NOMINAL, 250, 70, 15),
            new DemoColumn("marital_status", DataType.STRING, MeasurementScale.NOMINAL, 250, 5, 0),
            new DemoColumn("education_level", DataType.STRING, MeasurementScale.ORDINAL, 375, 5, 0),
            new DemoColumn("employment_status", DataType.STRING, MeasurementScale.NOMINAL, 500, 6, 0),
            new DemoColumn("household_size", DataType.INTEGER, MeasurementScale.RATIO, 500, 12, 1),

            // Physical examination
            new DemoColumn("height_cm", DataType.INTEGER, MeasurementScale.RATIO, 250, 65, 4),
            new DemoColumn("weight_kg", DataType.DECIMAL, MeasurementScale.RATIO, 250, 950, 115),
            new DemoColumn("body_mass_index", DataType.DECIMAL, MeasurementScale.RATIO, 250, 310, 25),
            new DemoColumn("waist_circumference_cm", DataType.DECIMAL, MeasurementScale.RATIO, 250, 200, 15),
            new DemoColumn("systolic_blood_pressure", DataType.INTEGER, MeasurementScale.RATIO, 250, 125, 10),
            new DemoColumn("diastolic_blood_pressure", DataType.INTEGER, MeasurementScale.RATIO, 250, 80, 5),

            // Lifestyle questionnaire
            new DemoColumn("smoking_status", DataType.STRING, MeasurementScale.NOMINAL, 750, 3, 0),
            new DemoColumn("alcohol_intake_g_per_day", DataType.DECIMAL, MeasurementScale.RATIO, 750, 920, 280),
            new DemoColumn("physical_activity_hours_per_week", DataType.DECIMAL, MeasurementScale.RATIO, 750, 95, 15),
            new DemoColumn("sleep_duration_hours", DataType.DECIMAL, MeasurementScale.RATIO, 750, 19, 1),
            new DemoColumn("self_rated_health", DataType.INTEGER, MeasurementScale.ORDINAL, 750, 5, 0),

            // Diet questionnaire
            new DemoColumn("energy_intake_kcal_per_day", DataType.INTEGER, MeasurementScale.RATIO, 1_250, 3_000, 540),
            new DemoColumn("fruit_intake_g_per_day", DataType.INTEGER, MeasurementScale.RATIO, 1_250, 900, 190),
            new DemoColumn("vegetable_intake_g_per_day", DataType.INTEGER, MeasurementScale.RATIO, 1_250, 750, 130),
            new DemoColumn("whole_grain_intake_g_per_day", DataType.INTEGER, MeasurementScale.RATIO, 1_250, 410, 80),

            // Medical history
            new DemoColumn("family_history_of_diabetes", DataType.BOOLEAN, MeasurementScale.NOMINAL, 1_000, 2, 0),
            new DemoColumn("antihypertensive_medication", DataType.BOOLEAN, MeasurementScale.NOMINAL, 500, 2, 0),

            // Blood sample
            new DemoColumn("total_cholesterol_mmol_per_l", DataType.DECIMAL, MeasurementScale.RATIO, 2_500, 630, 65),
            new DemoColumn("hba1c_percent", DataType.DECIMAL, MeasurementScale.RATIO, 2_500, 78, 8),

            // Follow-up
            new DemoColumn("follow_up_time_years", DataType.DECIMAL, MeasurementScale.RATIO, 500, 120, 0),
            new DemoColumn("incident_diabetes", DataType.BOOLEAN, MeasurementScale.NOMINAL, 500, 2, 0),
            new DemoColumn("age_at_diabetes_diagnosis", DataType.INTEGER, MeasurementScale.RATIO, 23_500, 62, 5),
            new DemoColumn("incident_cancer", DataType.BOOLEAN, MeasurementScale.NOMINAL, 500, 2, 0),
            new DemoColumn("age_at_cancer_diagnosis", DataType.INTEGER, MeasurementScale.RATIO, 23_750, 60, 4)
    );

    private final DatasetRepository datasetRepo;
    private final DatasetTableRepository tableRepo;

    public IllustrativeCohortDatasetSeeder(DatasetRepository datasetRepo, DatasetTableRepository tableRepo) {
        this.datasetRepo = datasetRepo;
        this.tableRepo = tableRepo;
    }

    public Dataset ensureDataset() {
        Dataset dataset = findDataset(datasetRepo.findByCreatorUsername("user"),
                DATASET_NAME, IllustrativeCohortAssessmentSeeder.ASSESSMENT_NAME)
                .orElseGet(this::createDataset);
        addMissingStatistics(dataset, COLUMNS, PARTICIPANT_COUNT);
        return dataset;
    }

    private Dataset createDataset() {
        Dataset dataset = new Dataset();
        dataset.setCreatorUsername("user");
        dataset.setName(DATASET_NAME);
        dataset.setDescription(DATASET_DESCRIPTION);
        dataset = datasetRepo.save(dataset);
        DatasetTable table = new DatasetTable("Participants", dataset);
        table.setCreatorUsername("user");
        for (DemoColumn column : COLUMNS) {
            DatasetTableAttribute attribute = new DatasetTableAttribute(table, column.name(), column.type());
            attribute.setExcluded(PARTICIPANT_ID.equals(column.name()));
            table.getAttributes().add(attribute);
        }
        tableRepo.save(table);
        dataset.getTables().add(table);
        return datasetRepo.save(dataset);
    }
}
