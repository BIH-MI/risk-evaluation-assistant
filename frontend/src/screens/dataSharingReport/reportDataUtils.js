import { hasFixedAttackProbability } from "utils/releaseModel";

/** Every report has all of them, also those that the release model does not use. */
export const RISK_CATEGORY_CODES = ["IMPACT", "CONTROLS", "LIKELIHOOD"];

export function isBlankValue(value) {
  return value === null || value === undefined || value === "";
}

/** Only non-public releases need a recipient. */
export const isRecipientMissingByDesign = (activity) =>
  !activity?.recipientId && hasFixedAttackProbability(activity?.releaseModel);

/** Public releases can name a recipient without an assessment of it. */
export const isRecipientUnassessed = (activity) =>
  Boolean(activity?.recipientId) && !activity.recipientAssessmentId;

/** The report names such a recipient, although the result does not depend on it. */
export const isRecipientDocumentationOnly = (activity) =>
  Boolean(activity?.recipientId) &&
  hasFixedAttackProbability(activity?.releaseModel);

/** The risk categories have fixed codes, so their names are translated by code. */
export const getCategoryDisplayName = (categoryCode, t) =>
  t(`report.summary.${categoryCode.toLowerCase()}Name`, categoryCode);

export const getCategoryClassification = (result, categoryCode, unknownText) =>
  result.categoryBreakdown?.[categoryCode]?.categoricalValue || unknownText;

/** Wording of a question and its selected answer, translated if possible. */
export function getAnswerTexts(answeredQuestion, language) {
  const languageCode = language?.split("-")[0];
  const {
    questionText,
    questionTextTranslations,
    answerText,
    answerTextTranslations,
  } = answeredQuestion;

  return {
    question: questionTextTranslations?.[languageCode] || questionText,
    answer: answerTextTranslations?.[languageCode] || answerText,
  };
}

/**
 * Converts a fraction for the number input, e.g. 0.075 to "7.5". Both conversions
 * round to the same precision, which also removes binary noise: 7.1 / 100 would
 * otherwise be 0.07099999999999999.
 */
export const riskThresholdToPercentage = (threshold) =>
  isBlankValue(threshold) ? "" : String(Number((threshold * 100).toFixed(4)));

/** Converts the text of the number input back; null if the input is empty. */
export const percentageToRiskThreshold = (percentage) =>
  isBlankValue(percentage)
    ? null
    : Number((Number(percentage) / 100).toFixed(6));

/** The version matters because results refer to the parameters of that version. */
export function formatConfigurationLabel(configuration, t) {
  return configuration
    ? t("report.general.configurationVersion", {
        name: configuration.name,
        version: configuration.version,
      })
    : "";
}

/** Accepted states from earlier versions of REA do not contain the version. */
export const formatScoringSystemLabel = ({ name, versionNumber }) =>
  versionNumber ? `${name} v${versionNumber}` : name;
