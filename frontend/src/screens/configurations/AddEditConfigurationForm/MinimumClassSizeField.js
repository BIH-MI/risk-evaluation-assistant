import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RAInput from "components/input/RAInput";

/** Suggested by REA for new configurations; not a requirement of IPC 2025. */
export const DEFAULT_MINIMUM_CLASS_SIZE = 3;

// A class with a single record would not hide this record in a group.
const LOWEST_MINIMUM_CLASS_SIZE = 2;

export const isMinimumClassSizeValid = (size) =>
  Number.isInteger(size) && size >= LOWEST_MINIMUM_CLASS_SIZE;

/**
 * Mandatory safeguard for non-public releases. Configurations that were stored
 * without it have no value until an administrator enters one.
 */
export default function MinimumClassSizeField({ value, isReadOnly, onChange }) {
  const { t } = useTranslation();
  const isValid = isReadOnly || isMinimumClassSizeValid(value);

  return (
    <RAInput
      label={t("configurations.minimumClassSize.label")}
      type="number"
      required
      fullWidth
      disabled={isReadOnly}
      value={value ?? ""}
      inputProps={{
        min: LOWEST_MINIMUM_CLASS_SIZE,
        step: 1,
        // Required for the publication only. The browser would otherwise prevent that a
        // draft without a value is saved.
        required: false,
      }}
      error={!isValid}
      helperText={
        isValid
          ? ""
          : t("configurations.minimumClassSize.invalid", {
              minimum: LOWEST_MINIMUM_CLASS_SIZE,
            })
      }
      onChange={(event) =>
        onChange(event.target.value === "" ? "" : Number(event.target.value))
      }
    />
  );
}

MinimumClassSizeField.propTypes = {
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  isReadOnly: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
};

MinimumClassSizeField.defaultProps = { value: null, isReadOnly: false };
