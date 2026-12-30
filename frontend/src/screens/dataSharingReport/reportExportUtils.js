import html2pdf from "html2pdf.js";

import { getStatisticsRows } from "features/attributeProfiling/getStatisticsRows";
import { downloadWorkbook } from "utils/excelWorkbook";
import { formatDate } from "utils/formatDate";
import {
  getReleaseModelLabel,
  hasFixedAttackProbability,
} from "utils/releaseModel";
import {
  buildAttributeTables,
  getTemporaryThresholdNote,
} from "./attributeClassification";
import {
  RISK_CATEGORY_CODES,
  formatConfigurationLabel,
  formatScoringSystemLabel,
  getCategoryClassification,
  getCategoryDisplayName,
  isBlankValue,
  isRecipientDocumentationOnly,
  isRecipientMissingByDesign,
  isRecipientUnassessed,
} from "./reportDataUtils";
import {
  PERCENTAGE_FORMAT,
  headerCell,
  numberCell,
  numberValueCell,
  percentageValueCell,
  sectionCell,
} from "./reportExcelCells";
import { buildQuestionnaireSheet } from "./reportQuestionnaireSheets";
import { getRequirementRows } from "./reportRequirements";

export const PDF_EXPORT_RENDER_DELAY_MS = 300;

/**
 * The PDF contains exactly the printable width of a landscape A3 page, 420 mm minus
 * the margins; anything wider is cut off. Input fields are hidden rather than only
 * skipped, because html2pdf would otherwise count them when it places page breaks.
 * Single-line texts get more room below, because html2canvas draws them lower than the
 * browser and would cut off underscores and letters such as "g".
 */
export const pdfStyles = `
  .pdf-export-mode {
    width: 400mm !important;
    max-width: 400mm !important;
    margin: 0 auto;
  }
  .pdf-export-mode [data-html2canvas-ignore] {
    display: none !important;
  }
  .pdf-export-mode .MuiTableContainer-root {
    overflow: visible !important;
    box-shadow: none !important;
  }
  .pdf-export-mode table {
    width: 100% !important;
  }
  .pdf-export-mode thead {
    display: table-header-group;
  }
  .pdf-export-mode .MuiTypography-noWrap {
    line-height: 1.5 !important;
  }
  .pdf-export-mode input.MuiInputBase-input {
    height: 25px;
    padding-bottom: 0;
  }
`;

const SUMMARY_COLUMN_WIDTHS = [55, 90];
const ATTRIBUTE_NAME_COLUMN_WIDTH = 24;
const MINIMUM_ATTRIBUTE_COLUMN_WIDTH = 11;

/** Name of the activity without characters that file names must not contain. */
function getFilenamePart({ activity, activityId }) {
  const name = (activity?.name || "").replace(/[\\/:*?"<>|]+/g, "-").trim();
  return name || activityId;
}

export const buildReportPdfFilename = (report) =>
  `Risk-Assessment-Report-${getFilenamePart(report)}.pdf`;

const buildReportExcelFilename = (report) =>
  `Risk_Report_${getFilenamePart(report)}${
    report.isAcceptedState ? "_accepted" : ""
  }.xlsx`;

function buildPdfExportOptions({ filename }) {
  return {
    margin: [10, 10, 10, 10],
    filename,
    image: { type: "jpeg", quality: 1 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      windowWidth: 1650,
    },
    pagebreak: {
      mode: ["css", "legacy"],
      avoid: ["tr", "h5", "h6", ".avoid-break"],
    },
    jsPDF: { unit: "mm", format: "a3", orientation: "landscape" },
  };
}

export function exportReportToPdf({ element, filename }) {
  if (!element) {
    return Promise.reject(new Error("Report content is unavailable"));
  }

  return html2pdf()
    .set(buildPdfExportOptions({ filename }))
    .from(element)
    .save();
}

function buildRecipientRows({
  activity,
  recipientAssessment,
  recipientConfiguration,
  t,
  language,
}) {
  if (isRecipientMissingByDesign(activity)) {
    return [
      [t("report.excel.recipient"), t("report.general.recipientNotRequired")],
    ];
  }

  return [
    // The name of a recipient that is not shared with the user is missing.
    [t("report.excel.recipient"), activity?.recipientName],
    ...(recipientAssessment
      ? [
          [
            t("report.excel.recipientConfiguration"),
            formatConfigurationLabel(recipientConfiguration, t),
          ],
          [
            t("report.excel.recipientAssessmentDate"),
            formatDate(recipientAssessment.creationDate, language),
          ],
        ]
      : []),
    ...(isRecipientUnassessed(activity)
      ? [
          [
            t("dataSharingActivities.form.recipientAssessmentLabel"),
            t("dataSharingActivities.table.notSpecified"),
          ],
        ]
      : []),
    ...(isRecipientDocumentationOnly(activity)
      ? [[t("report.excel.note"), t("report.general.recipientNotUsed")]]
      : []),
  ];
}

function buildGeneralRows(report) {
  const {
    activity,
    datasetAssessment,
    recipientAssessment,
    datasetConfiguration,
    recipientConfiguration,
    attributeScoringSystem,
    isAcceptedState,
    t,
    language,
  } = report;
  // Directly below the review status, which does not refer to temporary thresholds.
  const note = isAcceptedState
    ? t("dataSharingActivities.review.acceptedStateInfo")
    : getTemporaryThresholdNote(report, t);

  return [
    [t("report.excel.activityTitle"), activity?.name],
    [t("report.releaseModel"), getReleaseModelLabel(activity?.releaseModel, t)],
    [
      t("report.reviewStatus"),
      activity?.reviewStatus &&
        t(`dataSharingActivities.reviewStatus.${activity.reviewStatus}`),
    ],
    ...(note ? [[t("report.excel.note"), note]] : []),
    [t("report.excel.dataset"), datasetAssessment?.datasetName],
    [
      t("report.excel.datasetConfiguration"),
      formatConfigurationLabel(datasetConfiguration, t),
    ],
    [
      t("report.excel.datasetAssessmentDate"),
      formatDate(datasetAssessment?.creationDate, language),
    ],
    ...buildRecipientRows({
      activity,
      recipientAssessment,
      recipientConfiguration,
      t,
      language,
    }),
    // Unknown if the user may not view the dataset assessment.
    [
      t("report.excel.scoringSystem"),
      datasetAssessment && formatScoringSystemLabel(attributeScoringSystem),
    ],
  ];
}

function buildThresholdRows({ totalRiskResult, thresholdSource, t }) {
  return [
    [
      t("report.excel.impactClassification"),
      getCategoryClassification(
        totalRiskResult,
        "IMPACT",
        t("report.factors.unknown", "UNKNOWN")
      ),
    ],
    [
      t("report.excel.configuredThreshold"),
      percentageValueCell(totalRiskResult.configuredThreshold),
    ],
    [
      t("report.summary.selectedThreshold"),
      percentageValueCell(totalRiskResult.threshold),
    ],
    [t("report.excel.thresholdSource"), t(`report.summary.${thresholdSource}`)],
  ];
}

function buildContextRows({ totalRiskResult, t }) {
  const { categoryBreakdown, contextRisk, releaseModel } = totalRiskResult;

  // The section on the overall risk already names the class of Impact.
  const classRows = Object.entries(categoryBreakdown || {})
    .filter(([categoryCode]) => categoryCode !== "IMPACT")
    .map(([categoryCode, { categoricalValue }]) => [
      `${getCategoryDisplayName(categoryCode, t)}: ${t(
        "report.factors.effectiveClass"
      )}`,
      categoricalValue,
    ]);
  const attackProbability = percentageValueCell(contextRisk?.numericValue);

  return hasFixedAttackProbability(releaseModel)
    ? [...classRows, [t("report.summary.attackProbability"), attackProbability]]
    : [
        ...classRows,
        [t("report.summary.insiderAttackProbability"), attackProbability],
        [t("report.excel.note"), t("report.summary.insiderAttackNote")],
      ];
}

function toRequirementCell({ value, isPercentage }) {
  if (isPercentage) return percentageValueCell(value);
  return typeof value === "number" ? numberValueCell(value) : value;
}

function buildRequirementSummaryRows({ totalRiskResult, t }) {
  const { ceilingNonBinding, incompleteReasons } = totalRiskResult;

  return [
    ...getRequirementRows(totalRiskResult, t).map((requirement) => [
      requirement.label,
      toRequirementCell(requirement),
    ]),
    ...(ceilingNonBinding
      ? [[t("report.excel.note"), t("report.requirements.ceilingReached")]]
      : []),
    ...incompleteReasons.map((reason) => [
      t("report.incomplete.title"),
      t(`report.incomplete.reasons.${reason}`),
    ]),
  ];
}

/** Rows of the summary sheet in the order of the report sections. */
function buildReportSummaryRows(report) {
  const { totalRiskResult, t } = report;
  const heading = (key) => [[], [sectionCell(t(key)), sectionCell()]];
  const resultRows = totalRiskResult
    ? [
        ...heading("report.summary.overallRiskTitle"),
        ...buildThresholdRows(report),
        ...heading("report.summary.contextRiskTitle"),
        ...buildContextRows(report),
        ...heading("report.requirements.title"),
        ...buildRequirementSummaryRows(report),
      ]
    : [];
  const withoutBlankValues = ([label, value]) => [
    label,
    isBlankValue(value) ? t("attributeProfiling.notAvailable") : value,
  ];

  return [
    [headerCell(t("report.excel.metric")), headerCell(t("report.excel.value"))],
    ...buildGeneralRows(report),
    ...resultRows,
    ...heading("report.interpretation.title"),
    [t("report.excel.note"), t("report.interpretation.statement")],
  ].map((row) => (row.length > 1 ? withoutBlankValues(row) : row));
}

/** Unknown statistics are exported as "N/A", all others as exact numbers. */
function buildStatisticsCells(statistics, t) {
  return Object.fromEntries(
    getStatisticsRows({ statistics, t }).map(
      ({ label, value, rawValue, isPercentage }) => {
        if (typeof rawValue !== "number") return [label, value];
        return [
          label,
          isPercentage ? numberCell(rawValue, PERCENTAGE_FORMAT) : rawValue,
        ];
      }
    )
  );
}

function buildAttributeExportRows({
  effectiveTables,
  identifiabilityThreshold,
  sensitivityThreshold,
  t,
}) {
  const tableSections = buildAttributeTables(effectiveTables, {
    identifiabilityThreshold,
    sensitivityThreshold,
  });
  const text = (key) => t(`report.attributes.${key}`);
  const yesOrNo = (value) =>
    value === null
      ? t("attributeProfiling.notAvailable")
      : t(value ? "common.yes" : "common.no");
  const classification = ({ isUnrated }, value) =>
    isUnrated
      ? t("datasetAssessments.attributesTable.notRated")
      : yesOrNo(value);

  const attributeRows = tableSections.flatMap((tableSection) =>
    tableSection.rows.map((attribute) => ({
      [text("tableName")]: tableSection.tableName,
      [text("name")]: attribute.name,
      [text("directIdentifier")]: yesOrNo(attribute.directIdentifier),
      [text("quasiIdentifier")]: classification(
        attribute,
        attribute.quasiIdentifier
      ),
      [text("sensitiveAttribute")]: classification(
        attribute,
        attribute.sensitiveAttribute
      ),
      [text("excluded")]: yesOrNo(attribute.isExcluded),
      ...buildStatisticsCells(attribute.statistics, t),
    }))
  );

  return attributeRows.length
    ? attributeRows
    : [{ [t("report.excel.note")]: text("noTables") }];
}

function buildSummarySheet(report) {
  return {
    name: report.t("report.excel.summarySheet"),
    rows: buildReportSummaryRows(report),
    columnWidths: SUMMARY_COLUMN_WIDTHS,
  };
}

/** The first two columns contain names. All others fit the longest word of their title. */
const getAttributeColumnWidth = (title, index) =>
  index < 2
    ? ATTRIBUTE_NAME_COLUMN_WIDTH
    : Math.max(
        MINIMUM_ATTRIBUTE_COLUMN_WIDTH,
        ...title.split(" ").map((word) => word.length + 2)
      );

function buildAttributeSheet(report) {
  const attributeRows = buildAttributeExportRows(report);
  const columns = Object.keys(attributeRows[0]);

  return {
    name: report.t("report.excel.attributesSheet"),
    rows: [
      columns.map((column) => headerCell(column)),
      ...attributeRows.map((row) => columns.map((column) => row[column])),
    ],
    columnWidths: columns.map(getAttributeColumnWidth),
  };
}

/**
 * Exports the current report or the recorded state of an accepted activity (see
 * buildAcceptedStateReport). The file contains the calculated values and no formulas, so
 * that it documents the assessed result and cannot calculate a different one.
 *
 * All users get the same worksheets. Scores, weights, and other parameters are left out,
 * because administrators can look them up in the configuration editor.
 */
export function exportReportToExcel(report) {
  downloadWorkbook(
    [
      buildSummarySheet(report),
      buildAttributeSheet(report),
      ...RISK_CATEGORY_CODES.map((categoryCode) =>
        buildQuestionnaireSheet(report, categoryCode)
      ),
    ],
    buildReportExcelFilename(report)
  );
}
