export const getTableIdsKey = (tables) =>
  (Array.isArray(tables) ? tables : [])
    .map((tbl) => String(tbl.tableId))
    .join("|");

/** Direct identifiers and excluded attributes do not receive scores. */
export const isScoredAttribute = (attribute) =>
  !attribute?.isDirectIdentifier && !attribute?.isExcluded;

/**
 * ID of the dataset column. In data sharing activities, attributeId refers to the
 * assessed attribute instead.
 */
export const getColumnId = ({ datasetAttributeId, attributeId }) =>
  datasetAttributeId ?? attributeId;
