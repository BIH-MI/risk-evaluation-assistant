import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import {
  MEASUREMENT_SCALE_ICONS,
  MeasurementScale,
  MeasurementScaleOptions,
  isCompatibleScale,
} from "utils/MeasurementScale";
import IconSelect from "./IconSelect";

/** Selects a measurement scale that fits the data type of the attribute. */
export function MeasurementScaleCell({
  value,
  dataType,
  onCommit,
  isSuggested,
  error,
  disabled,
}) {
  const { t } = useTranslation();

  return (
    <IconSelect
      // Attributes that were saved before scales were introduced have none.
      value={value || MeasurementScale.UNKNOWN}
      options={MeasurementScaleOptions}
      icons={MEASUREMENT_SCALE_ICONS}
      labelPath="attributeProfiling.scales"
      fieldName={t("attributeProfiling.statistics.measurementScale")}
      onCommit={onCommit}
      isSuggested={isSuggested}
      disabledOptions={MeasurementScaleOptions.filter(
        (scale) => !isCompatibleScale(dataType, scale)
      )}
      error={error}
      disabled={disabled}
    />
  );
}

MeasurementScaleCell.propTypes = {
  value: PropTypes.string,
  dataType: PropTypes.string.isRequired,
  onCommit: PropTypes.func,
  /** The value was detected and not selected by a user. */
  isSuggested: PropTypes.bool,
  /** Shown below the field if the scale has to be corrected. */
  error: PropTypes.string,
  disabled: PropTypes.bool,
};

MeasurementScaleCell.defaultProps = {
  value: "",
  onCommit: undefined,
  isSuggested: false,
  error: "",
  disabled: false,
};
