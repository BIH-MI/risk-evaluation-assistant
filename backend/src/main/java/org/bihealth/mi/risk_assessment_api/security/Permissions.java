package org.bihealth.mi.risk_assessment_api.security;

/**
 * What one user may do with one record.
 *
 * <p>Services check these permissions before every operation. They are also part of
 * the responses, so that the client only offers actions that the server accepts.</p>
 */
public record Permissions(
        boolean canView,
        boolean canUse,
        boolean canEdit,
        boolean canDelete
) {

    public void requireView() {
        require(canView, "You do not have access to this record.");
    }

    public void requireEdit() {
        require(canEdit, "Only the owner or an administrator can change this record.");
    }

    public void requireDelete() {
        require(canDelete, "Only the owner or an administrator can delete this record.");
    }

    private void require(boolean allowed, String message) {
        if (!allowed) {
            throw new SecurityException(message);
        }
    }
}
