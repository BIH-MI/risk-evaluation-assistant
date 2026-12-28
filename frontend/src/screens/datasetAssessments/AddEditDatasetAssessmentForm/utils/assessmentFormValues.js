import {
  describeAttributeScores,
  mergeAttributeScores,
} from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/compareAttributeScores";
import { mergeFields, textField } from "utils/compareVersions";
import {
  describeAnswers,
  getQuestionnaire,
  getSavedAnswers,
  mergeAnswers,
} from "utils/questionnaire";
import { buildAssessmentTables } from "./buildAssessmentTables";

export const DATASET_ASSESSMENT_PHASE = "DATASET_ASSESSMENT";

/**
 * Values of a new assessment before the user enters anything. The form shows
 * suggestions for the name, configuration, scoring system and attribute scores.
 * Questionnaire answers require an explicit selection.
 */
export const EMPTY_ASSESSMENT_FORM = {
  datasetId: "",
  configurationId: "",
  scoringSystemId: "",
  name: null,
  description: "",
  answers: {},
  tables: null,
};

/** The assessment is loaded together with its dataset. */
export function mapAssessmentToFormValues(assessment) {
  return {
    datasetId: assessment.datasetId,
    configurationId: assessment.configurationId,
    scoringSystemId: assessment.attributeScoringSystemId,
    name: assessment.name || "",
    description: assessment.description || "",
    answers: getSavedAnswers(assessment),
    tables: buildAssessmentTables({
      dataset: assessment.dataset,
      scoringSystem: assessment.attributeScoringSystem,
      savedTables: assessment.tableAssessments,
    }),
  };
}

/** Lists the entries of the form for the comparison with a newer version. */
export function describeAssessment(values, assessment, language, t) {
  const { questions } = getQuestionnaire(
    assessment.configuration,
    DATASET_ASSESSMENT_PHASE
  );

  return [
    textField(
      "name",
      t("datasetAssessments.form.assessmentNameLabel"),
      values.name
    ),
    textField(
      "description",
      t("datasetAssessments.form.descriptionLabel"),
      values.description
    ),
    ...describeAnswers(values.answers, questions, language),
    ...describeAttributeScores(
      values.tables,
      assessment.attributeScoringSystem,
      t
    ),
  ];
}

export function mergeAssessment(savedValues, ownValues, keepOwn) {
  return {
    ...mergeFields(savedValues, ownValues, keepOwn),
    answers: mergeAnswers(savedValues.answers, ownValues.answers, keepOwn),
    tables: mergeAttributeScores(savedValues.tables, ownValues.tables, keepOwn),
  };
}
