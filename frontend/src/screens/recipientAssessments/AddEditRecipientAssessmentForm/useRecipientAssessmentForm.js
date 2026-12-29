import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";

import { fetchConfigurationsApi } from "api/configurations";
import { fetchRecipientAssessmentApi } from "api/recipientAssessments";
import { fetchRecipientApi, fetchRecipientsApi } from "api/recipients";
import { useInitialData } from "hooks/editing/useInitialData";
import { useUnsavedChanges } from "hooks/editing/useUnsavedChanges";
import { useVersionedRecord } from "hooks/editing/useVersionedRecord";
import { buildSuggestedAssessmentName } from "utils/assessmentName";
import { getErrorMessage } from "utils/errors";
import {
  getCategoriesWithMissingAnswers,
  getQuestionnaire,
} from "utils/questionnaire";
import {
  addRecipientAssessment,
  updateRecipientAssessment,
} from "store/recipientAssessments/recipientAssessmentsThunks";
import {
  buildRecipientAssessmentPayload,
  describeRecipientAssessment,
  EMPTY_RECIPIENT_ASSESSMENT_FORM,
  mapAssessmentToFormValues,
  mergeRecipientAssessment,
  RECIPIENT_ASSESSMENT_PHASE,
} from "./recipientAssessmentFormUtils";

const EMPTY_CHOICES = { recipients: [], configurations: [] };

/** Loads everything that can be selected for a new assessment. */
async function loadChoices(token) {
  const [recipients, configurations] = await Promise.all([
    fetchRecipientsApi(token),
    fetchConfigurationsApi(token),
  ]);
  return {
    // New assessments become part of the recipient.
    recipients: recipients.filter(({ permissions }) => permissions.canEdit),
    // Administrators also receive drafts, which cannot be used for assessments.
    configurations: configurations.filter(
      ({ status }) => status === "PUBLISHED"
    ),
  };
}

/**
 * State, loading and saving of the recipient assessment form.
 *
 * @param {Object} options
 * @param {boolean} [options.isViewMode=false] - Read-only view.
 */
export default function useRecipientAssessmentForm({
  isViewMode = false,
} = {}) {
  const params = useParams();
  const recipientId = Number(params.recipientId);
  const assessmentId = params.assessmentId ? Number(params.assessmentId) : null;
  const isEditMode = Boolean(assessmentId);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const token = user?.access_token;
  const { t, i18n } = useTranslation();
  const language = i18n.language?.split("-")[0] || "en";

  const [enteredValues, setEnteredValues] = useState({
    ...EMPTY_RECIPIENT_ASSESSMENT_FORM,
    recipientId,
  });
  const [activeCategoryCode, setActiveCategoryCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { markChanged, markSaved, hasUnsavedChanges } = useUnsavedChanges();

  const {
    record: assessment,
    loadError: assessmentError,
    save,
    fieldSources,
    conflictDialog,
  } = useVersionedRecord({
    recordId: assessmentId,
    token,
    viewPath: isViewMode
      ? null
      : `/recipients/${recipientId}/assessments/${assessmentId}/view`,
    load: async () => {
      const [savedAssessment, recipient] = await Promise.all([
        fetchRecipientAssessmentApi(recipientId, assessmentId, token),
        fetchRecipientApi(recipientId, token),
      ]);
      return { ...savedAssessment, recipient };
    },
    toValues: mapAssessmentToFormValues,
    setValues: setEnteredValues,
    describe: (newValues, record) =>
      describeRecipientAssessment(newValues, record, language, t),
    merge: mergeRecipientAssessment,
  });

  const { data: loadedChoices, error: choicesError } = useInitialData(
    isEditMode ? null : loadChoices,
    token
  );

  // A saved assessment keeps its recipient and the version of its configuration.
  const { recipients, configurations } = assessment
    ? {
        recipients: [assessment.recipient],
        configurations: [assessment.configuration],
      }
    : loadedChoices || EMPTY_CHOICES;

  const recipient = recipients.find(
    ({ id }) => id === enteredValues.recipientId
  );
  const configuration =
    configurations.find(({ id }) => id === enteredValues.configurationId) ||
    configurations.find(({ isDefault }) => isDefault) ||
    configurations[0];
  const questionnaire = getQuestionnaire(
    configuration,
    RECIPIENT_ASSESSMENT_PHASE
  );

  const values = {
    ...enteredValues,
    configurationId: configuration?.id ?? "",
    name: enteredValues.name ?? buildSuggestedAssessmentName(recipient),
  };

  const categoriesWithMissingAnswers = getCategoriesWithMissingAnswers(
    questionnaire,
    values.answers
  );

  const isReadOnly = isViewMode || isSubmitting;
  const isSubmitDisabled =
    isReadOnly ||
    !values.name.trim() ||
    !recipient ||
    questionnaire.categories.length === 0;

  const changeValues = (changes) => {
    markChanged();
    setEnteredValues((previous) => ({ ...previous, ...changes }));
  };

  const handleRecipientChange = (newRecipientId) => {
    // An empty name is replaced by the suggestion for the new recipient.
    changeValues({
      recipientId: newRecipientId,
      name: enteredValues.name || null,
    });
  };

  const handleConfigurationChange = (configurationId) => {
    // The answers belong to the questions of one configuration.
    changeValues({ configurationId, answers: {} });
    setActiveCategoryCode("");
  };

  const handleAnswerChange = (questionId, optionId) => {
    changeValues({
      answers: { ...enteredValues.answers, [questionId]: Number(optionId) },
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitDisabled) return;
    if (categoriesWithMissingAnswers.length > 0) {
      // Only one category is visible, so the user might not see the missing answer.
      setActiveCategoryCode(categoriesWithMissingAnswers[0].code);
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    const payload = buildRecipientAssessmentPayload(values, configuration);
    try {
      if (isEditMode) {
        const isSaved = await save(values, (version) =>
          dispatch(
            updateRecipientAssessment({
              recipientId,
              assessmentId,
              updatedAssessment: { ...payload, version },
              token,
            })
          ).unwrap()
        );
        if (!isSaved) return;
      } else {
        await dispatch(
          addRecipientAssessment({
            recipientId: values.recipientId,
            newAssessment: payload,
            token,
          })
        ).unwrap();
      }

      markSaved();
      navigate(`/recipients/${values.recipientId}/assessments`);
    } catch (error) {
      setSubmitError(
        getErrorMessage(error, t("recipientAssessments.alerts.saveFailed"))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isLoaded: Boolean(assessment || loadedChoices),
    loadError: assessmentError || choicesError,
    values,
    recipients,
    configurations,
    questionnaire,
    categoriesWithMissingAnswers,
    language,
    activeCategoryCode,
    isEditMode,
    isReadOnly,
    isSubmitting,
    isSubmitDisabled,
    alerts: [
      {
        id: "submitError",
        color: "error",
        message: submitError,
        onClose: () => setSubmitError(""),
      },
    ],
    fieldSources,
    conflictDialog,
    hasUnsavedChanges,
    changeValues,
    setActiveCategoryCode,
    handleRecipientChange,
    handleConfigurationChange,
    handleAnswerChange,
    handleSubmit,
  };
}
