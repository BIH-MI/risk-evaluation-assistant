import React from "react";
import { Link as RouterLink } from "react-router-dom";
import Link from "@mui/material/Link";

/**
 * Makes a table cell's content a link to the record's read-only view.
 */
export default function RecordLink({ to, children }) {
  return (
    <Link
      component={RouterLink}
      to={to}
      underline="hover"
      sx={{
        display: "block",
        minWidth: 0,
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
