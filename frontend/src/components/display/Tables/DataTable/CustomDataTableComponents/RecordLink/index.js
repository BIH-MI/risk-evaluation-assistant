import React from "react";
import { Link as RouterLink } from "react-router-dom";
import Link from "@mui/material/Link";

import { useMaterialUIController } from "context";

/**
 * Makes a table cell's content a link to the record's read-only view.
 */
export default function RecordLink({ to, children }) {
  const [{ darkMode }] = useMaterialUIController();

  return (
    <Link
      component={RouterLink}
      to={to}
      underline="hover"
      sx={{
        display: "block",
        minWidth: 0,
        // The text, its underline on hover, and the focus outline share this color.
        color: darkMode ? "white.main" : "dark.main",
        "& .MuiTypography-root": { color: "inherit" },
        "&:focus-visible": {
          outline: "2px solid currentColor",
          outlineOffset: 2,
        },
      }}
    >
      {children}
    </Link>
  );
}
