import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import { formatRequirementValue } from "../reportRequirements";
import ReportSectionCard from "./shared/ReportSectionCard";
import RiskPercentage from "./shared/RiskPercentage";

/** Threshold, class size, and data-risk metric that the release model requires. */
export default function RequirementsCard({ totalRiskResult }) {
  const { t } = useTranslation();
  const { recommendation } = totalRiskResult;
  const text = (key) => t(`report.requirements.${key}`);

  // Only a limit on the maximum risk determines k. With an average risk limit, the
  // class size is an independent safeguard.
  const rows =
    recommendation.riskMetric === "MAXIMUM_RISK"
      ? [
          { label: text("classSizeK"), value: recommendation.minimumK },
          { label: text("riskMetric"), value: text("maximumRiskMetric") },
        ]
      : [
          {
            label: text("classSize"),
            value:
              recommendation.minimumEquivalenceClassSize ??
              text("safeguardSwitchedOff"),
          },
          { label: text("riskMetric"), value: text("strictAverageRisk") },
        ];

  return (
    <ReportSectionCard title={t("report.requirements.title")}>
      <RATypography variant="body2" component="div">
        {t("report.summary.theRecommended", "The recommended")}{" "}
        <strong>
          {t("report.summary.riskThresholdAnon", "anonymization threshold")}
        </strong>{" "}
        {t("report.summary.is", "is")}{" "}
        <RiskPercentage value={recommendation.maximumDataRisk} />
      </RATypography>

      {rows.map((row) => (
        <RATypography key={row.label} variant="body2" component="div" mt={2}>
          {row.label}: <strong>{formatRequirementValue(row)}</strong>
        </RATypography>
      ))}
    </ReportSectionCard>
  );
}

RequirementsCard.propTypes = {
  totalRiskResult: PropTypes.shape({
    recommendation: PropTypes.shape({
      riskMetric: PropTypes.string,
      maximumDataRisk: PropTypes.number,
      minimumK: PropTypes.number,
      minimumEquivalenceClassSize: PropTypes.number,
    }).isRequired,
  }).isRequired,
};
