import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";

import MissingResultMessage from "./components/MissingResultMessage";
import PdfReportDocument from "./components/PdfReportDocument";
import ReportDocument from "./components/ReportDocument";
import ReportExportActions from "./components/ReportExportActions";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RAButton from "components/input/RAButton";
import { getErrorMessage } from "utils/errors";
import {
  PDF_EXPORT_RENDER_DELAY_MS,
  buildReportPdfFilename,
  exportReportToExcel,
  exportReportToPdf,
} from "./reportExportUtils";
import useDataSharingReport from "./useDataSharingReport";

/** Report of a data sharing activity with its PDF and Excel export. */
export default function DataSharingReportPage() {
  const { t, i18n } = useTranslation();
  const pdfDocumentRef = useRef(null);
  const pdfExportTimerRef = useRef(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [exportError, setExportError] = useState("");

  const report = useDataSharingReport();
  const {
    activityId,
    activity,
    totalRiskResult,
    isComputing,
    hasCalculationFailed,
    isInitialLoading,
    isLoadingReportData,
    isLoadingStatistics,
    loadingError,
    errorMessage,
    clearError,
    retryCalculation,
  } = report;

  const reportError = errorMessage || exportError;
  const clearReportError = () => {
    clearError();
    setExportError("");
  };

  useEffect(() => () => clearTimeout(pdfExportTimerRef.current), []);

  const handleDownloadPdf = () => {
    clearReportError();
    // Adds the PDF version at once, so that the delay starts when it is complete.
    flushSync(() => setIsGeneratingPdf(true));

    /**
     * html2pdf copies the report as soon as it starts. The short delay gives the
     * charts of the PDF version time to measure their width.
     */
    pdfExportTimerRef.current = setTimeout(() => {
      exportReportToPdf({
        element: pdfDocumentRef.current,
        filename: buildReportPdfFilename({ activity, activityId }),
      })
        .catch((error) =>
          setExportError(
            getErrorMessage(
              error,
              t("report.pdfError", "Failed to generate PDF")
            )
          )
        )
        .finally(() => setIsGeneratingPdf(false));
    }, PDF_EXPORT_RENDER_DELAY_MS);
  };

  const handleDownloadExcel = () => {
    clearReportError();

    try {
      exportReportToExcel({ ...report, t, language: i18n.language });
    } catch (error) {
      setExportError(
        getErrorMessage(
          error,
          t("report.excelError", "Failed to export to Excel")
        )
      );
    }
  };

  if (hasCalculationFailed && !totalRiskResult) {
    return <MissingResultMessage onRetry={retryCalculation} />;
  }

  // Without its activity, there is no report. The error message then takes its place.
  if (isInitialLoading) {
    return (
      <FormLoading
        error={activity ? null : loadingError}
        message={t("report.loading", "Loading report...")}
      />
    );
  }

  return (
    <>
      <ReportDocument {...report} />
      {isGeneratingPdf && (
        <PdfReportDocument {...report} containerRef={pdfDocumentRef} />
      )}

      <ReportExportActions
        // The Excel export also contains the statistics of the dataset. After a failed
        // calculation, the visible result does not belong to the selected threshold.
        disabled={
          isComputing ||
          isLoadingReportData ||
          isLoadingStatistics ||
          hasCalculationFailed
        }
        isGeneratingPdf={isGeneratingPdf}
        onDownloadPdf={handleDownloadPdf}
        onDownloadExcel={handleDownloadExcel}
      />

      <RAFloatingAlertStack
        alerts={[
          {
            id: "calculationError",
            color: "error",
            message: hasCalculationFailed && (
              <>
                {t("report.recalculateError")}
                <RAButton
                  variant="outlined"
                  color="white"
                  size="small"
                  onClick={retryCalculation}
                  sx={{ display: "block", mt: 1 }}
                >
                  {t("common.retry")}
                </RAButton>
              </>
            ),
            // Stays as long as the report shows the previous result.
            persistent: true,
            dismissible: false,
          },
          {
            id: "reportError",
            color: "error",
            message: reportError,
            onClose: clearReportError,
          },
        ]}
      />
    </>
  );
}
