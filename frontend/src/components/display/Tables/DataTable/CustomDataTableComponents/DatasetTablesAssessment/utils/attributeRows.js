import {
  ATTRIBUTE_SCALE_FIELDS,
  normalizeAttributeScaleValue,
} from "utils/AttributeScale";
import { isScoredAttribute, isUnratedAttribute } from "./assessmentTableUtils";

const mapScores = (getScore) =>
  Object.fromEntries(
    ATTRIBUTE_SCALE_FIELDS.map((field) => [field, getScore(field)])
  );

/** Finds the attributes of all tables by their ID. */
export const getAttributesById = (tables) =>
  new Map(
    tables
      .flatMap(({ attributes }) => attributes)
      .map((attribute) => [attribute.attributeId, attribute])
  );

/**
 * Builds one row of the attribute tables. In a new assessment, the attributes start with
 * the default scores of the scoring system. In a saved one, attributes without scores stay
 * empty, because a default score would look like a rating.
 *
 * Excluded attributes are listed without scores. They keep a saved direct identifier
 * flag; otherwise saving unchanged entries would modify them.
 *
 * @param {Object} attribute - {attributeId, name, isExcluded}
 * @param {Object} [savedScores] - Saved scores and direct identifier flag. Missing in a new
 *   assessment.
 * @param {Object} scoringSystem
 */
export function buildAttributeRow(attribute, savedScores, scoringSystem) {
  const isEmpty =
    attribute.isExcluded || (savedScores && isUnratedAttribute(savedScores));

  return {
    ...attribute,
    isDirectIdentifier: Boolean(savedScores?.isDirectIdentifier),
    ...mapScores((field) =>
      isEmpty
        ? null
        : normalizeAttributeScaleValue(savedScores?.[field], field, {
            allowNull: false,
            scoringSystem,
          })
    ),
  };
}

/**
 * Selects the scores that apply to an activity: its own ones or those of the dataset
 * assessment. An own entry is empty if the attribute was excluded when the activity was
 * saved, and does not count after the attribute has been included again.
 */
export const selectActivityScores = (ownScores, assessmentScores) =>
  ownScores && !isUnratedAttribute(ownScores) ? ownScores : assessmentScores;

/** Lists the rows of all tables for the API. */
export function buildTablesPayload(tables) {
  return tables.map(({ tableId, attributes }) => ({
    tableId,
    attributes: attributes.map((attribute) => ({
      attributeId: attribute.attributeId,
      isDirectIdentifier: attribute.isDirectIdentifier,
      ...mapScores((field) =>
        isScoredAttribute(attribute) ? attribute[field] : null
      ),
    })),
  }));
}
