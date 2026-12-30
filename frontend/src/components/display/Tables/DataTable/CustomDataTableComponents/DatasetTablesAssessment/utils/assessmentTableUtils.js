import { ATTRIBUTE_SCALE_FIELDS } from "utils/AttributeScale";

export const getTableIdsKey = (tables) =>
  (Array.isArray(tables) ? tables : [])
    .map((tbl) => String(tbl.tableId))
    .join("|");

/** Direct identifiers and excluded attributes do not receive scores. */
export const isScoredAttribute = (attribute) =>
  !attribute?.isDirectIdentifier && !attribute?.isExcluded;

/**
 * An attribute that was added to the dataset or included again after the assessment has no
 * scores yet.
 */
export const isUnratedAttribute = (attribute) =>
  isScoredAttribute(attribute) &&
  ATTRIBUTE_SCALE_FIELDS.some((field) => attribute[field] == null);

/**
 * ID of the dataset column. In data sharing activities, attributeId refers to the
 * assessed attribute instead.
 */
export const getColumnId = ({ datasetAttributeId, attributeId }) =>
  datasetAttributeId ?? attributeId;
