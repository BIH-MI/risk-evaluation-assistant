import { forwardRef } from "react";

import PropTypes from "prop-types";

import RAInputRoot from "components/input/RAInput/RAInputRoot";

const RAInput = forwardRef(
  ({ error, success, disabled, InputProps, ...rest }, ref) => (
    <RAInputRoot
      {...rest}
      ref={ref}
      // A disabled field ignores the mouse and keeps its colors, so its value stays
      // readable (see RAInputRoot). Read-only also blocks changes with the keyboard.
      InputProps={{ ...InputProps, readOnly: disabled || InputProps?.readOnly }}
      ownerState={{ error, success, disabled }}
    />
  )
);

RAInput.defaultProps = {
  error: false,
  success: false,
  disabled: false,
};

RAInput.propTypes = {
  error: PropTypes.bool,
  success: PropTypes.bool,
  disabled: PropTypes.bool,
};

export default RAInput;
