package org.bihealth.mi.risk_assessment_api.repository.activity;

import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;

public interface DataSharingActivityRepository extends JpaRepository<DataSharingActivity, Long> {
    List<DataSharingActivity> findByCreatorUsername(String creatorUsername);
    List<DataSharingActivity> findByCreatorUsernameOrSharedUsernamesContains(String creatorUsername, String sharedUsername);
    List<DataSharingActivity> findByDatasetAssessmentIdInOrRecipientAssessmentIdIn(Collection<Long> datasetAssessmentIds, Collection<Long> recipientAssessmentIds);
    List<DataSharingActivity> findByRecipientWithoutAssessmentId(Long recipientId);
    List<DataSharingActivity> findByReviewStatusAndDatasetAssessmentConfigurationId(ReviewStatus status, Long configurationId);
    List<DataSharingActivity> findByReviewStatusAndRecipientAssessmentConfigurationId(ReviewStatus status, Long configurationId);
}
