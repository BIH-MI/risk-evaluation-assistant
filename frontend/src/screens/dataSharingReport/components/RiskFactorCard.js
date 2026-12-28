import PropTypes from "prop-types";
import { Grid } from "@mui/material";
import { useTranslation } from "react-i18next";

import RABarChart from "components/display/RABarChart";
import NestedRiskPieChart from "components/display/NestedRiskPieChart";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { getCategoryDisplayName } from "../reportDataUtils";

/**
 * Class and answers of one category. The scale comes with the result, so it always belongs
 * to the configuration version of the assessment. A category that was not assessed has no
 * class to mark on a scale; the chart then says that there is no data.
 */
export default function RiskFactorCard({ code, data }) {
  const { t } = useTranslation();

  return (
    <Grid item xs={12} md={4}>
      <RABox
        p={3}
        height="100%"
        display="flex"
        flexDirection="column"
        gap={1}
        sx={({ palette, boxShadows }) => ({
          border: `1px solid ${palette.light.main}`,
          borderRadius: "8px",
          bgcolor: palette.background.card || palette.background.default,
          boxShadow: boxShadows.sm,
        })}
      >
        <RABox display="flex" justifyContent="center" alignItems="center">
          <RATypography variant="h6" fontWeight="bold">
            {getCategoryDisplayName(code, t)}
          </RATypography>
        </RABox>

        <RABox px={1}>
          {data?.bandLabels?.length > 0 && (
            <RABarChart
              value={data.categoricalValue}
              riskBands={data.bandLabels.map((label) => ({ label }))}
              invert={data.isProtective}
              highRiskTriggered={data.isHighRiskTriggered}
            />
          )}
        </RABox>

        <RABox flexGrow={1} minHeight={195} position="relative">
          <NestedRiskPieChart categoryData={data} />
        </RABox>
      </RABox>
    </Grid>
  );
}

RiskFactorCard.propTypes = {
  code: PropTypes.string.isRequired,
  data: PropTypes.object,
};

RiskFactorCard.defaultProps = {
  data: null,
};
