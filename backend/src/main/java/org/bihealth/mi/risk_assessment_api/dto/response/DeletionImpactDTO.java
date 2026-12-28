package org.bihealth.mi.risk_assessment_api.dto.response;

/**
 * Number of assessments and activities that a deletion removes. If an assessment is
 * deleted, it is included.
 *
 * <p>Activities of other users are only counted, because the current user may not be
 * allowed to see them.</p>
 *
 * @param blocked true if the deletion is refused because it would remove a protected
 *                activity, see DependentActivityService
 */
public record DeletionImpactDTO(int assessments, int activities, boolean blocked) {
}
