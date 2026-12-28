import PropTypes from "prop-types";
import { CircularProgress } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import TableViewIcon from "@mui/icons-material/TableView";
import { useTranslation } from "react-i18next";

import RAButton from "components/input/RAButton";
import RABox from "components/layout/RABox";

export default function ReportExportActions({
  isLoading,
  isGeneratingPdf,
  onDownloadPdf,
  onDownloadExcel,
}) {
  const { t } = useTranslation();

  return (
    <RABox display="flex" gap={3} justifyContent="center" mb={4}>
      <RAButton
        variant="outlined"
        startIcon={
          isGeneratingPdf ? <CircularProgress size={20} /> : <DownloadIcon />
        }
        disabled={isLoading || isGeneratingPdf}
        onClick={onDownloadPdf}
        aria-label={t("report.downloadPdf")}
      >
        {isGeneratingPdf ? t("report.generatingPdf") : t("report.downloadPdf")}
      </RAButton>

      <RAButton
        variant="contained"
        color="success"
        startIcon={<TableViewIcon />}
        disabled={isLoading || isGeneratingPdf}
        onClick={onDownloadExcel}
        aria-label={t("report.downloadExcel", "Export to Excel")}
        sx={{ color: "white" }}
      >
        {t("report.downloadExcel", "Export to Excel")}
      </RAButton>
    </RABox>
  );
}

ReportExportActions.propTypes = {
  isLoading: PropTypes.bool.isRequired,
  isGeneratingPdf: PropTypes.bool.isRequired,
  onDownloadPdf: PropTypes.func.isRequired,
  onDownloadExcel: PropTypes.func.isRequired,
};
