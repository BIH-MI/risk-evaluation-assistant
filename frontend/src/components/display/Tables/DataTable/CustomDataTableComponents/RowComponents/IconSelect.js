import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import decimalIcon from "assets/images/icons/datatypes/decimalIcon.png";
import IconLabel from "components/display/IconLabel";
import RATypography from "components/display/RATypography";
import RASelect from "components/input/RASelect";
import { sxIconSelect, sxIconSelectMenu } from "./styles";

/** Icons made of dark lines, which would disappear on a dark background. */
const DARK_LINE_ICONS = [decimalIcon];

/**
 * Selects one of the values of an enumeration in a table cell. The table row holds
 * the value, so the cell always shows what will be saved.
 */
export default function IconSelect({
  value,
  options,
  icons,
  labelPath,
  fieldName,
  onCommit,
  isSuggested,
  disabledOptions,
  error,
  disabled,
}) {
  const { t } = useTranslation();
  const getLabel = (option) =>
    t(`${labelPath}.${option}`, { defaultValue: option });

  // A stored value that is no longer offered stays visible, and is saved unchanged,
  // until the user selects another one.
  const selectableValues =
    !value || options.includes(value) ? options : [...options, value];

  const renderOption = (option) => (
    <IconLabel
      icon={icons[option]}
      hasDarkLines={DARK_LINE_ICONS.includes(icons[option])}
    >
      <RATypography variant="caption" fontWeight="medium" noWrap>
        {getLabel(option)}
      </RATypography>
    </IconLabel>
  );

  return (
    <RASelect
      label="" // The column header names the field.
      value={value || ""}
      options={selectableValues.map((option) => ({
        value: option,
        label: renderOption(option),
        disabled: disabledOptions.includes(option),
        // Selecting the suggestion makes it the user's own choice.
        onClick:
          isSuggested && option === value ? () => onCommit(option) : undefined,
      }))}
      onChange={(event) => onCommit(event.target.value)}
      error={Boolean(error)}
      helperText={error}
      disabled={disabled}
      fullWidth
      inputProps={{
        "aria-label": value ? `${fieldName}: ${getLabel(value)}` : fieldName,
      }}
      SelectProps={{
        MenuProps: {
          // Turned off by the theme; the arrow keys start at the selected value.
          disableAutoFocusItem: false,
          MenuListProps: { "aria-label": fieldName },
          PaperProps: { sx: sxIconSelectMenu },
        },
      }}
      sx={sxIconSelect}
    />
  );
}

IconSelect.propTypes = {
  value: PropTypes.string,
  options: PropTypes.arrayOf(PropTypes.string).isRequired,
  icons: PropTypes.objectOf(PropTypes.string).isRequired,
  labelPath: PropTypes.string.isRequired, // Translation key without the value.
  fieldName: PropTypes.string.isRequired,
  onCommit: PropTypes.func,
  isSuggested: PropTypes.bool, // The value was not selected by a user.
  disabledOptions: PropTypes.arrayOf(PropTypes.string),
  error: PropTypes.string,
  disabled: PropTypes.bool,
};

IconSelect.defaultProps = {
  value: "",
  onCommit: () => {},
  isSuggested: false,
  disabledOptions: [],
  error: "",
  disabled: false,
};
