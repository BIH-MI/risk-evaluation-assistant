import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import FormLoading from "components/feedback/FormLoading";
import RABox from "components/layout/RABox";
import ReportSectionTitle from "./ReportSectionTitle";

/**
 * Section of the report that shows the calculated result.
 *
 * During a new calculation, the previous result keeps its space, so that the page does not
 * move. It is hidden, because it does not belong to the new threshold.
 */
export default function ReportResultSection({
  title,
  isComputing,
  hasRiskBreakdown,
  children,
}) {
  const { t } = useTranslation();

  return (
    <>
      <ReportSectionTitle>{title}</ReportSectionTitle>
      <RABox position="relative" minHeight={isComputing ? 150 : undefined}>
        <RABox visibility={isComputing ? "hidden" : undefined}>
          {hasRiskBreakdown && children}
        </RABox>
        {isComputing && (
          <RABox
            position="absolute"
            top={0}
            left={0}
            width="100%"
            height="100%"
            display="flex"
            flexDirection="column"
          >
            <FormLoading
              message={t("report.calculating", "Calculating risk...")}
            />
          </RABox>
        )}
      </RABox>
    </>
  );
}

ReportResultSection.propTypes = {
  title: PropTypes.node.isRequired,
  isComputing: PropTypes.bool.isRequired,
  hasRiskBreakdown: PropTypes.bool.isRequired,
  children: PropTypes.node.isRequired,
};
