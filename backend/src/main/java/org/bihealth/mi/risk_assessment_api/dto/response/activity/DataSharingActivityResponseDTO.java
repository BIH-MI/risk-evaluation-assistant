package org.bihealth.mi.risk_assessment_api.dto.response.activity;

import lombok.Getter;
import org.bihealth.mi.risk_assessment_api.dto.response.EditableRecordResponseDTO;
import org.bihealth.mi.risk_assessment_api.enums.ReviewStatus;
import org.bihealth.mi.risk_assessment_api.model.activity.DataSharingActivity;
import org.bihealth.mi.risk_assessment_api.model.activity.ReleaseModel;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.bihealth.mi.risk_assessment_api.model.recipient.Recipient;
import org.bihealth.mi.risk_assessment_api.security.Permissions;

import java.util.List;
import java.util.Set;

/**
 * Response with a data sharing activity and the names of the records it uses.
 */
@Getter
public class DataSharingActivityResponseDTO extends EditableRecordResponseDTO {
    private final ReleaseModel releaseModel;
    private final Set<String> sharedUsernames;

    private Long datasetId;
    private Long datasetAssessmentId;
    private Long datasetAssessmentVersion;
    private String datasetAssessmentName;

    // Selected recipient; null for releases without one.
    private Long recipientId;
    private String recipientName;

    // Null for releases without a recipient assessment.
    private Long recipientAssessmentId;
    private Long recipientAssessmentVersion;
    private String recipientAssessmentName;

    // Whether the current user can view the linked records. Sharing an activity does
    // not share them, and access to them can be withdrawn. Their names and scores are
    // then left out.
    private final boolean datasetAvailable;
    private final boolean recipientAvailable;

    // Administrative review state and all recorded status changes, latest first.
    private final ReviewStatus reviewStatus;
    private final List<ActivityReviewResponseDTO> reviewHistory;

    // Saved replacement for the configured risk threshold; null means none.
    private final Double manualRiskThreshold;

    // Ratings that apply only to this activity and replace those of the dataset assessment.
    private final List<DataSharingActivityTableAssessmentResponseDTO> tableAssessments;

    public DataSharingActivityResponseDTO(
            DataSharingActivity act,
            Permissions permissions,
            boolean datasetAvailable,
            boolean recipientAvailable
    ) {
        super(act, permissions);
        this.releaseModel             = act.getReleaseModel();
        this.sharedUsernames          = act.getSharedUsernames();
        this.datasetAvailable         = datasetAvailable;
        this.recipientAvailable       = recipientAvailable;

        DatasetAssessment datasetAssessment = act.getDatasetAssessment();
        if (datasetAssessment != null) {
            this.datasetId = datasetAssessment.getDataset().getId();
            this.datasetAssessmentId = datasetAssessment.getId();
            this.datasetAssessmentVersion = datasetAssessment.getVersion();
            if (datasetAvailable) {
                this.datasetAssessmentName = datasetAssessment.getName();
            }
        }

        Recipient recipient = act.getRecipient();
        if (recipient != null) {
            this.recipientId = recipient.getId();
            if (recipientAvailable) {
                this.recipientName = recipient.getName();
            }
        }

        RecipientAssessment recipientAssessment = act.getRecipientAssessment();
        if (recipientAssessment != null) {
            this.recipientAssessmentId = recipientAssessment.getId();
            this.recipientAssessmentVersion = recipientAssessment.getVersion();
            if (recipientAvailable) {
                this.recipientAssessmentName = recipientAssessment.getName();
            }
        }

        this.reviewStatus = act.getReviewStatus();
        this.reviewHistory = act.getReviewHistory().stream()
                .map(ActivityReviewResponseDTO::new)
                .toList();
        this.manualRiskThreshold = act.getManualRiskThreshold();

        this.tableAssessments = !datasetAvailable
                ? List.of()
                : act.getTableAssessments().stream()
                .map(DataSharingActivityTableAssessmentResponseDTO::new)
                .toList();
    }
}
