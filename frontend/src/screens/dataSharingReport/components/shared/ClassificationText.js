import PropTypes from "prop-types";

import RATypography from "components/display/RATypography";
import { getRiskColor } from "utils/riskColors";

/** Risk class in its color; high classes of protective categories are green. */
export default function ClassificationText({ classification, isProtection }) {
  const text = classification || "UNKNOWN";
  const displayText =
    text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

  return (
    <RATypography
      variant="body2"
      component="span"
      fontWeight="bold"
      sx={{ color: getRiskColor(text, { isProtection }), mx: 0.5 }}
    >
      {displayText}
    </RATypography>
  );
}

ClassificationText.propTypes = {
  classification: PropTypes.string,
  isProtection: PropTypes.bool,
};

ClassificationText.defaultProps = {
  classification: "UNKNOWN",
  isProtection: false,
};
