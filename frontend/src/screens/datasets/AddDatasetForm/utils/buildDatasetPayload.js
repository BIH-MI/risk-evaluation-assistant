import { getCountsForDataType } from "features/attributeProfiling/attributeStatistics";
import { toAttributeSchemaPayload } from "screens/datasets/utils/attributePayload";

/**
 * Only the schema and aggregate counts are listed here. Example values, value
 * frequencies, and file contents must never be added.
 */
const buildAttributePayload = (column) => ({
  ...toAttributeSchemaPayload({
    name: column.field,
    dataType: column.level,
    measurementScale: column.measurementScale,
    excluded: column.excluded,
  }),
  // Attributes that were added by hand have no column in a file.
  originalColumnName: column.originalColumnName ?? null,
  ...getCountsForDataType(column.countsByMarkerRule, column.level),
});

const buildTablePayload = ({ name, columnMeta = [] }) => ({
  name: name.replace(/\.csv$/i, ""),
  attributes: columnMeta.map(buildAttributePayload),
});

/** Converts the form state into the API payload. The files stay in the browser. */
export function buildDatasetPayload({
  name,
  description,
  sharedUsers,
  tables,
}) {
  return {
    name: name.trim(),
    description: description.trim(),
    sharedUsernames: sharedUsers.map((user) => user.username),
    tables: tables.map(buildTablePayload),
  };
}
