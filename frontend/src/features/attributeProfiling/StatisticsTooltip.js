import React from "react";
import PropTypes from "prop-types";
import { Box, Icon, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";

import { formatNumber, formatPercentage } from "utils/formatNumber";

const STATISTICS = [
  { key: "distinctValueCount", format: formatNumber },
  { key: "distinctValueRatio", format: formatPercentage },
  { key: "uniqueRecordRatio", format: formatPercentage },
  { key: "missingRatio", format: formatPercentage },
];

/** Icon that shows the statistics of an attribute on hover, focus, or touch. */
export default function StatisticsTooltip({ statistics, attributeName }) {
  const { t } = useTranslation();

  const labeledValues = (
    <Box
      component="dl"
      sx={{
        display: "grid",
        gridTemplateColumns: "auto auto",
        columnGap: 2,
        m: 0,
        textAlign: "left",
      }}
    >
      {STATISTICS.map(({ key, format }) => (
        <React.Fragment key={key}>
          <dt>{t(`attributeProfiling.columns.${key}`)}:</dt>
          <Box component="dd" sx={{ m: 0, textAlign: "right" }}>
            {statistics[key] == null
              ? t("attributeProfiling.notAvailable")
              : format(statistics[key])}
          </Box>
        </React.Fragment>
      ))}
    </Box>
  );

  return (
    <Tooltip
      title={labeledValues}
      placement="top"
      describeChild
      enterTouchDelay={0}
      leaveTouchDelay={5000}
      // The theme limits the width, which would wrap the labels.
      componentsProps={{ tooltip: { sx: { maxWidth: "none" } } }}
    >
      <Box
        component="span"
        role="img"
        tabIndex={0}
        aria-label={t("attributeProfiling.showStatistics", {
          name: attributeName,
        })}
        sx={{
          display: "inline-flex",
          borderRadius: 1,
          color: "info.main",
          "&:focus-visible": {
            outline: "2px solid",
            outlineColor: "info.main",
          },
        }}
      >
        <Icon fontSize="medium">bar_chart</Icon>
      </Box>
    </Tooltip>
  );
}

StatisticsTooltip.propTypes = {
  /** Result of getAttributeStatistics. */
  statistics: PropTypes.objectOf(
    PropTypes.oneOfType([PropTypes.number, PropTypes.string])
  ).isRequired,
  attributeName: PropTypes.string.isRequired,
};
