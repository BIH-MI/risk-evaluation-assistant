import {
  isScoredAttribute,
  isUnratedAttribute,
} from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/assessmentTableUtils";
import { selectActivityScores } from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/attributeRows";
import { getAttributeStatistics } from "features/attributeProfiling/attributeStatistics";
import {
  ATTRIBUTE_SCALE_FIELDS,
  LEGACY_ATTRIBUTE_SCORING_SYSTEM,
  formatScoreRange,
  getIdentifiabilityScoreRange,
  getOptionsForAttributeField,
  getSensitivityScoreRange,
  normalizeAttributeScaleValue,
} from "utils/AttributeScale";

const EMPTY_ARRAY = [];

/**
 * Replaces scores that the scoring system does not contain by its default scores. Without
 * a scoring system, for example for an accepted state, the recorded scores are kept.
 *
 * Attributes that still have to be rated are marked instead. Default scores would classify
 * them as if somebody had rated them.
 */
export function normalizeScores(attribute, scoringSystem) {
  const isUnrated = isUnratedAttribute(attribute);
  const hasScores = isScoredAttribute(attribute) && !isUnrated;
  const getScore = (field) =>
    scoringSystem
      ? normalizeAttributeScaleValue(attribute[field], field, {
          allowNull: false,
          scoringSystem,
        })
      : attribute[field];
  const scores = ATTRIBUTE_SCALE_FIELDS.map((field) => [
    field,
    hasScores ? getScore(field) : null,
  ]);

  return { ...attribute, ...Object.fromEntries(scores), isUnrated };
}

/**
 * Lists all current attributes with the scores that apply to an activity. Its own scores
 * replace those of the dataset assessment. Columns that were added to the assessment later
 * have no own scores and keep those of the assessment.
 *
 * The aggregate statistics come from the registered dataset. They stay unknown if it
 * was never profiled or the user cannot access it.
 */
export function buildEffectiveTableAssessments({
  activityTableAssessments,
  datasetTableAssessments,
  dataset,
  scoringSystem,
}) {
  const activityScoresById = new Map(
    (activityTableAssessments || EMPTY_ARRAY)
      .flatMap(({ attributes }) => attributes)
      .map((attribute) => [attribute.tableAssessmentAttributeId, attribute])
  );
  const datasetAttributesById = new Map(
    (dataset?.tables || EMPTY_ARRAY)
      .flatMap(({ attributes }) => attributes)
      .map((attribute) => [attribute.id, attribute])
  );

  return (datasetTableAssessments || EMPTY_ARRAY).map((tableAssessment) => ({
    ...tableAssessment,
    // A table that was added after the assessment has no other ID.
    id: tableAssessment.tableId,
    attributes: tableAssessment.attributes.map((attribute) => ({
      ...normalizeScores(
        selectActivityScores(activityScoresById.get(attribute.id), attribute),
        scoringSystem
      ),
      statistics: getAttributeStatistics(
        datasetAttributesById.get(attribute.attributeId) || {
          dataType: attribute.dataType,
        }
      ),
    })),
  }));
}

/** Limits an entered threshold to the possible scores. An empty field stays empty. */
export const limitThreshold = (value, { min, max }) =>
  value === "" ? "" : String(Math.max(min, Math.min(max, Number(value))));

/**
 * Returns the thresholds of the classification as texts for their input fields.
 * Assessments and scoring systems from earlier versions of REA can lack them.
 */
export function getAttributeThresholds(datasetAssessment, scoringSystem) {
  const {
    defaultIdentifiabilityThreshold: legacyIdentifiabilityThreshold,
    defaultSensitivityThreshold: legacySensitivityThreshold,
  } = LEGACY_ATTRIBUTE_SCORING_SYSTEM;

  return {
    identifiabilityThreshold: limitThreshold(
      datasetAssessment?.attributeIdentifiabilityThreshold ??
        scoringSystem.defaultIdentifiabilityThreshold ??
        legacyIdentifiabilityThreshold,
      getIdentifiabilityScoreRange(scoringSystem)
    ),
    sensitivityThreshold: limitThreshold(
      datasetAssessment?.attributeSensitivityThreshold ??
        scoringSystem.defaultSensitivityThreshold ??
        legacySensitivityThreshold,
      getSensitivityScoreRange(scoringSystem)
    ),
  };
}

/**
 * Users can try out other thresholds in the report. They are not saved, and the acceptance
 * of an activity does not refer to them. This note keeps such an Excel export apart from the
 * saved assessment; it is empty if the thresholds are the saved ones.
 */
export function getTemporaryThresholdNote(
  { identifiabilityThreshold, sensitivityThreshold, savedAttributeThresholds },
  t
) {
  if (!savedAttributeThresholds) return "";

  // An empty threshold counts as zero, as in the classification.
  const values = {
    identThreshold: Number(identifiabilityThreshold),
    sensThreshold: Number(sensitivityThreshold),
    savedIdentThreshold: Number(
      savedAttributeThresholds.identifiabilityThreshold
    ),
    savedSensThreshold: Number(savedAttributeThresholds.sensitivityThreshold),
  };
  const isTemporary =
    values.identThreshold !== values.savedIdentThreshold ||
    values.sensThreshold !== values.savedSensThreshold;

  return isTemporary ? t("report.attributes.temporaryThresholds", values) : "";
}

/** Lists the possible values of every score for the explanation of the report. */
export function formatScaleRanges(scoringSystem, labelsByField) {
  return ATTRIBUTE_SCALE_FIELDS.map((field) => {
    const scores = getOptionsForAttributeField(field, scoringSystem).map(
      ({ value }) => value
    );
    const range = { min: Math.min(...scores), max: Math.max(...scores) };
    return `${labelsByField[field]}: ${formatScoreRange(range)}`;
  }).join(", ");
}

/**
 * Compares the scores of an attribute with the thresholds. A score has to exceed its
 * threshold; reaching it is not enough. An empty threshold counts as zero. If the
 * attribute was not rated or no threshold was recorded, the classification stays unknown
 * (null).
 *
 * The backend applies the same rule when an activity is accepted: see
 * AttributeClassification.java. Both have to be changed together.
 */
function classifyAttribute(
  attribute,
  { identifiabilityThreshold, sensitivityThreshold }
) {
  if (attribute.isUnrated) {
    return { quasiIdentifier: null, sensitiveAttribute: null };
  }
  if (!isScoredAttribute(attribute)) {
    return { quasiIdentifier: false, sensitiveAttribute: false };
  }

  const totalQiScore =
    attribute.replicability +
    attribute.availability +
    attribute.distinguishability;

  const exceeds = (score, threshold) =>
    threshold == null ? null : score > Number(threshold);

  return {
    quasiIdentifier: exceeds(totalQiScore, identifiabilityThreshold),
    sensitiveAttribute: exceeds(attribute.sensitivity, sensitivityThreshold),
  };
}

/** Direct identifiers come first, then quasi-identifiers and sensitive attributes. */
function getClassificationRank(row) {
  if (row.directIdentifier) return 1;
  if (row.quasiIdentifier) return 2;
  if (row.sensitiveAttribute) return 3;
  return 4;
}

/**
 * Builds the rows of the attribute tables for the report and the Excel export. A recorded
 * classification is not calculated again.
 *
 * @param {Object[]} effectiveTables - See buildEffectiveTableAssessments.
 * @param {Object} thresholds - {identifiabilityThreshold, sensitivityThreshold}
 */
export function buildAttributeTables(effectiveTables, thresholds) {
  return effectiveTables.map(({ id, tableName, attributes }) => ({
    id,
    tableName,
    rows: attributes
      .map((attribute) => ({
        ...attribute,
        directIdentifier: attribute.isDirectIdentifier,
        ...(attribute.recordedClassification ??
          classifyAttribute(attribute, thresholds)),
      }))
      .sort((a, b) => getClassificationRank(a) - getClassificationRank(b)),
  }));
}
