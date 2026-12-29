import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import RAButton from "components/input/RAButton";
import RABox from "components/layout/RABox";

/** Takes the place of the whole report as long as its first calculation has failed. */
export default function MissingResultMessage({ onRetry }) {
  const { t } = useTranslation();

  return (
    <RABox
      flexGrow={1}
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      gap={2}
    >
      <RATypography
        variant="body2"
        color="error"
        textAlign="center"
        role="alert"
      >
        {t("report.calculateError")}
      </RATypography>
      <RAButton onClick={onRetry}>{t("common.retry")}</RAButton>
    </RABox>
  );
}

MissingResultMessage.propTypes = {
  onRetry: PropTypes.func.isRequired,
};
