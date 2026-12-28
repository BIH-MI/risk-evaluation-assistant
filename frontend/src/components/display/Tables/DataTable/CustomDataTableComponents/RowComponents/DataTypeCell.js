import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import booleanIcon from "assets/images/icons/datatypes/booleanIcon.png";
import dateIcon from "assets/images/icons/datatypes/dateIcon.png";
import decimalIcon from "assets/images/icons/datatypes/decimalIcon.png";
import geolocationIcon from "assets/images/icons/datatypes/geolocationIcon.png";
import integerIcon from "assets/images/icons/datatypes/integerIcon.png";
import stringIcon from "assets/images/icons/datatypes/stringIcon.png";
import { DataTypeOptions } from "utils/DataType";
import IconSelect from "./IconSelect";

const DATA_TYPE_ICONS = {
  BOOLEAN: booleanIcon,
  DATE: dateIcon, // Not offered for selection, but stored datasets can have it.
  DATETIME: dateIcon,
  DECIMAL: decimalIcon,
  GEOSPATIAL: geolocationIcon,
  INTEGER: integerIcon,
  STRING: stringIcon,
};

/** Selects the technical data type of an attribute. */
export function DataTypeCell({ value, onCommit, disabled }) {
  const { t } = useTranslation();

  return (
    <IconSelect
      value={value}
      options={DataTypeOptions}
      icons={DATA_TYPE_ICONS}
      labelPath="attributeProfiling.dataTypes"
      fieldName={t("attributeProfiling.statistics.dataType")}
      onCommit={onCommit}
      disabled={disabled}
    />
  );
}

DataTypeCell.propTypes = {
  value: PropTypes.string,
  onCommit: PropTypes.func,
  disabled: PropTypes.bool,
};

DataTypeCell.defaultProps = {
  value: "",
  onCommit: undefined,
  disabled: false,
};
