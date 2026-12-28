import React from "react";
import PropTypes from "prop-types";
import { Tooltip } from "@mui/material";

import RATypography from "components/display/RATypography";

// A comma would be ambiguous: values can contain decimal commas.
const EXAMPLE_SEPARATOR = " · ";

/**
 * Example values of an attribute; cut off, and complete on hover. They are never
 * stored, so only a CSV file that was read in this form has some.
 */
export default function ExampleValues({ examples }) {
  const text = examples.join(EXAMPLE_SEPARATOR);

  return (
    <Tooltip title={text} placement="top" arrow>
      <RATypography variant="caption" color="text" display="block" noWrap>
        {text || "—"}
      </RATypography>
    </Tooltip>
  );
}

ExampleValues.propTypes = {
  examples: PropTypes.arrayOf(PropTypes.string),
};

ExampleValues.defaultProps = {
  examples: [],
};
