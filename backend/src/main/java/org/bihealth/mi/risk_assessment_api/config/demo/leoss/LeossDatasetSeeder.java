package org.bihealth.mi.risk_assessment_api.config.demo.leoss;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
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
 * Creates the LEOSS demo dataset with its schema and aggregate statistics. It
 * contains no patient data.
 */
@Component
public class LeossDatasetSeeder {
    private final DatasetRepository datasetRepo;
    private final DatasetTableRepository tableRepo;

    public LeossDatasetSeeder(DatasetRepository datasetRepo, DatasetTableRepository tableRepo) {
        this.datasetRepo = datasetRepo;
        this.tableRepo = tableRepo;
    }

    private static final String LEOSS_DATASET_NAME = "LEOSS Public Use File";

    // Counts of LEOSS_dataset_v3. It has no empty cells, so no value counts as missing:
    // "n/a" (the patient did not reach the phase), "None" and "unknown/missing" are
    // answers. Attributes with such answers are texts; the Boolean attributes only
    // contain "yes" and "no". The order is the display order of the attributes.
    private static final long LEOSS_RECORD_COUNT = 10_020;
    private static final List<DemoColumn> LEOSS_COLUMNS = List.of(
            new DemoColumn("insurance_number", DataType.STRING, MeasurementScale.NOMINAL, 0, 10_020, 10_020),
            new DemoColumn("age_at_diagnosis", DataType.INTEGER, MeasurementScale.RATIO, 0, 98, 2),
            new DemoColumn("gender", DataType.STRING, MeasurementScale.NOMINAL, 0, 2, 0),
            new DemoColumn("date_of_diagnosis", DataType.DATETIME, MeasurementScale.INTERVAL, 0, 503, 16),
            new DemoColumn("uncomplicated_phase", DataType.BOOLEAN, MeasurementScale.NOMINAL, 0, 2, 0),
            new DemoColumn("complicated_phase", DataType.BOOLEAN, MeasurementScale.NOMINAL, 0, 2, 0),
            new DemoColumn("critical_phase", DataType.BOOLEAN, MeasurementScale.NOMINAL, 0, 2, 0),
            new DemoColumn("recovery_phase", DataType.BOOLEAN, MeasurementScale.NOMINAL, 0, 2, 0),
            new DemoColumn("vasopressors_in_complicated_phase", DataType.STRING, MeasurementScale.NOMINAL, 0, 7, 0),
            new DemoColumn("vasopressors_in_critical_phase", DataType.STRING, MeasurementScale.NOMINAL, 0, 7, 0),
            new DemoColumn("invasive_ventilation_in_critical_phase", DataType.STRING, MeasurementScale.NOMINAL, 0, 4, 0),
            new DemoColumn("superinfection_uncomplicated_phase", DataType.STRING, MeasurementScale.NOMINAL, 0, 6, 0),
            new DemoColumn("superinfection_complicated_phase", DataType.STRING, MeasurementScale.NOMINAL, 0, 6, 0),
            new DemoColumn("superinfection_critical_phase", DataType.STRING, MeasurementScale.NOMINAL, 0, 6, 0),
            new DemoColumn("symptoms_in_recovery_phase", DataType.STRING, MeasurementScale.NOMINAL, 0, 4, 0),
            new DemoColumn("last_known_patient_status", DataType.STRING, MeasurementScale.NOMINAL, 0, 5, 0)
    );

    public Dataset ensureDataset() {
        Dataset dataset = findDataset(datasetRepo.findByCreatorUsername("user"),
                LEOSS_DATASET_NAME, LeossAssessmentSeeder.EL_EMAM_ASSESSMENT_NAME)
                .orElseGet(this::createLeossDataset);
        addMissingStatistics(dataset, LEOSS_COLUMNS, LEOSS_RECORD_COUNT);
        return dataset;
    }

    private Dataset createLeossDataset() {
        Dataset leoss = new Dataset();
        leoss.setCreatorUsername("user");
        leoss.setName(LEOSS_DATASET_NAME);
        leoss.setDescription("Lean European Open Survey on SARS-CoV-2-Infected Patients (anonymized PUF)");
        leoss.setSharedUsernames(new HashSet<>(Set.of("anna.mueller", "max.mustermann", "sophie.becker")));
        leoss = datasetRepo.save(leoss);

        DatasetTable patients = new DatasetTable();
        patients.setName("Patients");
        patients.setCreatorUsername("user");
        patients.setDataset(leoss);
        for (DemoColumn column : LEOSS_COLUMNS) {
            patients.getAttributes().add(new DatasetTableAttribute(patients, column.name(), column.type()));
        }

        tableRepo.save(patients);
        leoss.getTables().add(patients);

        return datasetRepo.save(leoss);
    }
}
