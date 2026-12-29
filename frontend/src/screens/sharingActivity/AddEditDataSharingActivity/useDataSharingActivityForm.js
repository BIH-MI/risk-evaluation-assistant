import { useCallback, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";

import { fetchDataSharingActivityByIdApi } from "api/dataSharingActivities";
import { fetchDatasetAssessmentsApi } from "api/datasetAssessments";
import { fetchDatasetsApi } from "api/datasets";
import { fetchRecipientAssessmentsApi } from "api/recipientAssessments";
import { fetchRecipientsApi } from "api/recipients";
import { calculateTotalRiskApi } from "api/risk";
import { useInitialData } from "hooks/editing/useInitialData";
import { useUnsavedChanges } from "hooks/editing/useUnsavedChanges";
import { useVersionedRecord } from "hooks/editing/useVersionedRecord";
import { useSharedUsers } from "hooks/users/useSharedUsers";
import { buildAttributeEvidence } from "screens/datasetAssessments/evidence/buildAttributeEvidence";
import {
  createDataSharingActivity,
  updateDataSharingActivity,
} from "store/dataSharingActivities/dataSharingActivitiesThunks";
import {
  getErrorMessage,
  isResultIncompleteError,
  isStaleVersionError,
} from "utils/errors";
import {
  allowsUnassessedRecipient,
  requiresRecipientAssessment,
} from "utils/releaseModel";
import {
  alignWithSources,
  buildActivityTables,
  buildDataSharingActivityPayload,
  describeAcceptanceProblem,
  describeActivity,
  EMPTY_ACTIVITY_FORM,
  findById,
  getOriginalScores,
  isRecipientComplete,
  mapActivityToFormValues,
  mergeActivity,
} from "./dataSharingActivityFormUtils";

const EMPTY_SOURCES = {
  datasets: [],
  datasetAssessments: [],
  recipients: [],
  recipientAssessments: [],
};

/** Loads the records that the user can select, including those shared by others. */
async function loadSources(token) {
  const sources = await Promise.all([
    fetchDatasetsApi(token),
    fetchDatasetAssessmentsApi(token),
    fetchRecipientsApi(token),
    fetchRecipientAssessmentsApi(token),
  ]);
  const [datasets, datasetAssessments, recipients, recipientAssessments] =
    sources.map((records) =>
      records.filter(({ permissions }) => permissions.canUse)
    );
  return { datasets, datasetAssessments, recipients, recipientAssessments };
}

/**
 * Loads the current result of a saved activity. If it cannot be calculated, the activity
 * can still be edited, but not accepted.
 */
async function loadResult(activityId, token) {
  try {
    return await calculateTotalRiskApi({ activityId }, token);
  } catch {
    return null;
  }
}

/**
 * State, loading and saving of the data sharing activity form.
 *
 * @param {Object} options
 * @param {boolean} [options.isViewMode=false] - Read-only view.
 */
export function useDataSharingActivityForm({ isViewMode = false } = {}) {
  const params = useParams();
  const activityId = params.id ? Number(params.id) : null;
  const isEditMode = Boolean(activityId);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const token = user?.access_token;
  const { t } = useTranslation();

  const [formValues, setFormValues] = useState(EMPTY_ACTIVITY_FORM);
  const { sharedUsers, setSharedUsers, setSharedUsernames } = useSharedUsers();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { markChanged, markSaved, hasUnsavedChanges } = useUnsavedChanges();

  const values = {
    ...formValues,
    sharedUsernames: sharedUsers.map(({ username }) => username),
  };

  const {
    record: activity,
    loadError: activityError,
    save,
    fieldSources,
    conflictDialog,
  } = useVersionedRecord({
    recordId: activityId,
    token,
    viewPath: isViewMode ? null : `/data-sharing-activities/${activityId}/view`,
    load: async () => {
      const [savedActivity, sources, result] = await Promise.all([
        fetchDataSharingActivityByIdApi(activityId, token),
        loadSources(token),
        isViewMode ? null : loadResult(activityId, token),
      ]);
      return { ...savedActivity, sources, result };
    },
    toValues: mapActivityToFormValues,
    setValues: (newValues, { sources }) => {
      const { sharedUsernames, ...otherValues } = alignWithSources(
        newValues,
        sources
      );
      setSharedUsernames(sharedUsernames);
      setFormValues(otherValues);
    },
    describe: (newValues, record) => describeActivity(newValues, record, t),
    merge: mergeActivity,
    // A new review status is a decision about the version that the user has seen.
    isVersionSpecific: (newValues, record) =>
      newValues.reviewStatus !== record.reviewStatus,
  });

  const { data: loadedSources, error: sourcesError } = useInitialData(
    isEditMode ? null : loadSources,
    token
  );
  const sources = activity?.sources || loadedSources || EMPTY_SOURCES;

  const dataset = findById(sources.datasets, values.datasetId);
  const datasetAssessment = findById(
    sources.datasetAssessments,
    values.datasetAssessmentId
  );
  const recipientAssessment = findById(
    sources.recipientAssessments,
    values.recipientAssessmentId
  );

  const attributeEvidenceById = useMemo(
    () => buildAttributeEvidence({ dataset }),
    [dataset]
  );
  const originalScores = useMemo(
    () => (datasetAssessment ? getOriginalScores(datasetAssessment) : {}),
    [datasetAssessment]
  );

  const isRecipientRequired = requiresRecipientAssessment(values.releaseModel);
  const isRecipientAssessmentRequired =
    isRecipientRequired ||
    (Boolean(values.recipientId) &&
      !allowsUnassessedRecipient(values.releaseModel));
  // The backend combines both assessments in one calculation and rejects different
  // configurations. Versions of the same configuration are allowed; the report tells
  // if their risk models differ.
  const hasConfigurationMismatch =
    isRecipientRequired &&
    Boolean(datasetAssessment && recipientAssessment) &&
    datasetAssessment.configurationId !== recipientAssessment.configurationId;

  // Only then can the activity be saved.
  const isAssessmentComplete =
    Boolean(values.releaseModel && datasetAssessment) &&
    isRecipientComplete(values, sources) &&
    !hasConfigurationMismatch;

  // The status can only be changed in the edit form.
  const acceptanceProblem =
    activity && !isViewMode
      ? describeAcceptanceProblem(activity, values, isAssessmentComplete, t)
      : "";

  const isReadOnly = isViewMode || isSubmitting;
  const isSubmitDisabled =
    isReadOnly || !values.name.trim() || !isAssessmentComplete;

  const changeValues = (changes) => {
    markChanged();
    setFormValues((previous) => ({ ...previous, ...changes }));
  };

  const handleSharedUsersChange = (_, users) => {
    markChanged();
    setSharedUsers(users || []);
  };

  const handleRecipientChange = (recipientId) =>
    changeValues({ recipientId, recipientAssessmentId: "" });

  const handleDatasetChange = (datasetId) =>
    changeValues({ datasetId, datasetAssessmentId: "", tables: null });

  const handleDatasetAssessmentChange = (datasetAssessmentId) => {
    // Overridden scores belong to the attributes of one assessment.
    const newAssessment = findById(
      sources.datasetAssessments,
      datasetAssessmentId
    );
    changeValues({
      datasetAssessmentId,
      tables: values.tables && buildActivityTables(newAssessment),
    });
  };

  const handleOverrideChange = (isOverridden) =>
    changeValues({
      tables: isOverridden ? buildActivityTables(datasetAssessment) : null,
    });

  const changeTables = useCallback(
    (getTables) => {
      markChanged();
      setFormValues((previous) => ({
        ...previous,
        tables: getTables(previous.tables),
      }));
    },
    [markChanged]
  );

  const describeSubmitError = (error) => {
    // All other conflicts open the dialog. A stale version is only reported here if a
    // new review status has to be confirmed for the current versions.
    if (isStaleVersionError(error)) {
      return t("dataSharingActivities.review.changedMeanwhile");
    }
    if (isResultIncompleteError(error)) {
      return t("dataSharingActivities.review.acceptanceUnavailable");
    }
    return getErrorMessage(error, t("dataSharingActivities.alerts.saveFailed"));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitDisabled) return;

    setIsSubmitting(true);
    setSubmitError("");

    const payload = buildDataSharingActivityPayload(values);
    try {
      if (isEditMode) {
        const isSaved = await save(values, (version) =>
          dispatch(
            updateDataSharingActivity({
              id: activityId,
              updatedActivity: {
                ...payload,
                version,
                // Only a changed status is a decision. With an unchanged one, the backend
                // returns an accepted activity to review if inputs of its assessment change.
                reviewStatus: values.reviewStatus,
                // An acceptance only applies to the versions shown in the form.
                datasetAssessmentVersion: datasetAssessment.version,
                recipientAssessmentVersion: recipientAssessment?.version,
              },
              token,
            })
          ).unwrap()
        );
        if (!isSaved) return;
      } else {
        await dispatch(
          createDataSharingActivity({ newActivity: payload, token })
        ).unwrap();
      }

      markSaved();
      navigate("/data-sharing-activities");
    } catch (error) {
      setSubmitError(describeSubmitError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isLoaded: Boolean(activity || loadedSources),
    loadError: activityError || sourcesError,
    activity,
    values,
    sharedUsers,
    sources,
    datasetAssessment,
    attributeEvidenceById,
    originalScores,
    isRecipientRequired,
    isRecipientAssessmentRequired,
    hasConfigurationMismatch,
    acceptanceProblem,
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
    handleSharedUsersChange,
    handleRecipientChange,
    handleDatasetChange,
    handleDatasetAssessmentChange,
    handleOverrideChange,
    changeTables,
    handleSubmit,
  };
}
