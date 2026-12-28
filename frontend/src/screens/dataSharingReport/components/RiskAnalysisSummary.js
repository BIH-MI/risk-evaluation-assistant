import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { formatDate } from "utils/formatDate";
import { formatPercentage } from "utils/formatNumber";
import ContextRiskCard from "./ContextRiskCard";
import IncompleteAssessmentCard from "./IncompleteAssessmentCard";
import OverallThresholdCard from "./OverallThresholdCard";
import RequirementsCard from "./RequirementsCard";

/** Result that was recorded before a methodology update changed the assessment. */
function PreviousResult({ previousResult }) {
  const { t, i18n } = useTranslation();

  return (
    <RATypography variant="body2" component="div" color="text" mt={1}>
      {t("report.summary.previousResult", {
        date: formatDate(previousResult.recordedAt, i18n.language),
        threshold: formatPercentage(previousResult.threshold),
        contextRisk: formatPercentage(previousResult.contextRisk),
        anonymizationThreshold: formatPercentage(
          previousResult.maximumDataRisk
        ),
        impact: previousResult.impactClassification || "—",
        controls: previousResult.controlsClassification || "—",
        likelihood: previousResult.likelihoodClassification || "—",
      })}
    </RATypography>
  );
}

PreviousResult.propTypes = {
  previousResult: PropTypes.object.isRequired,
};

/** Overall threshold, context, and the requirements that follow from both. */
export default function RiskAnalysisSummary({
  totalRiskResult,
  ...thresholdProps
}) {
  const { t } = useTranslation();

  if (!totalRiskResult) return null;

  const {
    recommendation,
    incompleteReasons,
    outdatedConfiguration,
    previousResult,
  } = totalRiskResult;

  return (
    <RABox display="flex" flexDirection="column" gap={1}>
      <OverallThresholdCard
        totalRiskResult={totalRiskResult}
        {...thresholdProps}
      />
      <ContextRiskCard totalRiskResult={totalRiskResult} />
      {recommendation ? (
        <RequirementsCard totalRiskResult={totalRiskResult} />
      ) : (
        <IncompleteAssessmentCard reasons={incompleteReasons} />
      )}

      {outdatedConfiguration && (
        <RATypography variant="body2" component="div" mt={1}>
          {t("report.summary.outdatedConfiguration")}
        </RATypography>
      )}
      {previousResult && <PreviousResult previousResult={previousResult} />}
    </RABox>
  );
}

RiskAnalysisSummary.propTypes = {
  totalRiskResult: PropTypes.shape({
    recommendation: PropTypes.object,
    incompleteReasons: PropTypes.arrayOf(PropTypes.string),
    outdatedConfiguration: PropTypes.bool,
    previousResult: PropTypes.object,
  }),
};

RiskAnalysisSummary.defaultProps = {
  totalRiskResult: null,
};
