import { useMaterialUIController } from "context";
import PropTypes from "prop-types";
import { forwardRef } from "react";
import RAButtonRoot from "./RAButtonRoot";

const RAButton = forwardRef(
  (
    {
      color: colorProp,
      variant,
      size,
      circular,
      iconOnly,
      children,
      ...rest
    },
    ref
  ) => {
    const [controller] = useMaterialUIController();
    const { darkMode, sidenavColor } = controller;

    // Without a color of its own, a button has the color that the user selected for the
    // sidebar.
    const color = colorProp || sidenavColor;

    return (
      <RAButtonRoot
        {...rest}
        ref={ref}
        color={color}
        variant={variant === "gradient" ? "contained" : variant}
        size={size}
        ownerState={{ color, variant, size, circular, iconOnly, darkMode }}
      >
        {children}
      </RAButtonRoot>
    );
  }
);

RAButton.defaultProps = {
  size: "medium",
  variant: "contained",
  color: undefined,
  circular: false,
  iconOnly: false,
};

RAButton.propTypes = {
  size: PropTypes.oneOf(["small", "medium", "large"]),
  variant: PropTypes.oneOf(["text", "contained", "outlined", "gradient"]),
  color: PropTypes.oneOf([
    "white",
    "primary",
    "secondary",
    "info",
    "success",
    "warning",
    "error",
    "light",
    "dark",
  ]),
  circular: PropTypes.bool,
  iconOnly: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

export default RAButton;
