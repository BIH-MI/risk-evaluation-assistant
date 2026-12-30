import { isUnratedAttribute } from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/assessmentTableUtils";
import {
  buildAttributeRow,
  getAttributesById,
} from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/attributeRows";

/**
 * Lists the other assessments of a dataset. The scores do not depend on the
 * configuration, so assessments of all configurations are offered.
 */
export const findPreviousAssessments = ({
  assessments,
  datasetId,
  assessmentId,
}) =>
  assessments.filter(
    (assessment) =>
      assessment.datasetId === datasetId && assessment.id !== assessmentId
  );

/** Names the scoring system, because it decides whether the scores can be copied. */
export const getPreviousAssessmentLabel = ({
  name,
  attributeScoringSystemName,
  attributeScoringSystemVersion,
}) =>
  `${name} - ${attributeScoringSystemName} v${attributeScoringSystemVersion}`;

/**
 * Scores can only be copied between assessments with the same version of the scoring
 * system, because the levels of another version can have other values.
 */
export const hasScoringSystemVersion = (assessment, scoringSystem) =>
  assessment.attributeScoringSystemVersionId === scoringSystem?.versionId;

/**
 * Copies the attribute scores of an earlier assessment of the same dataset. Attributes
 * that are not rated there keep their current scores.
 */
export function copyPreviousScores(tables, previousAssessment, scoringSystem) {
  const previousAttributes = getAttributesById(
    previousAssessment.tableAssessments
  );

  return tables.map((table) => ({
    ...table,
    attributes: table.attributes.map((attribute) => {
      const previousScores = previousAttributes.get(attribute.attributeId);
      return previousScores &&
        !attribute.isExcluded &&
        !isUnratedAttribute(previousScores)
        ? buildAttributeRow(attribute, previousScores, scoringSystem)
        : attribute;
    }),
  }));
}
