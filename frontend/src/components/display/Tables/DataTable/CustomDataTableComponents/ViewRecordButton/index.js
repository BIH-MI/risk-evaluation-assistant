import React from "react";
import { Link as RouterLink } from "react-router-dom";
import Tooltip from "@mui/material/Tooltip";
import { ViewIconButton } from "components/input/RAButton/FixStyledButtons";

/**
 * Eye button for a table's actions column that opens the record's read-only view.
 * Available on every row, including rows someone else is editing.
 */
export default function ViewRecordButton({ to, title }) {
  return (
    <Tooltip title={title} arrow>
      <span>
        <ViewIconButton
          size="small"
          component={RouterLink}
          to={to}
          aria-label={title}
        />
      </span>
    </Tooltip>
  );
}
