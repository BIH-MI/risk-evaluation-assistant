import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RAButton from "components/input/RAButton";
import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import {
  getCategoryClassification,
  isBlankValue,
  percentageToRiskThreshold,
  riskThresholdToPercentage,
} from "../reportDataUtils";
import ClassificationText from "./shared/ClassificationText";
import ReportSectionCard from "./shared/ReportSectionCard";
import RiskPercentage from "./shared/RiskPercentage";

/**
 * Impact class with the configured overall risk threshold and the threshold that
 * was actually applied, which can be a manual one.
 */
export default function OverallThresholdCard({
  totalRiskResult,
  temporaryThreshold,
  onTemporaryThresholdChange,
  thresholdSource,
  canSaveThreshold,
  onSaveThreshold,
  isSavingThreshold,
}) {
  const { t } = useTranslation();

  const {
    threshold: effectiveThreshold,
    configuredThreshold,
    incompleteReasons,
  } = totalRiskResult;
  const displayedThreshold = riskThresholdToPercentage(
    temporaryThreshold ?? effectiveThreshold
  );

  const handleThresholdCommit = (value) => {
    // Leaving the field without a change does not override the threshold.
    if (!isBlankValue(value) && Number(value) === Number(displayedThreshold)) {
      return;
    }

    onTemporaryThresholdChange(percentageToRiskThreshold(value));
  };

  return (
    <ReportSectionCard
      title={t("report.summary.overallRiskTitle", "Overall risk")}
    >
      <RATypography variant="body2" component="div">
        {t("report.summary.assessedLevelFor", "The assessed level for")}{" "}
        <strong>{t("report.summary.impactName", "Impact")}</strong>{" "}
        {t("report.summary.is", "is")}{" "}
        <ClassificationText
          classification={getCategoryClassification(
            totalRiskResult,
            "IMPACT",
            t("report.factors.unknown", "UNKNOWN")
          )}
        />{" "}
        {t("report.summary.andRecommendedThreshold", "and the recommended")}{" "}
        <strong>
          {t("report.summary.overallThreshold", "overall risk threshold")}
        </strong>{" "}
        {t("report.summary.is", "is")}{" "}
        <RiskPercentage value={configuredThreshold} />
      </RATypography>

      <RABox
        display="flex"
        alignItems="center"
        flexWrap="wrap"
        columnGap={2}
        rowGap={1}
        mt={3}
        data-html2canvas-ignore="true"
      >
        <RATypography variant="body2" component="span">
          {t("report.summary.youCanDefine", "You can define a")}{" "}
          <strong>
            {t(
              "report.summary.targetRiskLabel",
              "different overall risk threshold"
            )}
          </strong>
        </RATypography>

        <RABox width={130} display="inline-block">
          <OnBlurRAInput
            label={t("report.summary.thresholdInputLabel", "Threshold (%)")}
            // Shows the applied threshold if the user empties the field without
            // having changed the threshold before.
            placeholder={displayedThreshold}
            type="number"
            value={displayedThreshold}
            onCommit={handleThresholdCommit}
            fullWidth
            sx={({ palette }) => ({
              bgcolor: palette.background.default,
              "& .MuiOutlinedInput-root": { height: 40 },
            })}
          />
        </RABox>

        {canSaveThreshold && thresholdSource !== "thresholdConfigured" && (
          <RAButton
            variant="outlined"
            size="small"
            disabled={
              isSavingThreshold ||
              incompleteReasons.includes("MANUAL_THRESHOLD_INVALID")
            }
            onClick={onSaveThreshold}
          >
            {isSavingThreshold
              ? t("common.saving")
              : thresholdSource === "thresholdTemporary"
              ? t("report.summary.saveThreshold")
              : t("report.summary.removeThreshold")}
          </RAButton>
        )}
      </RABox>

      <RATypography variant="body2" component="div" mt={2}>
        {t("report.summary.selectedThreshold")}:
        <RiskPercentage value={effectiveThreshold} />
        {temporaryThreshold !== null && (
          <strong> ({t("report.summary.thresholdTemporary")})</strong>
        )}
      </RATypography>
    </ReportSectionCard>
  );
}

OverallThresholdCard.propTypes = {
  totalRiskResult: PropTypes.shape({
    categoryBreakdown: PropTypes.object,
    threshold: PropTypes.number,
    configuredThreshold: PropTypes.number,
    incompleteReasons: PropTypes.arrayOf(PropTypes.string).isRequired,
  }).isRequired,
  temporaryThreshold: PropTypes.number,
  onTemporaryThresholdChange: PropTypes.func.isRequired,
  thresholdSource: PropTypes.oneOf([
    "thresholdTemporary",
    "thresholdSaved",
    "thresholdConfigured",
  ]).isRequired,
  canSaveThreshold: PropTypes.bool.isRequired,
  onSaveThreshold: PropTypes.func.isRequired,
  isSavingThreshold: PropTypes.bool.isRequired,
};

OverallThresholdCard.defaultProps = {
  temporaryThreshold: null,
};
