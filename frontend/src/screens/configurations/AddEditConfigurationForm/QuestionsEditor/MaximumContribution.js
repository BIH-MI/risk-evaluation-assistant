import React from "react";
import PropTypes from "prop-types";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Tooltip } from "@mui/material";

import ContributionGauge from "components/display/ContributionGauge";
import RATypography from "components/display/RATypography";
import RABox from "components/layout/RABox";
import { formatShare } from "utils/formatNumber";

import { selectMaximumContributions } from "./selectMaximumContributions";

/**
 * Shows how much a question can contribute to the score of its category, as a gauge with
 * the percentage. The label is shown on hover and focus, and read out by screen readers.
 *
 * A changed weight or score affects all questions of the category. Each share therefore
 * reads its own value from the store, so that only these gauges are rendered again and
 * not the question editors around them.
 */
export default function MaximumContribution({ questionKey }) {
  const { t } = useTranslation();
  const share = useSelector((state) =>
    selectMaximumContributions(state).get(questionKey)
  );
  const percentage = formatShare(share);
  const label = t("configurations.questions.maximumContribution", {
    share: percentage,
  });

  return (
    <Tooltip title={label} placement="top" arrow>
      <RABox
        role="img"
        aria-label={label}
        tabIndex={0}
        display="flex"
        alignItems="center"
        gap={0.5}
        sx={{
          borderRadius: 1,
          "&:focus-visible": {
            outline: "2px solid",
            outlineColor: "info.main",
          },
        }}
      >
        <ContributionGauge share={share} />
        {/* The fixed width keeps the gauges of all questions in line. */}
        <RATypography variant="caption" color="text" sx={{ width: 44 }}>
          {percentage}
        </RATypography>
      </RABox>
    </Tooltip>
  );
}

MaximumContribution.propTypes = {
  /** See getQuestionKey. */
  questionKey: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
    .isRequired,
};
