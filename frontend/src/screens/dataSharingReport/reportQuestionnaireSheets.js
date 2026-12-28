import { hasFixedAttackProbability } from "utils/releaseModel";
import {
  EXCEL_COLORS,
  headerCell,
  numberCell,
  textCell,
} from "./reportExcelCells";
import {
  getAnswerTexts,
  getCategoryDisplayName,
  isBlankValue,
} from "./reportDataUtils";

// Stands for the impact of a question that was not answered.
const NO_VALUE = "—";

// The columns fit the longest words of their German titles.
const COLUMNS = [
  { key: "number", width: 5 },
  { key: "question", width: 56 },
  { key: "answer", width: 34 },
  { key: "impact", width: 11 },
];

const IMPACT_COLORS = {
  POSITIVE: EXCEL_COLORS.positive,
  NEUTRAL: EXCEL_COLORS.neutral,
  NEGATIVE: EXCEL_COLORS.negative,
};

/**
 * Places an explanation in the wide columns for questions and answers. The empty cell
 * before it matters, because the macOS preview stretches rows without a first cell.
 */
const buildExplanationRow = (label, explanation = "", style = {}) => [
  textCell(""),
  textCell(label, style),
  textCell(explanation),
];

/** Lists a question with the selected answer and the impact of this answer on the risk. */
function buildQuestionRow({ question, number, t, language }) {
  const label = (key) => t(`report.excel.questionnaire.${key}`);
  const texts = getAnswerTexts(question, language);
  const impact = question.impact?.toUpperCase();

  return [
    numberCell(number),
    textCell(texts.question),
    isBlankValue(question.answerText)
      ? textCell(label("unanswered"), { italic: true })
      : textCell(texts.answer),
    isBlankValue(impact)
      ? textCell(NO_VALUE)
      : textCell(
          t(`report.excel.questionnaire.impacts.${impact}`, question.impact),
          { fill: IMPACT_COLORS[impact] }
        ),
  ];
}

/** Explains why the questions of a category are missing. */
function getMissingQuestionsText(report, isDatasetCategory) {
  const { activity, totalRiskResult, t } = report;
  const wasAssessed = isDatasetCategory
    ? activity?.datasetAssessmentId
    : activity?.recipientAssessmentId;
  const assessment = isDatasetCategory
    ? report.datasetAssessment
    : report.recipientAssessment;

  if (!totalRiskResult) return t("report.summary.calcFailed");
  if (!wasAssessed) {
    return t(
      isDatasetCategory
        ? "report.incomplete.reasons.DATASET_ASSESSMENT_MISSING"
        : "report.incomplete.reasons.RECIPIENT_ASSESSMENT_MISSING"
    );
  }
  // Only accepted states from earlier versions of REA lack the questions of an assessment
  // that the user may view.
  return t(
    assessment
      ? "report.excel.notRecorded"
      : "common.unavailableRecord.explanation"
  );
}

function buildContentRows(report, categoryCode) {
  const { activity, totalRiskResult, t, language } = report;
  const isDatasetCategory = categoryCode === "IMPACT";

  // Public and semi-public releases have a fixed attack probability, so the answers about
  // the recipient are listed for documentation only.
  const isUnused =
    !isDatasetCategory && hasFixedAttackProbability(activity?.releaseModel);
  if (isUnused && !activity.recipientAssessmentId) {
    return [
      buildExplanationRow(
        t("report.excel.questionnaire.notApplicable"),
        t("report.general.recipientNotRequired")
      ),
    ];
  }

  // The backend lists the questions of the configuration version that the assessment was
  // made with, in the order of its questionnaire.
  const questions = (
    isDatasetCategory
      ? totalRiskResult?.datasetQuestions
      : totalRiskResult?.recipientQuestions
  )?.filter((question) => question.categoryCode === categoryCode);
  const questionRows = questions
    ? questions.map((question, index) =>
        buildQuestionRow({ question, number: index + 1, t, language })
      )
    : [
        buildExplanationRow(
          t("common.unavailableRecord.label"),
          getMissingQuestionsText(report, isDatasetCategory)
        ),
      ];

  return isUnused
    ? [
        buildExplanationRow(t("report.general.recipientNotUsed"), "", {
          bold: true,
        }),
        ...questionRows,
      ]
    : questionRows;
}

/** Builds the worksheet with the questions and answers of one risk category. */
export function buildQuestionnaireSheet(report, categoryCode) {
  const { t } = report;

  return {
    name: getCategoryDisplayName(categoryCode, t),
    rows: [
      COLUMNS.map(({ key }) =>
        headerCell(t(`report.excel.questionnaire.${key}`))
      ),
      ...buildContentRows(report, categoryCode),
    ],
    columnWidths: COLUMNS.map(({ width }) => width),
  };
}
