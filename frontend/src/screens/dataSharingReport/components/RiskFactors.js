import PropTypes from "prop-types";
import { Grid } from "@mui/material";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { RISK_CHART_COLORS } from "utils/riskChartColors";
import { RISK_CATEGORY_CODES } from "../reportDataUtils";
import RiskFactorCard from "./RiskFactorCard";

const RISK_FACTOR_LEGEND_ITEMS = [
  {
    key: "positive",
    color: RISK_CHART_COLORS.positive,
    translationKey: "report.factors.positive",
    fallbackLabel: "Positive Impact",
  },
  {
    key: "neutral",
    color: RISK_CHART_COLORS.neutral,
    translationKey: "report.factors.neutral",
    fallbackLabel: "Neutral Impact",
  },
  {
    key: "negative",
    color: RISK_CHART_COLORS.negative,
    translationKey: "report.factors.negative",
    fallbackLabel: "Negative Impact",
  },
  {
    key: "highRiskTrigger",
    color: RISK_CHART_COLORS.highRiskTrigger,
    translationKey: "report.factors.highRiskTrigger",
    fallbackLabel: "High Risk Trigger",
    suffix: " (⚠️)",
  },
];

function RiskFactorLegend() {
  const { t } = useTranslation();

  return (
    <RABox
      display="flex"
      justifyContent="center"
      gap={3}
      mt={4}
      mb={2}
      flexWrap="wrap"
    >
      {RISK_FACTOR_LEGEND_ITEMS.map((item) => (
        <RABox key={item.key} display="flex" alignItems="center" gap={1}>
          <RABox
            width={14}
            height={14}
            borderRadius="2px"
            bgColor={item.color}
          />
          <RATypography variant="caption" fontWeight="medium">
            {t(item.translationKey, item.fallbackLabel)}
            {item.suffix || ""}
          </RATypography>
        </RABox>
      ))}
    </RABox>
  );
}

/**
 * Describes all assessed categories, whatever the release model is. Public and semi-public
 * releases do not use the recipient, so its categories are not part of the calculated
 * categoryBreakdown there.
 */
export default function RiskFactors({ totalRiskResult }) {
  if (!totalRiskResult?.categoryBreakdown) {
    return null;
  }

  const { categoryBreakdown, descriptiveCategories } = totalRiskResult;

  return (
    <RABox>
      <Grid container spacing={3} justifyContent="center" alignItems="stretch">
        {RISK_CATEGORY_CODES.map((code) => (
          <RiskFactorCard
            key={code}
            code={code}
            data={categoryBreakdown[code] || descriptiveCategories?.[code]}
          />
        ))}
      </Grid>

      <RiskFactorLegend />
    </RABox>
  );
}

RiskFactors.propTypes = {
  totalRiskResult: PropTypes.shape({
    categoryBreakdown: PropTypes.object,
    descriptiveCategories: PropTypes.object,
  }),
};

RiskFactors.defaultProps = {
  totalRiskResult: null,
};
