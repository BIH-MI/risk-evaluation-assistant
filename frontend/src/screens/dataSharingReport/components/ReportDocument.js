import PropTypes from "prop-types";
import { useTheme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import FormLoading from "components/feedback/FormLoading";
import AttributeLevelAssessment from "./AttributeLevelAssessment";
import AttributeThresholdControls from "./AttributeThresholdControls";
import GeneralInfo from "./GeneralInfo";
import RiskAnalysisSummary from "./RiskAnalysisSummary";
import RiskFactors from "./RiskFactors";
import ReportResultSection from "./shared/ReportResultSection";
import ReportSectionTitle from "./shared/ReportSectionTitle";

/** Lays out the report sections, also for the PDF with its page breaks. */
export default function ReportDocument({
  containerRef,
  className,
  activity,
  datasetAssessment,
  recipientAssessment,
  datasetConfiguration,
  recipientConfiguration,
  attributeScoringSystem,
  effectiveTables,
  totalRiskResult,
  isComputing,
  isLoadingReportData,
  temporaryThreshold,
  thresholdSource,
  canSaveThreshold,
  isSavingThreshold,
  identifiabilityThreshold,
  sensitivityThreshold,
  savedAttributeThresholds,
  identifiabilityRange,
  sensitivityRange,
  updateTemporaryThreshold,
  saveRiskThreshold,
  updateIdentifiabilityThreshold,
  updateSensitivityThreshold,
}) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const hasRiskBreakdown = Boolean(totalRiskResult?.categoryBreakdown);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        // Set here, because the PDF would otherwise take over the color of the page.
        color: palette.text.primary,
        backgroundColor: palette.background.default,
        minHeight: "100vh",
        padding: "20px",
      }}
    >
      <RABox
        p={4}
        sx={{
          maxWidth: 1000,
          mx: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        <RATypography variant="h4" fontWeight="bold" textAlign="center">
          {activity?.name || t("report.title")}
        </RATypography>

        {isLoadingReportData ? (
          <FormLoading
            message={t("report.loading", "Loading report...")}
            minHeight={150}
          />
        ) : (
          activity && (
            <GeneralInfo
              activity={activity}
              datasetAssessment={datasetAssessment}
              recipientAssessment={recipientAssessment}
              datasetConfiguration={datasetConfiguration}
              recipientConfiguration={recipientConfiguration}
              attributeScoringSystem={attributeScoringSystem}
            />
          )
        )}

        <div className="html2pdf__page-break" />

        <ReportResultSection
          title={t("report.riskFactorsBreakdown")}
          isComputing={isComputing}
          hasRiskBreakdown={hasRiskBreakdown}
        >
          <RiskFactors totalRiskResult={totalRiskResult} />
        </ReportResultSection>

        <div className="html2pdf__page-break" />

        <ReportResultSection
          title={t("report.riskAnalysisSummary")}
          isComputing={isComputing}
          hasRiskBreakdown={hasRiskBreakdown}
        >
          <RiskAnalysisSummary
            totalRiskResult={totalRiskResult}
            temporaryThreshold={temporaryThreshold}
            onTemporaryThresholdChange={updateTemporaryThreshold}
            thresholdSource={thresholdSource}
            canSaveThreshold={canSaveThreshold}
            onSaveThreshold={saveRiskThreshold}
            isSavingThreshold={isSavingThreshold}
          />
        </ReportResultSection>
      </RABox>

      <div className="html2pdf__page-break" />

      <RABox pt={8} px={4} sx={{ maxWidth: 1400, mx: "auto" }}>
        <ReportSectionTitle className="avoid-break">
          {t("report.attributeLevelAssessment")}
        </ReportSectionTitle>

        <AttributeThresholdControls
          identifiabilityThreshold={identifiabilityThreshold}
          sensitivityThreshold={sensitivityThreshold}
          identifiabilityRange={identifiabilityRange}
          sensitivityRange={sensitivityRange}
          onIdentifiabilityThresholdChange={updateIdentifiabilityThreshold}
          onSensitivityThresholdChange={updateSensitivityThreshold}
        />

        <AttributeLevelAssessment
          effectiveTables={effectiveTables}
          identifiabilityThreshold={identifiabilityThreshold}
          sensitivityThreshold={sensitivityThreshold}
          savedAttributeThresholds={savedAttributeThresholds}
          scoringSystem={attributeScoringSystem}
        />
      </RABox>
    </div>
  );
}

const rangeType = PropTypes.shape({
  min: PropTypes.number.isRequired,
  max: PropTypes.number.isRequired,
});

ReportDocument.propTypes = {
  containerRef: PropTypes.oneOfType([
    PropTypes.func,
    PropTypes.shape({ current: PropTypes.any }),
  ]),
  className: PropTypes.string,
  activity: PropTypes.object,
  datasetAssessment: PropTypes.object,
  recipientAssessment: PropTypes.object,
  datasetConfiguration: PropTypes.object,
  recipientConfiguration: PropTypes.object,
  attributeScoringSystem: PropTypes.object.isRequired,
  effectiveTables: PropTypes.arrayOf(PropTypes.object).isRequired,
  totalRiskResult: PropTypes.object,
  isComputing: PropTypes.bool.isRequired,
  isLoadingReportData: PropTypes.bool.isRequired,
  temporaryThreshold: PropTypes.number,
  thresholdSource: PropTypes.string.isRequired,
  canSaveThreshold: PropTypes.bool.isRequired,
  isSavingThreshold: PropTypes.bool.isRequired,
  identifiabilityThreshold: PropTypes.string.isRequired,
  sensitivityThreshold: PropTypes.string.isRequired,
  savedAttributeThresholds: PropTypes.object,
  identifiabilityRange: rangeType.isRequired,
  sensitivityRange: rangeType.isRequired,
  updateTemporaryThreshold: PropTypes.func.isRequired,
  saveRiskThreshold: PropTypes.func.isRequired,
  updateIdentifiabilityThreshold: PropTypes.func.isRequired,
  updateSensitivityThreshold: PropTypes.func.isRequired,
};

ReportDocument.defaultProps = {
  containerRef: null,
  className: "",
  activity: null,
  datasetAssessment: null,
  recipientAssessment: null,
  datasetConfiguration: null,
  recipientConfiguration: null,
  totalRiskResult: null,
  temporaryThreshold: null,
  savedAttributeThresholds: null,
};
