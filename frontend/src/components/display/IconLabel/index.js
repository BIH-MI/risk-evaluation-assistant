import React from "react";
import PropTypes from "prop-types";
import { Box } from "@mui/material";

import { useMaterialUIController } from "context";

/**
 * Label with an icon in front of it. The icon is decorative, because the label has the
 * same meaning. Plain text looks like the text around it, so the label also fits into
 * headings, buttons and menus.
 */
export default function IconLabel({ icon, iconSize, hasDarkLines, children }) {
  const [{ darkMode }] = useMaterialUIController();

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        minWidth: 0,
        verticalAlign: "middle",
      }}
    >
      {icon && (
        <Box
          component="img"
          src={icon}
          alt=""
          sx={{
            width: iconSize,
            height: iconSize,
            flexShrink: 0,
            objectFit: "contain",
            // Makes dark lines light; the rotation gives back the original hues.
            filter:
              darkMode && hasDarkLines
                ? "invert(1) hue-rotate(180deg)"
                : "none",
          }}
        />
      )}
      {children}
    </Box>
  );
}

IconLabel.propTypes = {
  /** Without an icon, only the label is shown. */
  icon: PropTypes.string,
  iconSize: PropTypes.number,
  /** The lines of the icon would disappear on a dark background. */
  hasDarkLines: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

IconLabel.defaultProps = {
  icon: undefined,
  iconSize: 22,
  hasDarkLines: false,
};
