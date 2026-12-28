import { toAttributeSchemaPayload } from "screens/datasets/utils/attributePayload";

/** Excluded attributes stay part of the dataset schema. */
const buildTablePayload = ({ id, name, attributes = [] }) => ({
  id,
  name,
  attributes: attributes.map(toAttributeSchemaPayload),
});

/**
 * Converts the values of the edit form into the API payload. The statistics are not
 * part of it: they were stored when the dataset was registered and never change.
 *
 * @param {Object} values - Values of the form.
 * @param {number} version - Version of the dataset that they are based on.
 */
export function buildEditDatasetPayload(
  { name, description, sharedUsernames, tables },
  version
) {
  return {
    version,
    name: name.trim(),
    description: description.trim(),
    sharedUsernames,
    tables: tables.map(buildTablePayload),
  };
}
