import PropTypes from "prop-types";

import RATypography from "components/display/RATypography";
import { formatPercentage } from "utils/formatNumber";

/** Fraction as a bold percentage within a sentence. */
export default function RiskPercentage({ value }) {
  return (
    <RATypography
      variant="body2"
      component="span"
      fontWeight="bold"
      ml={1}
      color="inherit"
    >
      {formatPercentage(value)}
    </RATypography>
  );
}

RiskPercentage.propTypes = {
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
};

RiskPercentage.defaultProps = {
  value: null,
};
