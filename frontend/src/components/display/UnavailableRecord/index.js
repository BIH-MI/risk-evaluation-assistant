import { Tooltip } from "@mui/material";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import RABox from "components/layout/RABox";

/** Takes the place of a linked record that the user may not view. */
export default function UnavailableRecord() {
  const { t } = useTranslation();

  return (
    <Tooltip title={t("common.unavailableRecord.explanation")} arrow>
      <RABox display="inline-flex" alignItems="center" gap={0.5}>
        <VisibilityOffIcon fontSize="small" color="disabled" />
        <RATypography variant="caption" color="text">
          {t("common.unavailableRecord.label")}
        </RATypography>
      </RABox>
    </Tooltip>
  );
}
