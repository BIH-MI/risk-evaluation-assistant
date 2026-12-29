import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Grid } from "@mui/material";

import RABox from "components/layout/RABox";
import RAInput from "components/input/RAInput";
import RATypography from "components/display/RATypography";
import { formatScoreRange } from "utils/AttributeScale";

/** A range is only known when all score options of its dimensions are valid. */
const formatRange = (range) =>
  range.isComplete ? formatScoreRange(range) : "–";

export default function ThresholdsSection({
  form,
  errors,
  showErrors,
  ranges,
  onChange,
}) {
  const { t } = useTranslation();

  return (
    <RABox>
      <RATypography variant="h6" mb={1}>
        {t("attributeScoringSystems.form.thresholds")}
      </RATypography>
      <RATypography variant="caption" color="text" display="block" mb={2}>
        {t("attributeScoringSystems.form.attainableRanges", {
          identifiability: formatRange(ranges.identifiability),
          sensitivity: formatRange(ranges.sensitivity),
        })}
      </RATypography>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <RAInput
            label={t(
              "attributeScoringSystems.form.identifiabilityThresholdLabel"
            )}
            type="number"
            value={form.defaultIdentifiabilityThreshold}
            onChange={(event) =>
              onChange("defaultIdentifiabilityThreshold", event.target.value)
            }
            inputProps={{
              min: ranges.identifiability.min,
              max: ranges.identifiability.max,
              step: "any",
            }}
            fullWidth
            error={showErrors && Boolean(errors.identifiability)}
            helperText={showErrors ? errors.identifiability : ""}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <RAInput
            label={t("attributeScoringSystems.form.sensitivityThresholdLabel")}
            type="number"
            value={form.defaultSensitivityThreshold}
            onChange={(event) =>
              onChange("defaultSensitivityThreshold", event.target.value)
            }
            inputProps={{
              min: ranges.sensitivity.min,
              max: ranges.sensitivity.max,
              step: "any",
            }}
            fullWidth
            error={showErrors && Boolean(errors.sensitivity)}
            helperText={showErrors ? errors.sensitivity : ""}
          />
        </Grid>
      </Grid>
    </RABox>
  );
}

const rangePropType = PropTypes.shape({
  min: PropTypes.number,
  max: PropTypes.number,
  isComplete: PropTypes.bool.isRequired,
});

ThresholdsSection.propTypes = {
  form: PropTypes.shape({
    defaultIdentifiabilityThreshold: PropTypes.string.isRequired,
    defaultSensitivityThreshold: PropTypes.string.isRequired,
  }).isRequired,
  errors: PropTypes.object.isRequired,
  showErrors: PropTypes.bool.isRequired,
  ranges: PropTypes.shape({
    identifiability: rangePropType.isRequired,
    sensitivity: rangePropType.isRequired,
  }).isRequired,
  onChange: PropTypes.func.isRequired,
};
