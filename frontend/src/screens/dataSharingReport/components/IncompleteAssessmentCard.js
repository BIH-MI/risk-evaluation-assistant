import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import ReportSectionCard from "./shared/ReportSectionCard";

/** Replaces the requirements as long as information is missing or invalid. */
export default function IncompleteAssessmentCard({ reasons }) {
  const { t } = useTranslation();

  return (
    <ReportSectionCard title={t("report.incomplete.title")}>
      <RATypography variant="body2" component="div" color="error">
        {t("report.incomplete.description")}
      </RATypography>
      <RABox component="ul" pl={3} mt={1} mb={0}>
        {reasons.map((reason) => (
          <RABox component="li" key={reason}>
            <RATypography variant="body2">
              {t(`report.incomplete.reasons.${reason}`)}
            </RATypography>
          </RABox>
        ))}
      </RABox>
    </ReportSectionCard>
  );
}

IncompleteAssessmentCard.propTypes = {
  reasons: PropTypes.arrayOf(PropTypes.string).isRequired,
};
