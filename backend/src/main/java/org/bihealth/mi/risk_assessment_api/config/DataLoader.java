package org.bihealth.mi.risk_assessment_api.config;

import org.bihealth.mi.risk_assessment_api.config.demo.leoss.LeossDatasetSeeder;
import org.bihealth.mi.risk_assessment_api.config.demo.leoss.LeossAssessmentSeeder;
import org.bihealth.mi.risk_assessment_api.config.demo.cohort.IllustrativeCohortDatasetSeeder;
import org.bihealth.mi.risk_assessment_api.config.demo.cohort.IllustrativeCohortAssessmentSeeder;
import org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoAccountSeeder;
import org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoRecipientSeeder;
import org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoDataSharingActivitySeeder;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.repository.configuration.RiskConfigurationRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Orchestrates optional sample data after the framework and scoring-system seeders.
 *
 * <p>Every seeder reuses records that already exist, so the loader completes older
 * databases and can run on every startup. Examples that were deleted are created
 * again; app.setup.load-sample-data=false prevents this.</p>
 */
@Order(3)
@Component
public class DataLoader implements CommandLineRunner {
    // Demo records are only created on request, so that no installation contains them by mistake.
    @Value("${app.setup.load-sample-data:false}")
    private boolean loadSampleData;

    private final RiskConfigurationRepository configRepo;
    private final DemoAccountSeeder accountSeeder;
    private final LeossDatasetSeeder leossDatasetSeeder;
    private final LeossAssessmentSeeder leossAssessmentSeeder;
    private final IllustrativeCohortDatasetSeeder cohortDatasetSeeder;
    private final IllustrativeCohortAssessmentSeeder cohortAssessmentSeeder;
    private final DemoRecipientSeeder recipientSeeder;
    private final DemoDataSharingActivitySeeder activitySeeder;
    private final TransactionTemplate transactionTemplate;

    public DataLoader(RiskConfigurationRepository configRepo,
                      DemoAccountSeeder accountSeeder,
                      LeossDatasetSeeder leossDatasetSeeder,
                      LeossAssessmentSeeder leossAssessmentSeeder,
                      IllustrativeCohortDatasetSeeder cohortDatasetSeeder,
                      IllustrativeCohortAssessmentSeeder cohortAssessmentSeeder,
                      DemoRecipientSeeder recipientSeeder,
                      DemoDataSharingActivitySeeder activitySeeder,
                      PlatformTransactionManager transactionManager) {
        this.configRepo = configRepo;
        this.accountSeeder = accountSeeder;
        this.leossDatasetSeeder = leossDatasetSeeder;
        this.leossAssessmentSeeder = leossAssessmentSeeder;
        this.cohortDatasetSeeder = cohortDatasetSeeder;
        this.cohortAssessmentSeeder = cohortAssessmentSeeder;
        this.recipientSeeder = recipientSeeder;
        this.activitySeeder = activitySeeder;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public void run(String... args) {
        if (!loadSampleData) return;

        loadSafely("links of the demo accounts", accountSeeder::ensureLinks);
        loadSafely("renaming of the example recipients", recipientSeeder::upgradeLegacyRecipientNames);
        loadSafely("LEOSS examples", this::ensureLeossExamples);
        loadSafely("illustrative cohort examples", this::ensureCohortExamples);
    }

    /**
     * Loads one part of the sample data completely or not at all.
     *
     * <p>The examples answer the bundled questions. An institution may have changed
     * these questions, and optional sample data must not prevent the startup.</p>
     */
    private void loadSafely(String part, Runnable loader) {
        try {
            transactionTemplate.executeWithoutResult(status -> loader.run());
        } catch (RuntimeException e) {
            System.err.println("   ❌ Skipped the " + part + ": " + e.getMessage());
        }
    }

    private void ensureLeossExamples() {
        Configuration elEmam = resolveElEmam();
        Configuration sphn = resolveSphn();
        var dataset = leossDatasetSeeder.ensureDataset();

        activitySeeder.ensureLeossActivities(
                leossAssessmentSeeder.ensureElEmamAssessment(dataset, elEmam),
                leossAssessmentSeeder.ensureSphnAssessment(dataset, sphn),
                recipientSeeder.ensureRecipients(elEmam, sphn));
    }

    private void ensureCohortExamples() {
        Configuration elEmam = resolveElEmam();
        var dataset = cohortDatasetSeeder.ensureDataset();

        activitySeeder.ensureCohortActivities(
                cohortAssessmentSeeder.ensureAssessment(dataset, elEmam),
                recipientSeeder.ensureRecipients(elEmam, resolveSphn()));
    }

    private Configuration resolveElEmam() {
        return resolveConfiguration("El Emam Risk Exposure Model");
    }

    private Configuration resolveSphn() {
        return resolveConfiguration("SPHN Risk Assessment Framework (v2.1.2)");
    }

    private Configuration resolveConfiguration(String name) {
        return configRepo.findAll().stream().filter(config -> name.equals(config.getName()))
                .findFirst().orElseThrow(() -> new IllegalStateException("Configuration not found: " + name));
    }
}
