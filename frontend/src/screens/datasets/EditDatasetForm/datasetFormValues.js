import {
  EXISTS,
  attributeField,
  attributeKey,
  describeSharedUsers,
  getAttributeName,
  mergeFields,
  mergeSharedUsers,
  textField,
} from "utils/compareVersions";
import { MeasurementScale, isCompatibleScale } from "utils/MeasurementScale";

export function toDatasetFormValues(dataset) {
  return {
    name: dataset.name || "",
    description: dataset.description || "",
    sharedUsernames: dataset.sharedUsernames || [],
    tables: (dataset.tables || []).map((table) => ({
      ...table,
      attributes: table.attributes || [],
    })),
  };
}

const listAttributes = (tables) =>
  tables.flatMap(({ attributes }) => attributes || []);

/**
 * Lists the attributes whose measurement scale does not fit their data type.
 *
 * A combination that is already stored is accepted until the user changes it. Otherwise,
 * nothing else in such a dataset could be edited.
 */
export function findIncompatibleAttributes(tables, savedTables) {
  const savedAttributes = new Map(
    listAttributes(savedTables).map((attribute) => [attribute.id, attribute])
  );

  return listAttributes(tables).filter(({ id, dataType, measurementScale }) => {
    const saved = savedAttributes.get(id);
    const isStoredCombination =
      saved?.dataType === dataType &&
      saved.measurementScale === measurementScale;
    return (
      !isStoredCombination && !isCompatibleScale(dataType, measurementScale)
    );
  });
}

const tableKey = (tableId) => `table:${tableId}`;
export const tableNameKey = (tableId) => `table:${tableId}:name`;

function describeAttribute(attribute, displayName, t) {
  const { id, name, dataType, excluded } = attribute;
  // Attributes that were saved before scales were introduced have none.
  const scale = attribute.measurementScale || MeasurementScale.UNKNOWN;

  return attributeField(
    { id, name: displayName },
    [
      {
        property: "name",
        label: t("datasets.attributesTable.name"),
        value: name,
        text: name,
      },
      {
        property: "dataType",
        label: t("datasets.attributesTable.dataType"),
        value: dataType,
        text: t(`attributeProfiling.dataTypes.${dataType}`, {
          defaultValue: dataType,
        }),
      },
      {
        property: "measurementScale",
        label: t("attributeProfiling.statistics.measurementScale"),
        value: scale,
        text: t(`attributeProfiling.scales.${scale}`),
      },
      {
        property: "excluded",
        label: t("datasets.attributesTable.excluded"),
        value: Boolean(excluded),
        text: t(excluded ? "common.yes" : "common.no"),
      },
    ],
    t
  );
}

function describeTable(table, tables, t) {
  const label = t("datasets.form.tableName");

  return {
    key: tableKey(table.id),
    type: "field",
    label,
    value: EXISTS,
    text: table.name,
    parts: [
      textField(tableNameKey(table.id), label, table.name),
      ...table.attributes.map((attribute) =>
        describeAttribute(
          attribute,
          getAttributeName(attribute.name, table.name, tables),
          t
        )
      ),
    ],
  };
}

/** Lists the entries of the form for the comparison with a newer version. */
export function describeDataset(values, t) {
  const { name, description, sharedUsernames, tables } = values;

  return [
    textField("name", t("datasets.form.datasetNameLabel"), name),
    textField(
      "description",
      t("datasets.form.datasetDescriptionLabel"),
      description
    ),
    ...describeSharedUsers(sharedUsernames, t("datasets.form.sharedUsers")),
    ...tables.map((table) => describeTable(table, tables, t)),
  ];
}

function mergeTables(savedTables, ownTables, keepOwn) {
  const ownTablesById = new Map(ownTables.map((table) => [table.id, table]));
  const ownAttributesById = new Map(
    listAttributes(ownTables).map((attribute) => [attribute.id, attribute])
  );
  // The form can only change a table or an attribute as a whole by removing it.
  const isStillAvailable = (key) => !keepOwn.has(key);

  return savedTables
    .filter(({ id }) => isStillAvailable(tableKey(id)))
    .map((table) => ({
      ...table,
      name: keepOwn.has(tableNameKey(table.id))
        ? ownTablesById.get(table.id).name
        : table.name,
      attributes: table.attributes
        .filter(({ id }) => isStillAvailable(attributeKey(id)))
        .map((attribute) =>
          mergeFields(
            attribute,
            ownAttributesById.get(attribute.id),
            keepOwn,
            (property) => attributeKey(attribute.id, property)
          )
        ),
    }));
}

export function mergeDataset(savedValues, ownValues, keepOwn) {
  return {
    ...mergeFields(savedValues, ownValues, keepOwn),
    sharedUsernames: mergeSharedUsers(
      savedValues.sharedUsernames,
      ownValues.sharedUsernames,
      keepOwn
    ),
    tables: mergeTables(savedValues.tables, ownValues.tables, keepOwn),
  };
}
