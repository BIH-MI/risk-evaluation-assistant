package org.bihealth.mi.risk_assessment_api.config.demo.shared;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.bihealth.mi.risk_assessment_api.model.questionnaire.Question;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.repository.activity.DataSharingActivityRepository;
import org.bihealth.mi.risk_assessment_api.repository.assessment.recipient.RecipientAssessmentRepository;
import org.bihealth.mi.risk_assessment_api.repository.recipient.RecipientRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import static java.util.Map.entry;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.applyConfiguration;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.latestAssessment;
import static org.bihealth.mi.risk_assessment_api.config.demo.shared.DemoSeedSupport.sameName;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.RECIPIENT_PHASE;
import static org.bihealth.mi.risk_assessment_api.utils.RiskModelRules.isInPhase;

/**
 * Creates the three recipients used by all demo datasets and their assessments
 * under both bundled frameworks: a trusted academic institute, a commercial
 * partner, and a public release.
 *
 * <p>The answers are scenario assumptions. They do not describe verified controls
 * of a real institution.</p>
 */
@Component
public class DemoRecipientSeeder {
    private static final Logger log = LoggerFactory.getLogger(DemoRecipientSeeder.class);

    public static final String ACADEMIC_RECIPIENT = "Trusted Academic Research Institute";
    public static final String COMMERCIAL_RECIPIENT = "Commercial Research Partner";
    public static final String PUBLIC_RECIPIENT = "Public / Unrestricted Data Release";

    private static final String ACADEMIC_DESCRIPTION = "Controlled academic research sharing with named researchers and " +
            "strong institutional, contractual, organizational and technical safeguards.";
    private static final String COMMERCIAL_DESCRIPTION = "Controlled external research sharing with a commercial partner " +
            "under contractual and institutional safeguards, but with greater technical capability, resources and potential commercial value.";
    private static final String PUBLIC_DESCRIPTION = "Public or unrestricted release with no identifiable single trusted recipient" +
            " and minimal or no recipient-specific contractual, organizational or technical controls.";

    private static final String ACADEMIC_ORGANIZATION = "University Labs";
    private static final String COMMERCIAL_ORGANIZATION = "HealthTech Solutions Ltd.";
    private static final String PUBLIC_ORGANIZATION = "Public Release";

    // Assessments are named after the recipient, followed by one of these suffixes.
    private static final String EL_EMAM_ASSESSMENT = " Assessment (El Emam)";
    private static final String SPHN_ASSESSMENT = " (SPHN)";

    private static final List<LegacyRecipient> LEGACY_RECIPIENTS = List.of(
            new LegacyRecipient(
                    "Academic Research Institute",
                    "University-based lab with strict privacy controls and ethical oversight.",
                    ACADEMIC_ORGANIZATION, "Academic Labs", ACADEMIC_RECIPIENT, ACADEMIC_DESCRIPTION),
            new LegacyRecipient(
                    "Commercial Partner",
                    "A commercial partner with standard security controls but potential commercial motives.",
                    COMMERCIAL_ORGANIZATION, "HealthTech Solutions", COMMERCIAL_RECIPIENT, COMMERCIAL_DESCRIPTION),
            new LegacyRecipient(
                    "Public Open Data Portal",
                    "Open data release via a public portal with minimal to no contextual controls.",
                    PUBLIC_ORGANIZATION, "Open Data Portal", PUBLIC_RECIPIENT, PUBLIC_DESCRIPTION)
    );

    private final RecipientRepository recipientRepository;
    private final RecipientAssessmentRepository recipientAssessmentRepository;
    private final DataSharingActivityRepository dataSharingActivityRepository;
    private final DemoSeedSupport support;

    public DemoRecipientSeeder(RecipientRepository recipientRepository, RecipientAssessmentRepository recipientAssessmentRepository, DataSharingActivityRepository dataSharingActivityRepository, DemoSeedSupport support) {
        this.recipientRepository = recipientRepository;
        this.recipientAssessmentRepository = recipientAssessmentRepository;
        this.dataSharingActivityRepository = dataSharingActivityRepository;
        this.support = support;
    }

    /**
     * The assessments of the demo recipients; each one refers to its recipient.
     */
    public record DemoRecipients(
            RecipientAssessment academicElEmam, RecipientAssessment commercialElEmam,
            RecipientAssessment publicElEmam, RecipientAssessment academicSphn,
            RecipientAssessment commercialSphn, RecipientAssessment publicSphn) {}

    /**
     * Name and texts of a demo recipient in earlier versions and its current ones.
     *
     * @param oldActivityLabel name of the recipient in the names of demo activities
     */
    private record LegacyRecipient(String oldName, String oldDescription, String organization,
                                   String oldActivityLabel, String newName, String newDescription) {

        // Any difference means that a user has edited the recipient.
        boolean isUnchanged(Recipient recipient) {
            return "user".equals(recipient.getCreatorUsername())
                    && oldName.equals(recipient.getName())
                    && oldDescription.equals(recipient.getDescription())
                    && organization.equals(recipient.getOrganization());
        }
    }

    public DemoRecipients ensureRecipients(Configuration elEmam, Configuration sphn) {
        Recipient academic = ensureRecipient(ACADEMIC_RECIPIENT, ACADEMIC_ORGANIZATION, ACADEMIC_DESCRIPTION);
        Recipient commercial = ensureRecipient(COMMERCIAL_RECIPIENT, COMMERCIAL_ORGANIZATION, COMMERCIAL_DESCRIPTION);
        Recipient publicRelease = ensureRecipient(PUBLIC_RECIPIENT, PUBLIC_ORGANIZATION, PUBLIC_DESCRIPTION);

        return new DemoRecipients(
                ensureAssessment(academic, elEmam, EL_EMAM_ASSESSMENT, ACADEMIC_EL_EMAM_ANSWERS),
                ensureAssessment(commercial, elEmam, EL_EMAM_ASSESSMENT, COMMERCIAL_EL_EMAM_ANSWERS),
                ensureAssessment(publicRelease, elEmam, EL_EMAM_ASSESSMENT, PUBLIC_EL_EMAM_ANSWERS),
                ensureAssessment(academic, sphn, SPHN_ASSESSMENT, ACADEMIC_SPHN_ANSWERS),
                ensureAssessment(commercial, sphn, SPHN_ASSESSMENT, commercialSphnAnswers(sphn)),
                ensureAssessment(publicRelease, sphn, SPHN_ASSESSMENT, PUBLIC_SPHN_ANSWERS));
    }

    /**
     * Renames demo recipients of earlier versions, together with their assessments
     * and activities. Records that a user has edited stay as they are.
     */
    public void upgradeLegacyRecipientNames() {
        List<Recipient> recipients = recipientRepository.findAll();
        for (LegacyRecipient legacy : LEGACY_RECIPIENTS) {
            for (Recipient recipient : recipients) {
                if (!legacy.isUnchanged(recipient)) {
                    continue;
                }
                if (recipients.stream().anyMatch(other -> sameName(other.getName(), legacy.newName()))) {
                    log.warn("Skipping demo recipient rename for ID {}: target name already exists", recipient.getId());
                    continue;
                }
                renameAssessments(recipient, legacy);
                renameActivities(recipient, legacy);
                recipient.setName(legacy.newName());
                recipient.setDescription(legacy.newDescription());
                recipientRepository.save(recipient);
            }
        }
    }

    private void renameAssessments(Recipient recipient, LegacyRecipient legacy) {
        for (RecipientAssessment assessment : recipient.getAssessments()) {
            String name = Objects.toString(assessment.getName(), "");
            // The name may be followed by the suffix of an updated copy.
            boolean hasDemoName = name.startsWith(legacy.oldName() + EL_EMAM_ASSESSMENT)
                    || name.startsWith(legacy.oldName() + SPHN_ASSESSMENT);
            if (hasDemoName && "user".equals(assessment.getCreatorUsername())) {
                assessment.setName(legacy.newName() + name.substring(legacy.oldName().length()));
            }
        }
    }

    private void renameActivities(Recipient recipient, LegacyRecipient legacy) {
        for (DataSharingActivity activity : dataSharingActivityRepository.findByCreatorUsername("user")) {
            RecipientAssessment assessment = activity.getRecipientAssessment();
            if (assessment == null || !Objects.equals(recipient.getId(), assessment.getRecipient().getId())) {
                continue;
            }
            for (String framework : List.of(" (El Emam)", " (SPHN)")) {
                if (("LEOSS / " + legacy.oldActivityLabel() + framework).equals(activity.getName())) {
                    activity.setName("LEOSS / " + legacy.newName() + framework);
                }
            }
        }
    }

    private Recipient ensureRecipient(String name, String organization, String description) {
        List<Recipient> recipients = recipientRepository.findByCreatorUsername("user");
        String oldName = LEGACY_RECIPIENTS.stream()
                .filter(legacy -> legacy.newName().equals(name))
                .map(LegacyRecipient::oldName)
                .findFirst()
                .orElseThrow();

        return recipients.stream()
                .filter(recipient -> sameName(recipient.getName(), name) || sameName(recipient.getName(), oldName))
                .findFirst()
                // Retain a renamed demo recipient when its seeded assessment still identifies it.
                .or(() -> recipients.stream()
                        .filter(recipient -> hasElEmamAssessment(recipient, name) || hasElEmamAssessment(recipient, oldName))
                        .findFirst())
                .orElseGet(() -> createRecipient(name, organization, description));
    }

    private boolean hasElEmamAssessment(Recipient recipient, String recipientName) {
        return recipient.getAssessments().stream()
                .anyMatch(assessment -> "user".equals(assessment.getCreatorUsername())
                        && sameName(assessment.getName(), recipientName + EL_EMAM_ASSESSMENT));
    }

    private Recipient createRecipient(String name, String organization, String description) {
        Recipient recipient = new Recipient();
        recipient.setCreatorUsername("user");
        recipient.setName(name);
        recipient.setOrganization(organization);
        recipient.setDescription(description);
        return recipientRepository.save(recipient);
    }

    private RecipientAssessment ensureAssessment(Recipient recipient, Configuration config,
                                                 String nameSuffix, Map<String, String> answers) {
        return latestAssessment(recipient.getAssessments(), config)
                .orElseGet(() -> createAssessment(recipient, config, nameSuffix, answers));
    }

    private RecipientAssessment createAssessment(Recipient recipient, Configuration config,
                                                 String nameSuffix, Map<String, String> answers) {
        RecipientAssessment assessment = new RecipientAssessment();
        assessment.setRecipient(recipient);
        applyConfiguration(assessment, config);
        assessment.setCreatorUsername("user");
        assessment.setName(recipient.getName() + nameSuffix);
        assessment.setAnswers(new ArrayList<>());
        assessment = recipientAssessmentRepository.save(assessment);

        List<Question> recipientQuestions = config.getQuestions().stream()
                .filter(question -> question.getCategory() != null && isInPhase(question.getCategory(), RECIPIENT_PHASE))
                .sorted(Comparator.comparing(Question::getId, Comparator.nullsLast(Long::compareTo)))
                .toList();
        support.applyAnswers(assessment, recipientQuestions, answers);
        recipient.getAssessments().add(assessment);
        return assessment;
    }

    /**
     * Existing databases offer "Not applicable" only after an administrator has published
     * the corrected questions. Until then, the example uses its previous answers, because
     * an answer that does not exist would prevent the loading of all examples.
     */
    private static Map<String, String> commercialSphnAnswers(Configuration sphn) {
        boolean offersNotApplicable = sphn.getQuestions().stream()
                .flatMap(question -> question.getOptions().stream())
                .anyMatch(option -> "Not applicable".equals(option.getText()));
        if (offersNotApplicable) {
            return COMMERCIAL_SPHN_ANSWERS;
        }

        Map<String, String> previousAnswers = new HashMap<>(COMMERCIAL_SPHN_ANSWERS);
        previousAnswers.put("[cit-09]", "yes");
        previousAnswers.put("[cit-10]", "yes");
        return previousAnswers;
    }

    // The keys of the following answers are fragments of the question texts.

    // Strong safeguards, low motive and capacity.
    private static final Map<String, String> ACADEMIC_EL_EMAM_ANSWERS = Map.ofEntries(
            entry("Access rights", "yes"),
            entry("worked/collaborated", "yes"),
            entry("forbids the recipient", "yes"),
            entry("enforceable in all jurisdictions", "yes"),
            entry("surprise audits", "yes"),
            entry("regular third party privacy", "yes"),
            entry("strong limits linking", "yes"),
            entry("written privacy policy", "yes"),
            entry("person responsible for privacy", "yes"),
            entry("confidentiality agreement", "yes"),
            entry("threat and risk assessment", "yes"),
            entry("Strong security procedures", "yes"),
            entry("sufficiently trained", "yes"),
            entry("access and changes", "yes"),
            entry("User accounts", "yes"),
            entry("breach notification", "yes"),
            entry("physically secure", "yes"),
            entry("computers holding the data", "yes"),
            entry("destroyed once", "yes"),
            entry("commercial or criminal value", "no"),
            entry("non-commercial motive", "no"),
            entry("technical expertise", "no"),
            entry("financial resources", "no"),
            entry("harm or embarrass", "no"),
            entry("other means apart", "yes")
    );

    // Adequate legal controls without audits, but clear motive and capability.
    // Commercial value does not imply malice.
    private static final Map<String, String> COMMERCIAL_EL_EMAM_ANSWERS = Map.ofEntries(
            entry("Access rights", "yes"),
            entry("worked/collaborated", "no"),
            entry("forbids the recipient", "yes"),
            entry("enforceable in all jurisdictions", "yes"),
            entry("surprise audits", "no"),
            entry("regular third party privacy", "no"),
            entry("strong limits linking", "yes"),
            entry("written privacy policy", "yes"),
            entry("person responsible for privacy", "yes"),
            entry("confidentiality agreement", "yes"),
            entry("threat and risk assessment", "yes"),
            entry("Strong security procedures", "yes"),
            entry("sufficiently trained", "yes"),
            entry("access and changes", "yes"),
            entry("User accounts", "yes"),
            entry("breach notification", "yes"),
            entry("physically secure", "yes"),
            entry("computers holding the data", "yes"),
            entry("destroyed once", "yes"),
            entry("commercial or criminal value", "yes"),
            entry("non-commercial motive", "no"),
            entry("technical expertise", "yes"),
            entry("financial resources", "yes"),
            entry("harm or embarrass", "no"),
            entry("other means apart", "yes")
    );

    // Unrestricted access without enforceable recipient-specific safeguards.
    // Unknown recipients may have motives and capability, but not everyone is
    // malicious.
    private static final Map<String, String> PUBLIC_EL_EMAM_ANSWERS = Map.ofEntries(
            entry("Access rights", "no"),
            entry("worked/collaborated", "no"),
            entry("forbids the recipient", "no"),
            entry("enforceable in all jurisdictions", "no"),
            entry("surprise audits", "no"),
            entry("regular third party privacy", "no"),
            entry("strong limits linking", "no"),
            entry("written privacy policy", "no"),
            entry("person responsible for privacy", "no"),
            entry("confidentiality agreement", "no"),
            entry("threat and risk assessment", "no"),
            entry("Strong security procedures", "no"),
            entry("sufficiently trained", "no"),
            entry("access and changes", "no"),
            entry("User accounts", "no"),
            entry("breach notification", "no"),
            entry("physically secure", "no"),
            entry("computers holding the data", "no"),
            entry("destroyed once", "no"),
            entry("commercial or criminal value", "yes"),
            entry("non-commercial motive", "yes"),
            entry("technical expertise", "yes"),
            entry("financial resources", "yes"),
            entry("harm or embarrass", "no"),
            entry("other means apart", "no")
    );

    // Very strict IT compliance, low contextual exposure.
    private static final Map<String, String> ACADEMIC_SPHN_ANSWERS = Map.ofEntries(
            entry("[c-01]", "switzerland"),
            entry("[c-02]", "no health-related"),
            entry("[c-03]", "100 to 1.000 patients"),
            entry("[c-04]", "25 to 100 datapoints"),
            entry("[c-05]", "no"),
            entry("[c-06]", "not affiliated"),
            entry("[c-07]", "no"),
            entry("[cit-01]", "yes"),
            entry("[cit-02]", "yes"),
            entry("[cit-03]", "yes"),
            entry("[cit-04]", "yes"),
            entry("[cit-05]", "yes"),
            entry("[cit-06]", "yes"),
            entry("[cit-07]", "yes"),
            entry("[cit-08]", "biomedit"),
            entry("[cit-09]", "yes"),
            entry("[cit-10]", "yes")
    );

    // Strong controls, but elevated likelihood because hospital-affiliated staff
    // have access to electronic health records. The data is processed only on the
    // infrastructure of the hospital, so there is no external provider to assess.
    private static final Map<String, String> COMMERCIAL_SPHN_ANSWERS = Map.ofEntries(
            entry("[c-01]", "with adequate safeguards"),
            entry("[c-02]", "no health-related"),
            entry("[c-03]", "100 to 1.000"),
            entry("[c-04]", "25 to 100"),
            entry("[c-05]", "no"),
            entry("[c-06]", "WITH access"),
            entry("[c-07]", "no"),
            entry("[cit-01]", "yes"),
            entry("[cit-02]", "yes"),
            entry("[cit-03]", "no"),
            entry("[cit-04]", "no"),
            entry("[cit-05]", "yes"),
            entry("[cit-06]", "yes"),
            entry("[cit-07]", "yes"),
            entry("[cit-08]", "hospital it"),
            entry("[cit-09]", "not applicable"),
            entry("[cit-10]", "not applicable")
    );

    // Weak or no contractual controls and high contextual exposure.
    private static final Map<String, String> PUBLIC_SPHN_ANSWERS = Map.ofEntries(
            entry("[c-01]", "without adequate safeguards"),
            entry("[c-02]", "less than one in 2.000"),
            entry("[c-03]", "1.000 to 5.000"),
            entry("[c-04]", "100 to 1000"),
            entry("[c-05]", "yes"),
            entry("[c-06]", "WITH access"),
            entry("[c-07]", "yes"),
            entry("[cit-01]", "no"),
            entry("[cit-02]", "no"),
            entry("[cit-03]", "no"),
            entry("[cit-04]", "no"),
            entry("[cit-05]", "no"),
            entry("[cit-06]", "no"),
            entry("[cit-07]", "no"),
            entry("[cit-08]", "private computer"),
            entry("[cit-09]", "no"),
            entry("[cit-10]", "no")
    );
}
