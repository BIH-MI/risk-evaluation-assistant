import { mergeFields, textField } from "utils/compareVersions";
import {
  buildAnswerPayload,
  describeAnswers,
  getQuestionnaire,
  getSavedAnswers,
  mergeAnswers,
} from "utils/questionnaire";

export const RECIPIENT_ASSESSMENT_PHASE = "RECIPIENT_ASSESSMENT";

/**
 * Values of a new assessment before the user enters anything. The form shows
 * suggestions for the name and configuration. Questionnaire answers require
 * an explicit selection.
 */
export const EMPTY_RECIPIENT_ASSESSMENT_FORM = {
  recipientId: "",
  configurationId: "",
  name: null,
  description: "",
  contactName: "",
  email: "",
  telephone: "",
  department: "",
  answers: {},
};

/**
 * The form does not show the contact details, but every update replaces them, so they are
 * sent back unchanged.
 */
export function mapAssessmentToFormValues(assessment) {
  return {
    recipientId: assessment.recipientId,
    configurationId: assessment.configurationId,
    name: assessment.name || "",
    description: assessment.description || "",
    contactName: assessment.contactName || "",
    email: assessment.email || "",
    telephone: assessment.telephone || "",
    department: assessment.department || "",
    answers: getSavedAnswers(assessment),
  };
}

/** Lists the entries of the form for the comparison with a newer version. */
export function describeRecipientAssessment(values, assessment, language, t) {
  const { questions } = getQuestionnaire(
    assessment.configuration,
    RECIPIENT_ASSESSMENT_PHASE
  );

  return [
    textField(
      "name",
      t("recipientAssessments.form.assessmentNameLabel"),
      values.name
    ),
    textField(
      "description",
      t("recipientAssessments.form.descriptionLabel"),
      values.description
    ),
    ...describeAnswers(values.answers, questions, language),
  ];
}

export function mergeRecipientAssessment(savedValues, ownValues, keepOwn) {
  return {
    ...mergeFields(savedValues, ownValues, keepOwn),
    answers: mergeAnswers(savedValues.answers, ownValues.answers, keepOwn),
  };
}

/**
 * @param {Object} values - Values of the form.
 * @param {Object} configuration - Configuration version that the form shows. A new
 *   assessment keeps this version, even if a newer one was saved in the meantime.
 */
export function buildRecipientAssessmentPayload(values, configuration) {
  return {
    ...values,
    configurationVersionId: configuration.versionId,
    answers: buildAnswerPayload(values.answers),
  };
}
