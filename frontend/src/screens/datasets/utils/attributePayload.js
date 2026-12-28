/** Converts the schema of an attribute in the dataset forms into the API payload. */
export const toAttributeSchemaPayload = ({
  id,
  name,
  dataType,
  measurementScale,
  excluded,
}) => ({
  // Attributes of a new dataset have no ID yet.
  id: id ?? null,
  name,
  dataType,
  measurementScale: measurementScale ?? null,
  excluded: Boolean(excluded),
});
