import PropTypes from "prop-types";
import { Trans, useTranslation } from "react-i18next";

import IconLabel from "components/display/IconLabel";
import RATypography from "components/display/RATypography";
import {
  RELEASE_MODEL_ICONS,
  getReleaseModelLabel,
  hasFixedAttackProbability,
} from "utils/releaseModel";
import { getCategoryClassification } from "../reportDataUtils";
import ClassificationText from "./shared/ClassificationText";
import ReportSectionCard from "./shared/ReportSectionCard";
import RiskPercentage from "./shared/RiskPercentage";

/**
 * Release model and the attack probability that follows from it. Only non-public
 * releases use the recipient assessment; the other models have a fixed value.
 */
export default function ContextRiskCard({ totalRiskResult }) {
  const { t } = useTranslation();
  const { releaseModel, contextRisk } = totalRiskResult;
  const unknownText = t("report.factors.unknown", "UNKNOWN");

  return (
    <ReportSectionCard
      title={t("report.summary.contextRiskTitle", "Context risk")}
    >
      <RATypography
        variant="body2"
        component="div"
        mb={2}
        sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
      >
        <strong>{t("report.releaseModel")}:</strong>
        <IconLabel icon={RELEASE_MODEL_ICONS[releaseModel]}>
          {getReleaseModelLabel(releaseModel, t)}
        </IconLabel>
      </RATypography>

      {!hasFixedAttackProbability(releaseModel) && (
        <RATypography variant="body2" component="div" mb={2}>
          {t("report.summary.assessedLevelFor", "The assessed level for")}{" "}
          <strong>{t("report.summary.controlsName", "Controls")}</strong>{" "}
          {t("report.summary.is", "is")}{" "}
          <ClassificationText
            classification={getCategoryClassification(
              totalRiskResult,
              "CONTROLS",
              unknownText
            )}
            isProtection
          />{" "}
          {t("report.summary.andThe", "and the")}{" "}
          <strong>{t("report.summary.likelihoodName", "Likelihood")}</strong>{" "}
          {t("report.summary.is", "is")}{" "}
          <ClassificationText
            classification={getCategoryClassification(
              totalRiskResult,
              "LIKELIHOOD",
              unknownText
            )}
          />
        </RATypography>
      )}

      {releaseModel && (
        <RATypography variant="body2" component="div">
          <Trans
            i18nKey={`report.summary.attackProbabilityBasis.${releaseModel}`}
            components={{
              probability: <RiskPercentage value={contextRisk?.numericValue} />,
            }}
          />
        </RATypography>
      )}
    </ReportSectionCard>
  );
}

ContextRiskCard.propTypes = {
  totalRiskResult: PropTypes.shape({
    releaseModel: PropTypes.string,
    categoryBreakdown: PropTypes.object,
    contextRisk: PropTypes.shape({ numericValue: PropTypes.number }),
  }).isRequired,
};
