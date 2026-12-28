import React from "react";
import RATypography from "components/display/RATypography";
import { getAttributeScaleOption } from "utils/AttributeScale";

/** Score of the dataset assessment below a score that an activity overrides. */
function OriginalValueIndicator({ originalValue, field, scoringSystem, t }) {
  const option = getAttributeScaleOption(originalValue, field, scoringSystem);

  return (
    <RATypography
      variant="caption"
      color="text"
      sx={{
        fontSize: "0.65rem",
        lineHeight: 1.1,
        mt: 0.25,
        maxWidth: "116px",
        textAlign: "center",
        overflowWrap: "anywhere",
      }}
    >
      {t("dataSharingActivities.form.originalValue", {
        value: option?.label || originalValue,
      })}
    </RATypography>
  );
}

export default OriginalValueIndicator;
