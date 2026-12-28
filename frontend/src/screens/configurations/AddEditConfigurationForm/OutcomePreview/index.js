import React, { memo, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, Stack, Tooltip } from "@mui/material";

import RATypography from "components/display/RATypography";
import RAButton from "components/input/RAButton";
import RASelect from "components/input/RASelect";
import { formatPercentage } from "utils/formatNumber";

import OutcomeMatrix from "./OutcomeMatrix";
import { DEFAULT_OUTCOME_VIEW, OUTCOME_VIEWS } from "./outcomeViews";
import useRiskOutcomes from "./useRiskOutcomes";

/** Shows which recommendations the edited configuration can lead to. */
function OutcomePreview({ isReadOnly }) {
  const { t } = useTranslation();
  const { outcomes, hasError } = useRiskOutcomes({ isReadOnly });
  const [view, setView] = useState(DEFAULT_OUTCOME_VIEW);
  const [selectedImpact, setSelectedImpact] = useState("");

  const combinations = outcomes?.impacts.flatMap((item) => item.outcomes) || [];
  const incompleteCount = combinations.filter(({ problem }) => problem).length;
  // The selected class may have been renamed or removed in the meantime.
  const impact =
    outcomes?.impacts.find((item) => item.impactBand === selectedImpact) ||
    outcomes?.impacts[0];

  return (
    <Card
      sx={{
        border: 1,
        borderColor: ({ palette }) => palette.light?.main || palette.divider,
        boxShadow: 1,
        borderRadius: 2,
        p: 2,
      }}
    >
      <RATypography variant="h6" fontWeight="bold" align="center" mb={2}>
        {t("configurations.outcomes.title")}
      </RATypography>

      {hasError && (
        <RATypography variant="body2" color="error" align="center">
          {t("configurations.outcomes.error")}
        </RATypography>
      )}

      {outcomes && combinations.length === 0 && (
        <RATypography variant="body2" color="text" align="center">
          {t("configurations.outcomes.noBands")}
        </RATypography>
      )}

      {combinations.length > 0 && (
        <>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            alignItems={{ md: "center" }}
            mb={2}
          >
            <RASelect
              label={t("configurations.outcomes.impact")}
              value={impact.impactBand}
              onChange={(event) => setSelectedImpact(event.target.value)}
              options={outcomes.impacts.map((item) => ({
                value: item.impactBand,
                label: `${item.impactBand} (${formatPercentage(
                  item.threshold
                )})`,
              }))}
              sx={{
                minWidth: 220,
                "& .MuiOutlinedInput-root": { height: 40 },
              }}
            />
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {OUTCOME_VIEWS.map((option) => (
                <Tooltip
                  key={option.field}
                  title={t(
                    `configurations.outcomes.views.${option.field}.info`
                  )}
                  arrow
                  placement="top"
                  describeChild
                >
                  <RAButton
                    size="small"
                    variant={option === view ? "contained" : "outlined"}
                    color={option === view ? "primary" : "secondary"}
                    aria-pressed={option === view}
                    onClick={() => setView(option)}
                  >
                    {t(`configurations.outcomes.views.${option.field}.label`)}
                  </RAButton>
                </Tooltip>
              ))}
            </Stack>
          </Stack>

          <OutcomeMatrix
            controlsBands={outcomes.controlsBands}
            likelihoodBands={outcomes.likelihoodBands}
            impact={impact}
            view={view}
          />

          {view.field === "equivalentK" && (
            <RATypography variant="body2" color="text" mt={1}>
              {t("configurations.outcomes.equivalentKNote")}
            </RATypography>
          )}
          {incompleteCount > 0 && (
            <RATypography variant="body2" color="error" mt={1}>
              {t("configurations.outcomes.incomplete", {
                count: incompleteCount,
              })}
            </RATypography>
          )}
        </>
      )}
    </Card>
  );
}

OutcomePreview.propTypes = {
  isReadOnly: PropTypes.bool,
};

OutcomePreview.defaultProps = { isReadOnly: false };

export default memo(OutcomePreview);
