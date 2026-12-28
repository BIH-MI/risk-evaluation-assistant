import React, { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import RAButton from "components/input/RAButton";
import ReviewStatusBadge from "components/display/ReviewStatusBadge";
import { formatDate, formatDateTime } from "utils/formatDate";
import AcceptedStateDialog from "./AcceptedStateDialog";

// REA explains a status that it has set by itself.
const AUTOMATIC_REASONS = ["MATERIAL_CHANGE", "METHODOLOGY_UPDATE"];

/** Opens the state of the activity that was recorded with an acceptance. */
function AcceptedStateButton({ activityId, reviewEntryId }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <RAButton variant="text" size="small" onClick={() => setIsOpen(true)}>
        {t("dataSharingActivities.review.showAcceptedState")}
      </RAButton>
      {isOpen && (
        <AcceptedStateDialog
          activityId={activityId}
          reviewEntryId={reviewEntryId}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

AcceptedStateButton.propTypes = {
  activityId: PropTypes.number.isRequired,
  reviewEntryId: PropTypes.number.isRequired,
};

/** One recorded status change with its author, comment, and reassessment date. */
function ReviewEntry({ activityId, entry }) {
  const { t, i18n } = useTranslation();
  const isAutomatic = AUTOMATIC_REASONS.includes(entry.reason);

  return (
    <RABox>
      <RABox display="flex" alignItems="center" flexWrap="wrap" gap={1}>
        <ReviewStatusBadge status={entry.status} />
        <RATypography variant="caption" color="text">
          {t("dataSharingActivities.review.updatedBy", {
            date: formatDateTime(entry.createdAt, i18n.language),
            user: entry.username,
          })}
        </RATypography>
        {entry.hasSnapshot && (
          <AcceptedStateButton
            activityId={activityId}
            reviewEntryId={entry.id}
          />
        )}
      </RABox>
      {isAutomatic && (
        <RATypography variant="body2" color="text">
          {t(`dataSharingActivities.review.reasons.${entry.reason}`)}
        </RATypography>
      )}
      {entry.comment && (
        <RATypography
          variant="body2"
          color="text"
          sx={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}
        >
          {entry.comment}
        </RATypography>
      )}
      {entry.nextReassessmentDate && (
        <RATypography variant="body2" color="text">
          {t("dataSharingActivities.review.nextReassessment", {
            date: formatDate(entry.nextReassessmentDate, i18n.language),
          })}
        </RATypography>
      )}
    </RABox>
  );
}

const entryPropType = PropTypes.shape({
  id: PropTypes.number.isRequired,
  status: PropTypes.string.isRequired,
  reason: PropTypes.string.isRequired,
  comment: PropTypes.string,
  nextReassessmentDate: PropTypes.string,
  username: PropTypes.string.isRequired,
  createdAt: PropTypes.string.isRequired,
  hasSnapshot: PropTypes.bool.isRequired,
});

ReviewEntry.propTypes = {
  activityId: PropTypes.number.isRequired,
  entry: entryPropType.isRequired,
};

/**
 * Gives access to the accepted state and to the earlier review entries of an activity.
 *
 * The form already shows the current status with its date and user (see
 * ReviewStatusField). The current entry is only listed if more was recorded with it.
 */
export default function ReviewHistory({ activityId, entries }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  // The backend lists the latest entry first.
  const [currentEntry, ...earlierEntries] = entries;
  const isCurrentEntryListed = Boolean(
    currentEntry?.comment ||
      currentEntry?.nextReassessmentDate ||
      AUTOMATIC_REASONS.includes(currentEntry?.reason)
  );

  return (
    <RABox display="flex" flexDirection="column" gap={2}>
      {isCurrentEntryListed && (
        <ReviewEntry activityId={activityId} entry={currentEntry} />
      )}
      <RABox display="flex" flexWrap="wrap" justifyContent="center" gap={1}>
        {currentEntry?.hasSnapshot && !isCurrentEntryListed && (
          <AcceptedStateButton
            activityId={activityId}
            reviewEntryId={currentEntry.id}
          />
        )}
        {earlierEntries.length > 0 && (
          <RAButton
            variant="text"
            size="small"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen
              ? t("dataSharingActivities.review.hideHistory")
              : t("dataSharingActivities.review.showHistory", {
                  count: earlierEntries.length,
                })}
          </RAButton>
        )}
      </RABox>

      {isOpen &&
        earlierEntries.map((entry) => (
          <ReviewEntry key={entry.id} activityId={activityId} entry={entry} />
        ))}
    </RABox>
  );
}

ReviewHistory.propTypes = {
  activityId: PropTypes.number.isRequired,
  entries: PropTypes.arrayOf(entryPropType).isRequired,
};
