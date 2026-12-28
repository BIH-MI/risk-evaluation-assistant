import React from "react";
import PropTypes from "prop-types";
import {
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import { formatNumber, formatPercentage } from "utils/formatNumber";

// The darkest shade still leaves enough contrast for the dark cell text.
const LIGHTEST_SHADE = 0.08;
const DARKEST_SHADE = 0.55;

const getShade = (theme, strictness) =>
  alpha(
    theme.palette.primary.main,
    LIGHTEST_SHADE + (DARKEST_SHADE - LIGHTEST_SHADE) * strictness
  );

/** One combination of recipient classes; the tooltip shows the calculation. */
function OutcomeCell({ outcome, threshold, view }) {
  const { t } = useTranslation();
  const value = outcome[view.field];
  const isAvailable = value !== null && value !== undefined;

  const explanation = outcome.problem
    ? t(`report.incomplete.reasons.${outcome.problem}`)
    : t("configurations.outcomes.cellDetails", {
        controls: outcome.controlsBand,
        likelihood: outcome.likelihoodBand,
        threshold: formatPercentage(threshold),
        attackProbability: formatPercentage(outcome.attackProbability),
        result: formatPercentage(outcome.anonymizationThreshold),
        k: formatNumber(outcome.equivalentK),
      });

  return (
    <Tooltip title={explanation} arrow describeChild>
      <TableCell
        align="center"
        sx={{
          border: 2,
          borderColor: ({ palette }) => palette.background.default,
          backgroundColor: (theme) =>
            isAvailable
              ? getShade(theme, view.getStrictness(value))
              : "transparent",
        }}
      >
        <RATypography variant="body2">{view.format(value)}</RATypography>
      </TableCell>
    </Tooltip>
  );
}

OutcomeCell.propTypes = {
  outcome: PropTypes.shape({
    controlsBand: PropTypes.string,
    likelihoodBand: PropTypes.string,
    attackProbability: PropTypes.number,
    anonymizationThreshold: PropTypes.number,
    equivalentK: PropTypes.number,
    problem: PropTypes.string,
  }).isRequired,
  threshold: PropTypes.number,
  view: PropTypes.object.isRequired,
};

OutcomeCell.defaultProps = { threshold: null };

/**
 * Heatmap for one impact class. Its rows and columns follow the classes of the
 * configuration, so any number of classes is supported.
 */
export default function OutcomeMatrix({
  controlsBands,
  likelihoodBands,
  impact,
  view,
}) {
  const { t } = useTranslation();

  return (
    <>
      <TableContainer>
        <Table size="small">
          <TableHead sx={{ display: "table-header-group" }}>
            <TableRow>
              <TableCell>
                <RATypography variant="caption" fontWeight="bold">
                  {t("configurations.outcomes.axes")}
                </RATypography>
              </TableCell>
              {likelihoodBands.map((band) => (
                <TableCell key={band} align="center">
                  <RATypography variant="button" fontWeight="bold">
                    {band}
                  </RATypography>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {controlsBands.map((controlsBand) => (
              <TableRow key={controlsBand}>
                <TableCell component="th" scope="row">
                  <RATypography variant="button" fontWeight="bold">
                    {controlsBand}
                  </RATypography>
                </TableCell>
                {impact.outcomes
                  .filter((outcome) => outcome.controlsBand === controlsBand)
                  .map((outcome) => (
                    <OutcomeCell
                      key={outcome.likelihoodBand}
                      outcome={outcome}
                      threshold={impact.threshold}
                      view={view}
                    />
                  ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        justifyContent="flex-end"
        mt={1}
      >
        <RATypography variant="caption" color="text">
          {t("configurations.outcomes.lessStrict")}
        </RATypography>
        <Box
          sx={{
            width: 120,
            height: 10,
            borderRadius: 1,
            background: (theme) =>
              `linear-gradient(to right, ${getShade(theme, 0)}, ${getShade(
                theme,
                1
              )})`,
          }}
        />
        <RATypography variant="caption" color="text">
          {t("configurations.outcomes.stricter")}
        </RATypography>
      </Stack>
    </>
  );
}

OutcomeMatrix.propTypes = {
  controlsBands: PropTypes.arrayOf(PropTypes.string).isRequired,
  likelihoodBands: PropTypes.arrayOf(PropTypes.string).isRequired,
  impact: PropTypes.shape({
    threshold: PropTypes.number,
    outcomes: PropTypes.arrayOf(PropTypes.object).isRequired,
  }).isRequired,
  view: PropTypes.object.isRequired,
};
