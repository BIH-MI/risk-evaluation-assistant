import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";

import { fetchAttributeScoringSystemsApi } from "api/attributeScoringSystems";
import { fetchConfigurationsApi } from "api/configurations";
import {
  fetchDatasetAssessmentApi,
  fetchDatasetAssessmentsByDatasetIdApi,
} from "api/datasetAssessments";
import { fetchDatasetApi, fetchDatasetsApi } from "api/datasets";
import { isUnratedAttribute } from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/assessmentTableUtils";
import { useInitialData } from "hooks/editing/useInitialData";
import { useUnsavedChanges } from "hooks/editing/useUnsavedChanges";
import { useVersionedRecord } from "hooks/editing/useVersionedRecord";
import { buildSuggestedAssessmentName } from "utils/assessmentName";
import { getAttributeName } from "utils/compareVersions";
import { getErrorMessage, isRatingMissingError } from "utils/errors";
import {
  getCategoriesWithMissingAnswers,
  getQuestionnaire,
} from "utils/questionnaire";
import {
  addDatasetAssessment,
  updateDatasetAssessment,
} from "store/datasetAssessments/datasetAssessmentsThunks";
import {
  DATASET_ASSESSMENT_PHASE,
  describeAssessment,
  EMPTY_ASSESSMENT_FORM,
  mapAssessmentToFormValues,
  mergeAssessment,
} from "./utils/assessmentFormValues";
import { buildAssessmentPayload } from "./utils/buildAssessmentPayload";
import { buildAssessmentTables } from "./utils/buildAssessmentTables";
import { findPreviousAssessments } from "./utils/previousAssessment";

const EMPTY_CHOICES = { datasets: [], configurations: [], scoringSystems: [] };

/** Loads everything that can be selected for a new assessment. */
async function loadChoices(token) {
  const [datasets, configurations, scoringSystems] = await Promise.all([
    fetchDatasetsApi(token),
    fetchConfigurationsApi(token),
    fetchAttributeScoringSystemsApi(token, { activeOnly: true }),
  ]);
  return {
    // New assessments become part of the dataset.
    datasets: datasets.filter(({ permissions }) => permissions.canEdit),
    // Administrators also receive drafts, which cannot be used for assessments.
    configurations: configurations.filter(
      ({ status }) => status === "PUBLISHED"
    ),
    scoringSystems,
  };
}

/**
 * State, loading and saving of the dataset assessment form.
 *
 * @param {Object} options
 * @param {boolean} [options.isViewMode=false] - Read-only view.
 */
export default function useDatasetAssessmentForm({ isViewMode = false } = {}) {
  const params = useParams();
  const datasetId = Number(params.datasetId);
  const assessmentId = params.assessmentId ? Number(params.assessmentId) : null;
  const isEditMode = Boolean(assessmentId);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const token = user?.access_token;
  const { t, i18n } = useTranslation();
  const language = i18n.language?.split("-")[0] || "en";

  const [enteredValues, setEnteredValues] = useState({
    ...EMPTY_ASSESSMENT_FORM,
    datasetId,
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
      : `/datasets/${datasetId}/assessments/${assessmentId}/view`,
    load: async () => {
      const [savedAssessment, dataset] = await Promise.all([
        fetchDatasetAssessmentApi(datasetId, assessmentId, token),
        fetchDatasetApi(datasetId, token),
      ]);
      return { ...savedAssessment, dataset };
    },
    toValues: mapAssessmentToFormValues,
    setValues: setEnteredValues,
    describe: (newValues, record) =>
      describeAssessment(newValues, record, language, t),
    merge: mergeAssessment,
  });

  const { data: loadedChoices, error: choicesError } = useInitialData(
    isEditMode ? null : loadChoices,
    token
  );

  // A saved assessment keeps its dataset and the versions it was made with.
  const { datasets, configurations, scoringSystems } = assessment
    ? {
        datasets: [assessment.dataset],
        configurations: [assessment.configuration],
        scoringSystems: [assessment.attributeScoringSystem],
      }
    : loadedChoices || EMPTY_CHOICES;

  const dataset = datasets.find(({ id }) => id === enteredValues.datasetId);
  const configuration =
    configurations.find(({ id }) => id === enteredValues.configurationId) ||
    configurations.find(({ isDefault }) => isDefault) ||
    configurations[0];
  const scoringSystem =
    scoringSystems.find(({ id }) => id === enteredValues.scoringSystemId) ||
    scoringSystems.find(({ defaultSystem }) => defaultSystem) ||
    scoringSystems[0];
  const questionnaire = getQuestionnaire(
    configuration,
    DATASET_ASSESSMENT_PHASE
  );

  const suggestedTables = useMemo(
    () =>
      dataset && scoringSystem
        ? buildAssessmentTables({ dataset, scoringSystem })
        : [],
    [dataset, scoringSystem]
  );
  const values = {
    ...enteredValues,
    configurationId: configuration?.id ?? "",
    scoringSystemId: scoringSystem?.id ?? "",
    name: enteredValues.name ?? buildSuggestedAssessmentName(dataset),
    tables: enteredValues.tables ?? suggestedTables,
  };

  const categoriesWithMissingAnswers = getCategoriesWithMissingAnswers(
    questionnaire,
    values.answers
  );

  const unratedAttributes = values.tables.flatMap(({ tableName, attributes }) =>
    attributes
      .filter(isUnratedAttribute)
      .map(({ name }) => getAttributeName(name, tableName, values.tables))
  );

  const isReadOnly = isViewMode || isSubmitting;
  const isSubmitDisabled =
    isReadOnly ||
    !values.name.trim() ||
    !dataset ||
    !scoringSystem ||
    unratedAttributes.length > 0 ||
    questionnaire.categories.length === 0;

  // The scores of earlier assessments can be copied.
  const [datasetAssessments, setDatasetAssessments] = useState([]);
  const [datasetAssessmentsError, setDatasetAssessmentsError] = useState("");
  const selectedDatasetId = dataset?.id;

  useEffect(() => {
    if (isViewMode || !selectedDatasetId || !token) return undefined;

    let isCurrent = true;
    fetchDatasetAssessmentsByDatasetIdApi(selectedDatasetId, token)
      .then((assessments) => {
        if (isCurrent) setDatasetAssessments(assessments);
      })
      .catch((error) => {
        if (isCurrent) setDatasetAssessmentsError(getErrorMessage(error));
      });
    return () => {
      isCurrent = false;
    };
  }, [isViewMode, selectedDatasetId, token]);

  const changeValues = (changes) => {
    markChanged();
    setEnteredValues((previous) => ({ ...previous, ...changes }));
  };

  const handleDatasetChange = (newDatasetId) => {
    // An empty name is replaced by the suggestion for the new dataset.
    changeValues({
      datasetId: newDatasetId,
      name: enteredValues.name || null,
      tables: null,
    });
  };

  const handleConfigurationChange = (configurationId) => {
    // The answers belong to the questions of one configuration.
    changeValues({ configurationId, answers: {} });
    setActiveCategoryCode("");
  };

  const handleScoringSystemChange = (scoringSystemId) => {
    // The scores belong to the scale of one scoring system.
    changeValues({ scoringSystemId, tables: null });
  };

  const handleAnswerChange = (questionId, optionId) => {
    changeValues({
      answers: { ...enteredValues.answers, [questionId]: Number(optionId) },
    });
  };

  const changeTables = useCallback(
    (getTables) => {
      markChanged();
      setEnteredValues((previous) => ({
        ...previous,
        tables: getTables(previous.tables ?? suggestedTables),
      }));
    },
    [markChanged, suggestedTables]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitDisabled) return;
    if (categoriesWithMissingAnswers.length > 0) {
      // A custom configuration can have required questions on another tab.
      setActiveCategoryCode(categoriesWithMissingAnswers[0].code);
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    const payload = buildAssessmentPayload(
      values,
      configuration,
      scoringSystem
    );
    try {
      if (isEditMode) {
        const isSaved = await save(values, (version) =>
          dispatch(
            updateDatasetAssessment({
              datasetId,
              assessmentId,
              updatedAssessment: { ...payload, version },
              token,
            })
          ).unwrap()
        );
        if (!isSaved) return;
      } else {
        await dispatch(
          addDatasetAssessment({
            datasetId: values.datasetId,
            newAssessment: payload,
            token,
          })
        ).unwrap();
      }

      markSaved();
      navigate(`/datasets/${values.datasetId}/assessments`);
    } catch (error) {
      setSubmitError(
        // The form requires all ratings, but does not know attributes that were added to
        // the dataset after it was opened.
        isRatingMissingError(error)
          ? t("datasetAssessments.alerts.attributesChanged")
          : getErrorMessage(error, t("datasetAssessments.alerts.saveFailed"))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isLoaded: Boolean(assessment || loadedChoices),
    loadError: assessmentError || choicesError,
    values,
    datasets,
    configurations,
    scoringSystems,
    dataset,
    scoringSystem,
    questionnaire,
    categoriesWithMissingAnswers,
    unratedAttributes,
    previousAssessments: findPreviousAssessments({
      assessments: datasetAssessments,
      datasetId: selectedDatasetId,
      assessmentId,
    }),
    language,
    activeCategoryCode,
    isEditMode,
    isReadOnly,
    isSubmitting,
    isSubmitDisabled,
    alerts: [
      {
        id: "datasetAssessmentsError",
        color: "error",
        message: datasetAssessmentsError,
        onClose: () => setDatasetAssessmentsError(""),
      },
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
    changeTables,
    setActiveCategoryCode,
    handleDatasetChange,
    handleConfigurationChange,
    handleScoringSystemChange,
    handleAnswerChange,
    handleSubmit,
  };
}
