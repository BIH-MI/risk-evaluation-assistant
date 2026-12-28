package org.bihealth.mi.risk_assessment_api.service;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.response.DeletionImpactDTO;
import org.bihealth.mi.risk_assessment_api.exception.RefusedActionException;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.assessment.BaseAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.activity.DataSharingActivityTableAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.repository.activity.DataSharingActivityRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Set;

/**
 * Applies changes of assessments and recipients to the data-sharing activities that
 * use them, including activities of other users.
 *
 * <p>Deletions are an exception: they must not remove protected activities, i.e. those of
 * other users and those that were accepted at any time.</p>
 */
@Service
@Transactional
@RequiredArgsConstructor
public class DependentActivityService {

    private final DataSharingActivityRepository activityRepository;
    private final EntityManager entityManager;

    /**
     * Previews what is deleted together with the assessments.
     */
    @Transactional(readOnly = true)
    public DeletionImpactDTO deletionImpact(Collection<? extends BaseAssessment> assessments, String username) {
        return deletionImpact(assessments, findUsing(assessments), username);
    }

    /**
     * Previews what is deleted together with a recipient.
     */
    @Transactional(readOnly = true)
    public DeletionImpactDTO deletionImpact(Recipient recipient, String username) {
        return deletionImpact(recipient.getAssessments(), findUsing(recipient), username);
    }

    private DeletionImpactDTO deletionImpact(
            Collection<? extends BaseAssessment> assessments,
            List<DataSharingActivity> activities,
            String username
    ) {
        return new DeletionImpactDTO(assessments.size(), activities.size(), containsProtected(activities, username));
    }

    /**
     * Deletes all activities that use the assessments, with their review history.
     *
     * <p>This has to happen before the assessments are deleted: activities refer to them
     * without a database cascade.</p>
     *
     * @param username user who deletes the assessments
     * @throws RefusedActionException if one of the activities is protected
     */
    public void deleteUsing(Collection<? extends BaseAssessment> assessments, String username) {
        lockForDeletion(assessments);
        delete(findUsing(assessments), username);
    }

    /**
     * Deletes all activities that use an assessment of a dataset, see above.
     */
    public void deleteUsing(Dataset dataset, String username) {
        lockForDeletion("datasets", List.of(dataset.getId()));
        deleteUsing(dataset.getDatasetAssessments(), username);
    }

    /**
     * Deletes all activities of a recipient, see above. This includes those that name it
     * without using an assessment.
     */
    public void deleteUsing(Recipient recipient, String username) {
        lockForDeletion("recipients", List.of(recipient.getId()));
        lockForDeletion(recipient.getAssessments());
        delete(findUsing(recipient), username);
    }

    /**
     * Returns accepted activities to review because the assessments have changed.
     */
    public void reopenUsing(Collection<? extends BaseAssessment> assessments, String username) {
        findUsing(assessments).forEach(activity -> activity.reopenReview(username));
    }

    /**
     * Removes the activity-specific ratings of columns that are about to be deleted.
     */
    public void removeRatings(Collection<DatasetAssessment> assessments, Set<Long> columnIds, String username) {
        for (DataSharingActivity activity : findUsing(assessments)) {
            boolean ratingRemoved = false;
            for (DataSharingActivityTableAssessment table : activity.getTableAssessments()) {
                ratingRemoved |= table.getAttributes().removeIf(
                        rating -> columnIds.contains(rating.getTableAssessmentAttribute().getAttribute().getId()));
            }
            if (ratingRemoved) {
                activity.getTableAssessments().removeIf(table -> table.getAttributes().isEmpty());
                // Forms that are already open still contain the removed columns.
                activity.markModified(username);
            }
        }
        activityRepository.flush();
    }

    private void delete(List<DataSharingActivity> activities, String username) {
        if (containsProtected(activities, username)) {
            // The message names no activity, because the user may not be allowed to see it.
            throw new RefusedActionException("PROTECTED_ACTIVITIES",
                    "This record is used by data-sharing activities of other users or by activities"
                            + " that have already been accepted. It cannot be deleted.");
        }
        activityRepository.deleteAll(activities);
        activityRepository.flush();
    }

    /**
     * Deleting a dataset, recipient, or assessment must neither remove the work of other
     * users nor the record of an acceptance. The rule is the same for administrators. They
     * and the owner can still delete such an activity itself.
     */
    private boolean containsProtected(List<DataSharingActivity> activities, String username) {
        return activities.stream().anyMatch(activity ->
                !activity.getCreatorUsername().equals(username) || activity.wasEverAccepted());
    }

    private void lockForDeletion(Collection<? extends BaseAssessment> assessments) {
        List<Long> ids = idsOf(assessments);
        if (!ids.isEmpty()) {
            lockForDeletion("dataset_assessments", ids);
            lockForDeletion("recipient_assessments", ids);
        }
    }

    /**
     * Keeps other users from adding a reference to the rows, e.g. a new activity, until the
     * deletion has ended. Otherwise, such an activity could be missed by the check. It would
     * then be lost in databases of earlier versions, because their foreign keys still delete
     * activities together with an assessment.
     *
     * <p>The lock modes of JPA are not sufficient. For PostgreSQL, Hibernate translates them
     * into FOR NO KEY UPDATE, which still allows new references.</p>
     *
     * @param table one of the fixed names above, never a value from a request
     */
    private void lockForDeletion(String table, List<Long> ids) {
        entityManager.createNativeQuery("SELECT id FROM " + table + " WHERE id IN (:ids) FOR UPDATE")
                .setParameter("ids", ids)
                .getResultList();
    }

    private List<DataSharingActivity> findUsing(Recipient recipient) {
        List<DataSharingActivity> activities = new ArrayList<>(findUsing(recipient.getAssessments()));
        activities.addAll(activityRepository.findByRecipientWithoutAssessmentId(recipient.getId()));
        return activities;
    }

    private List<DataSharingActivity> findUsing(Collection<? extends BaseAssessment> assessments) {
        List<Long> ids = idsOf(assessments);
        return activityRepository.findByDatasetAssessmentIdInOrRecipientAssessmentIdIn(ids, ids);
    }

    /**
     * Dataset and recipient assessments share one ID sequence, so an ID never matches an
     * assessment of the other kind.
     */
    private List<Long> idsOf(Collection<? extends BaseAssessment> assessments) {
        return assessments.stream().map(BaseAssessment::getId).toList();
    }
}
