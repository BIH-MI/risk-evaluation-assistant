export const ATTRIBUTE_DIMENSIONS = Object.freeze([
  { key: "replicability", label: "Replicability" },
  { key: "availability", label: "Availability" },
  { key: "distinguishability", label: "Distinguishability" },
  { key: "sensitivity", label: "Sensitivity" },
]);

/**
 * Labels that a score can have, from the lowest to the highest level. The backend accepts
 * only these labels, see AttributeScoringSystemService.java.
 */
export const SCORE_LABEL_ORDER = Object.freeze([
  "Low",
  "Moderate",
  "High",
  "Very High",
  "Critical",
]);

/**
 * Translation keys of the labels. The English labels are stored and compared, and only
 * the displayed text is translated.
 */
export const SCORE_LABEL_TRANSLATION_KEYS = Object.freeze({
  Low: "attributeScoringSystems.scoreOptions.labels.low",
  Moderate: "attributeScoringSystems.scoreOptions.labels.moderate",
  High: "attributeScoringSystems.scoreOptions.labels.high",
  "Very High": "attributeScoringSystems.scoreOptions.labels.veryHigh",
  Critical: "attributeScoringSystems.scoreOptions.labels.critical",
});

export const MIN_SCORE_OPTIONS_PER_DIMENSION = 2;

export const MAX_SCORE_OPTIONS_PER_DIMENSION = SCORE_LABEL_ORDER.length;

export const MIN_SCORE_VALUE = 0;
