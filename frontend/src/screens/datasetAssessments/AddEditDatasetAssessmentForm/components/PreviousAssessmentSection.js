import React from "react";
import { MenuItem } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import RAButton from "components/input/RAButton";
import RAInput from "components/input/RAInput";
import {
  getPreviousAssessmentLabel,
  hasScoringSystemVersion,
} from "../utils/previousAssessment";

/**
 * Copies the scores of an earlier assessment of the dataset. All of them are listed, but
 * only those with the same scoring system can be copied.
 */
function PreviousAssessmentSection({
  previousAssessments,
  selectedAssessment,
  onSelectedAssessmentIdChange,
  scoringSystem,
  onCopyScores,
}) {
  const { t } = useTranslation();

  return (
    <RABox
      mb={3}
      display="flex"
      justifyContent="center"
      alignItems="flex-end"
      gap={2}
      flexWrap="wrap"
    >
      <RABox
        sx={{
          flex: "0 1 520px",
          minWidth: { xs: 260, sm: 320 },
          maxWidth: "100%",
        }}
      >
        <RATypography variant="caption" fontWeight="medium" display="block">
          {t("datasetAssessments.previousAssessments.label")}
        </RATypography>
        <RAInput
          select
          size="small"
          value={selectedAssessment.id}
          onChange={(event) => onSelectedAssessmentIdChange(event.target.value)}
          fullWidth
        >
          {previousAssessments.map((assessment) => (
            <MenuItem key={assessment.id} value={assessment.id}>
              <RATypography variant="body2" noWrap>
                {getPreviousAssessmentLabel(assessment)}
              </RATypography>
            </MenuItem>
          ))}
        </RAInput>
      </RABox>

      <RAButton
        variant="outlined"
        color="primary"
        onClick={onCopyScores}
        disabled={!hasScoringSystemVersion(selectedAssessment, scoringSystem)}
        sx={{
          minWidth: 112,
          display: "flex",
          alignItems: "center",
          gap: 0.75,
        }}
      >
        <DownloadIcon fontSize="small" />
        <RATypography variant="caption">
          {t("datasetAssessments.previousAssessments.applyValues")}
        </RATypography>
      </RAButton>
    </RABox>
  );
}

export default PreviousAssessmentSection;
