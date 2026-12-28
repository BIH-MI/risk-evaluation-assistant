import React from "react";
import PropTypes from "prop-types";
import { Chip, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";

export const REVIEW_STATUS_COLORS = {
  UNDER_REVIEW: "info",
  NEEDS_CHANGES: "warning",
  ACCEPTED: "success",
};

/** Colored chip with the name of a review status. */
export function ReviewStatusChip({ status }) {
  const { t } = useTranslation();

  return (
    <Chip
      size="small"
      label={t(`dataSharingActivities.reviewStatus.${status}`)}
      color={REVIEW_STATUS_COLORS[status]}
      sx={{ cursor: "inherit" }}
    />
  );
}

ReviewStatusChip.propTypes = {
  status: PropTypes.oneOf(Object.keys(REVIEW_STATUS_COLORS)).isRequired,
};

/**
 * Small colored badge for the administrative review status of an activity. The
 * tooltip prevents "Accepted" from being read as a statement about anonymity.
 */
export default function ReviewStatusBadge({ status }) {
  const { t } = useTranslation();

  if (!REVIEW_STATUS_COLORS[status]) return null;

  return (
    <Tooltip title={t("dataSharingActivities.review.statusInfo")} arrow>
      <span>
        <ReviewStatusChip status={status} />
      </span>
    </Tooltip>
  );
}

ReviewStatusBadge.propTypes = {
  status: PropTypes.string,
};
