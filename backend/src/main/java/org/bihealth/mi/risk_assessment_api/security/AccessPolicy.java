package org.bihealth.mi.risk_assessment_api.security;

import org.bihealth.mi.risk_assessment_api.model.Shareable;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;

/**
 * The access rules of REA in one place.
 *
 * <p>Owners and administrators manage a record, including the users it is shared
 * with. Those users can view and use it, e.g. select an existing assessment in their
 * own activities, but cannot change it. Sharing an activity does not share its
 * dataset and recipient.</p>
 */
public final class AccessPolicy {

    // Private constructor to prevent instantiation
    private AccessPolicy() {
    }

    /**
     * Rules for datasets, recipients, and data-sharing activities.
     */
    public static Permissions permissionsFor(Shareable record, String username, boolean isAdmin) {
        boolean manages = isAdmin || record.getCreatorUsername().equals(username);
        boolean views = manages || record.getSharedUsernames().contains(username);
        return new Permissions(views, views, manages, manages);
    }

    /**
     * Rules for assessments. They are shared together with their dataset or recipient.
     *
     * <p>The owner of the dataset or recipient manages all of its assessments. Other
     * users manage only those that they created themselves. Such assessments exist
     * because earlier versions let shared users add them.</p>
     */
    public static Permissions permissionsFor(BaseAssessment assessment, String username, boolean isAdmin) {
        Permissions parent = permissionsFor(assessment.assessedRecord(), username, isAdmin);
        boolean manages = parent.canEdit()
                || parent.canView() && assessment.getCreatorUsername().equals(username);
        return new Permissions(parent.canView(), parent.canUse(), manages, manages);
    }

    /**
     * Configurations and attribute scoring systems apply to all users.
     */
    public static void requireAdmin(boolean isAdmin) {
        if (!isAdmin) {
            throw new SecurityException("Only administrators can change configurations and scoring systems.");
        }
    }
}
