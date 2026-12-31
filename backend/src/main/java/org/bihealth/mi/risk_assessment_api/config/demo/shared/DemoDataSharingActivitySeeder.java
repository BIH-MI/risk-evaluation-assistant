package org.bihealth.mi.risk_assessment_api.config.demo.shared;

import java.util.Objects;
import java.util.Set;
import org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoRecipientSeeder.DemoRecipients;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.repository.activity.DataSharingActivityRepository;
import org.bihealth.mi.risk_assessment_api.service.RiskService;
import org.springframework.stereotype.Component;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoRecipientSeeder.ACADEMIC_RECIPIENT;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoRecipientSeeder.COMMERCIAL_RECIPIENT;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoRecipientSeeder.PUBLIC_RECIPIENT;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.sameName;

/**
 * Creates the demo activities, which combine each demo dataset with the academic,
 * commercial, and public recipient.
 *
 * <p>The recipient assessments of the public examples document the scenario only.
 * They do not affect the calculated risk.</p>
 */
@Component
public class DemoDataSharingActivitySeeder {
    private final DataSharingActivityRepository dataSharingActivityRepository;
    private final RiskService riskService;

    public DemoDataSharingActivitySeeder(DataSharingActivityRepository dataSharingActivityRepository,
                                         RiskService riskService) {
        this.dataSharingActivityRepository = dataSharingActivityRepository;
        this.riskService = riskService;
    }

    public void ensureLeossActivities(DatasetAssessment elEmam, DatasetAssessment sphn, DemoRecipients recipients) {
        ensureActivity("LEOSS / " + ACADEMIC_RECIPIENT + " (SPHN)",
                "Sharing COVID-19 tabular data with a trusted university lab. " +
                        "Evaluated under the strict SPHN framework.",
                ReleaseModel.NON_PUBLIC, sphn, recipients.academicSphn(), Set.of("anna.mueller"));
        ensureActivity("LEOSS / " + ACADEMIC_RECIPIENT + " (El Emam)",
                "Controlled academic research scenario evaluated under El Emam; " +
                        "safeguards are scenario assumptions.",
                ReleaseModel.NON_PUBLIC, elEmam, recipients.academicElEmam(), Set.of());

        ensureActivity("LEOSS / " + PUBLIC_RECIPIENT + " (El Emam)",
                "Unrestricted release scenario evaluated under El Emam, without recipient-specific " +
                        "safeguards or an assumption that every recipient is malicious.",
                ReleaseModel.PUBLIC, elEmam, recipients.publicElEmam(), Set.of());
        ensureActivity("LEOSS / " + PUBLIC_RECIPIENT + " (SPHN)",
                "Evaluating a totally open data release against the strict clinical IT and contextual " +
                        "standards of the SPHN framework.",
                ReleaseModel.PUBLIC, sphn, recipients.publicSphn(), Set.of());

        ensureActivity("LEOSS / " + COMMERCIAL_RECIPIENT + " (El Emam)",
                "Controlled commercial research scenario evaluated under El Emam, with strong safeguards, " +
                        "technical capability, resources and potential commercial value.",
                ReleaseModel.NON_PUBLIC, elEmam, recipients.commercialElEmam(),
                Set.of("max.mustermann", "sophie.becker"));
        ensureActivity("LEOSS / " + COMMERCIAL_RECIPIENT + " (SPHN)",
                "Commercial data sharing agreement evaluated under the SPHN framework, with strong controls" +
                        " but elevated likelihood due to hospital-affiliated staff with EHR access.",
                ReleaseModel.NON_PUBLIC, sphn, recipients.commercialSphn(),
                Set.of("max.mustermann", "sophie.becker"));
    }

    public void ensureCohortActivities(DatasetAssessment elEmam, DemoRecipients recipients) {
        ensureActivity("Illustrative Cohort / " + ACADEMIC_RECIPIENT + " (El Emam)",
                "Fictional cohort data shared with a trusted academic research institute under strong " +
                        "institutional, contractual and technical safeguards.",
                ReleaseModel.NON_PUBLIC, elEmam, recipients.academicElEmam(), Set.of());
        ensureActivity("Illustrative Cohort / " + COMMERCIAL_RECIPIENT + " (El Emam)",
                "Fictional cohort data shared with a controlled commercial research partner, with contractual " +
                        "safeguards but greater technical capability, resources and potential commercial value.",
                ReleaseModel.NON_PUBLIC, elEmam, recipients.commercialElEmam(), Set.of());
        ensureActivity("Illustrative Cohort / " + PUBLIC_RECIPIENT + " (El Emam)",
                "Fictional cohort data considered for public or unrestricted release with minimal or " +
                        "no recipient-specific contextual controls.",
                ReleaseModel.PUBLIC, elEmam, recipients.publicElEmam(), Set.of());
    }

    private void ensureActivity(String name, String description, ReleaseModel releaseModel,
                                DatasetAssessment datasetAssessment, RecipientAssessment recipientAssessment,
                                Set<String> sharedUsernames) {
        DataSharingActivity activity = new DataSharingActivity();
        activity.setCreatorUsername("user");
        activity.setName(name);
        activity.setDescription(description);
        activity.setReleaseModel(releaseModel);
        activity.setDatasetAssessment(datasetAssessment);
        activity.setRecipientAssessment(recipientAssessment);
        activity.shareWith(sharedUsernames);
        saveDemoActivityIfMissing(activity);
    }

    private void saveDemoActivityIfMissing(DataSharingActivity activity) {
        var matches = dataSharingActivityRepository.findByCreatorUsername("user").stream().filter(existing ->
                sameName(existing.getName(), activity.getName())
                || describesSameScenario(existing, activity)).toList();
        if (matches.isEmpty()) {
            if (hasCompleteResult(activity)) {
                activity.startReview();
                dataSharingActivityRepository.save(activity);
            } else {
                System.out.println("   -> Skipped the example '" + activity.getName()
                        + "': no result can be calculated with the current configuration");
            }
            return;
        }

        // Only demo activities of earlier versions receive a missing release model. For any other
        // activity, only its owner knows the right one.
        matches.stream()
                .filter(existing -> existing.getReleaseModel() == null
                        && Objects.equals(existing.getName(), activity.getName())
                        && describesSameScenario(existing, activity))
                .forEach(existing -> {
                    existing.setReleaseModel(activity.getReleaseModel());
                    dataSharingActivityRepository.save(existing);
                });
    }

    /**
     * Examples without a result would only confuse users. They occur, for example, if
     * an institution changed the risk matrix after the recipients had been assessed.
     */
    private boolean hasCompleteResult(DataSharingActivity activity) {
        return riskService.calculate(activity.getDatasetAssessment(), activity.getRecipientAssessment(),
                null, activity.getReleaseModel()).getIncompleteReasons().isEmpty();
    }

    /**
     * Compares dataset, recipient, and configuration instead of assessment IDs,
     * because the example can meanwhile use another assessment of the same dataset.
     */
    private boolean describesSameScenario(DataSharingActivity existing, DataSharingActivity candidate) {
        DatasetAssessment dataset = existing.getDatasetAssessment();
        Recipient recipient = existing.getRecipient();
        return dataset != null && recipient != null
                && Objects.equals(dataset.getDataset().getId(),
                        candidate.getDatasetAssessment().getDataset().getId())
                && Objects.equals(recipient.getId(), candidate.getRecipient().getId())
                && Objects.equals(dataset.getConfiguration().getId(),
                        candidate.getDatasetAssessment().getConfiguration().getId());
    }
}
