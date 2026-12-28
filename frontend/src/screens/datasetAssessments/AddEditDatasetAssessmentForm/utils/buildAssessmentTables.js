import {
  buildAttributeRow,
  getAttributesById,
} from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/attributeRows";

/**
 * Lists all attributes of the dataset with their scores.
 *
 * @param {Object} params
 * @param {Object} params.dataset
 * @param {Object} params.scoringSystem
 * @param {Object[]} [params.savedTables] - Saved scores of the assessment.
 */
export function buildAssessmentTables({
  dataset,
  scoringSystem,
  savedTables = [],
}) {
  const savedScores = getAttributesById(savedTables);

  return dataset.tables.map((table) => ({
    tableId: table.id,
    tableName: table.name,
    attributes: table.attributes.map(({ id, name, excluded }) =>
      buildAttributeRow(
        { attributeId: id, name, isExcluded: Boolean(excluded) },
        savedScores.get(id),
        scoringSystem
      )
    ),
  }));
}
