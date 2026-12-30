import {
  ATTRIBUTE_SCALE_FIELDS,
  getAttributeScaleOption,
} from "utils/AttributeScale";
import {
  attributeField,
  attributeKey,
  getAttributeName,
  mergeFields,
} from "utils/compareVersions";
import { getAttributesById } from "./attributeRows";

function describeScore(attribute, field, scoringSystem, t) {
  const score = attribute[field];
  const option = getAttributeScaleOption(score, field, scoringSystem);

  return {
    property: field,
    label: t(`datasetAssessments.attributesTable.${field}`),
    value: score,
    text:
      score == null
        ? t("datasetAssessments.attributesTable.notRated")
        : option?.label || String(score),
  };
}

/**
 * Lists the scores of all attributes for the comparison with a newer version, see
 * compareVersions. Excluded attributes are not assessed.
 */
export function describeAttributeScores(tables, scoringSystem, t) {
  const describeAttribute = (attribute, tableName) => {
    const { attributeId, name } = attribute;
    const isDirectIdentifier = Boolean(attribute.isDirectIdentifier);

    return attributeField(
      { id: attributeId, name: getAttributeName(name, tableName, tables) },
      [
        {
          property: "isDirectIdentifier",
          label: t("datasetAssessments.attributesTable.directIdentifier"),
          value: isDirectIdentifier,
          text: t(isDirectIdentifier ? "common.yes" : "common.no"),
          // The scores of direct identifiers are not used.
          parts: isDirectIdentifier
            ? undefined
            : ATTRIBUTE_SCALE_FIELDS.map((field) =>
                describeScore(attribute, field, scoringSystem, t)
              ),
        },
      ],
      t
    );
  };

  return tables.flatMap(({ tableName, attributes }) =>
    attributes
      .filter(({ isExcluded }) => !isExcluded)
      .map((attribute) => describeAttribute(attribute, tableName))
  );
}

function mergeScores(savedAttribute, ownAttribute, keepOwn) {
  const getKey = (property) =>
    attributeKey(savedAttribute.attributeId, property);

  // The scores belong to the decision whether the attribute is a direct identifier.
  const changedProperties = keepOwn.has(getKey("isDirectIdentifier"))
    ? new Set(["isDirectIdentifier", ...ATTRIBUTE_SCALE_FIELDS].map(getKey))
    : keepOwn;
  return mergeFields(savedAttribute, ownAttribute, changedProperties, getKey);
}

export function mergeAttributeScores(savedTables, ownTables, keepOwn) {
  const ownAttributes = getAttributesById(ownTables);
  return savedTables.map((table) => ({
    ...table,
    attributes: table.attributes.map((attribute) =>
      mergeScores(attribute, ownAttributes.get(attribute.attributeId), keepOwn)
    ),
  }));
}
