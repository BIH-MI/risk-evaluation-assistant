import { buildTablesPayload } from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/attributeRows";
import { buildAnswerPayload } from "utils/questionnaire";

/**
 * @param {Object} values - Values of the form.
 * @param {Object} configuration - Configuration version that the form shows.
 * @param {Object} scoringSystem - Scoring system version that the form shows. A new
 *   assessment keeps both versions, even if newer ones were saved in the meantime.
 */
export function buildAssessmentPayload(values, configuration, scoringSystem) {
  return {
    name: values.name,
    description: values.description,
    configurationId: configuration.id,
    configurationVersionId: configuration.versionId,
    attributeScoringSystemId: scoringSystem.id,
    attributeScoringSystemVersionId: scoringSystem.versionId,
    answers: buildAnswerPayload(values.answers),
    tableAssessments: buildTablesPayload(values.tables),
  };
}
