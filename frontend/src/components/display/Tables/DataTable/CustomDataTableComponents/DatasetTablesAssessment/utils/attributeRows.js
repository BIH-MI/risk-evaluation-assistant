import {
  ATTRIBUTE_SCALE_FIELDS,
  normalizeAttributeScaleValue,
} from "utils/AttributeScale";
import { isScoredAttribute } from "./assessmentTableUtils";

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
 * Builds one row of the attribute tables. Attributes without saved scores start with
 * the default scores of the scoring system.
 *
 * Excluded attributes are listed without scores. They keep a saved direct identifier
 * flag; otherwise saving unchanged entries would modify them.
 *
 * @param {Object} attribute - {attributeId, name, isExcluded}
 * @param {Object} [savedScores] - Saved scores and direct identifier flag.
 * @param {Object} scoringSystem
 */
export function buildAttributeRow(attribute, savedScores, scoringSystem) {
  return {
    ...attribute,
    isDirectIdentifier: Boolean(savedScores?.isDirectIdentifier),
    ...mapScores((field) =>
      attribute.isExcluded
        ? null
        : normalizeAttributeScaleValue(savedScores?.[field], field, {
            allowNull: false,
            scoringSystem,
          })
    ),
  };
}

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
