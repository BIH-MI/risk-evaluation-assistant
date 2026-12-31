import React from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "@mui/material/Tooltip";
import { ForkIconButton } from "components/input/RAButton/FixStyledButtons";

/** Button for a table's actions column that creates a copy of the record. */
export default function CopyRecordButton({ onClick }) {
  const { t } = useTranslation();
  const title = t("common.copy.title");

  return (
    <Tooltip title={title} arrow>
      <span>
        <ForkIconButton size="small" onClick={onClick} aria-label={title} />
      </span>
    </Tooltip>
  );
}
