import { LightModeProvider } from "context";
import { pdfStyles } from "../reportExportUtils";
import ReportDocument from "./ReportDocument";

// Not "display: none", because the charts have to measure their width. The report inside
// keeps the page width of the pdfStyles, while this wrapper takes up no space.
const invisibleStyle = {
  position: "absolute",
  width: 0,
  height: 0,
  overflow: "hidden",
  visibility: "hidden",
};

/**
 * Report for the PDF, which is always in light mode. It is a separate copy, so that
 * the report on the page does not change while the PDF is created.
 */
export default function PdfReportDocument(props) {
  return (
    <LightModeProvider>
      <style>{pdfStyles}</style>
      {/* html2pdf makes its own copy of the report, so html2canvas can skip this one. */}
      <div style={invisibleStyle} data-html2canvas-ignore="true">
        <ReportDocument {...props} className="pdf-export-mode" />
      </div>
    </LightModeProvider>
  );
}
