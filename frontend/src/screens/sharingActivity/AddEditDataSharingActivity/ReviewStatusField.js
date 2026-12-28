import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import {
  REVIEW_STATUS_COLORS,
  ReviewStatusChip,
} from "components/display/ReviewStatusBadge";
import RASelect from "components/input/RASelect";
import { formatDateTime } from "utils/formatDate";

// As high as the other dropdowns of the form, but it can grow on small screens.
const selectSx = { "& .MuiOutlinedInput-root": { minHeight: 56 } };

/**
 * Shows the review status of a saved activity and lets authorized users select another
 * one. A new status is saved together with the activity; the backend then records the
 * user and the time.
 *
 * Date and user belong to the saved status, so they are hidden while another status is
 * selected. An activity without a recorded status change shows the status only.
 *
 * An activity without a complete result cannot be accepted. The field then explains why.
 */
export default function ReviewStatusField({
  activity,
  value,
  acceptanceProblem,
  onChange,
  readOnly,
}) {
  const { t, i18n } = useTranslation();
  // The backend lists the latest entry first.
  const latestReview = activity.reviewHistory[0];

  // An accepted activity can keep its status, even if it could not be accepted again, for
  // example because a linked record is no longer available. This is no new decision.
  const isAcceptanceDisabled =
    Boolean(acceptanceProblem) && activity.reviewStatus !== "ACCEPTED";

  const options = Object.keys(REVIEW_STATUS_COLORS).map((status) => ({
    value: status,
    label: <ReviewStatusChip status={status} />,
    disabled: status === "ACCEPTED" && isAcceptanceDisabled,
  }));

  const renderSelectedStatus = () => (
    <RABox
      display="flex"
      flexWrap="wrap"
      alignItems="center"
      columnGap={2}
      rowGap={0.5}
    >
      <ReviewStatusChip status={value} />
      {latestReview && value === activity.reviewStatus && (
        <RATypography
          variant="caption"
          color="text"
          sx={{ whiteSpace: "normal" }}
        >
          {t("dataSharingActivities.review.updatedBy", {
            date: formatDateTime(latestReview.createdAt, i18n.language),
            user: latestReview.username,
          })}
        </RATypography>
      )}
    </RABox>
  );

  return (
    <RASelect
      label={t("dataSharingActivities.form.reviewStatusLabel")}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      options={options}
      helperText={isAcceptanceDisabled ? acceptanceProblem : ""}
      SelectProps={{ renderValue: renderSelectedStatus }}
      fullWidth
      sx={selectSx}
      readOnly={readOnly}
    />
  );
}

ReviewStatusField.propTypes = {
  activity: PropTypes.shape({
    reviewStatus: PropTypes.string.isRequired,
    reviewHistory: PropTypes.arrayOf(
      PropTypes.shape({
        createdAt: PropTypes.string,
        username: PropTypes.string,
      })
    ).isRequired,
  }).isRequired,
  value: PropTypes.string.isRequired,
  /** Explains why the activity cannot be accepted; empty if it can. */
  acceptanceProblem: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  readOnly: PropTypes.bool.isRequired,
};
