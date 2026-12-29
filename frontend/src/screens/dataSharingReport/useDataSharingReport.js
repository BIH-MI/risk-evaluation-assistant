import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import { calculateTotalRiskApi } from "api/risk";
import {
  fetchDataSharingActivityById,
  updateManualRiskThreshold,
} from "store/dataSharingActivities/dataSharingActivitiesThunks";
import { fetchDatasets } from "store/datasets/datasetsThunks";
import { fetchDatasetAssessments } from "store/datasetAssessments/datasetAssessmentsThunks";
import { fetchRecipientAssessments } from "store/recipientAssessments/recipientAssessmentsThunks";
import {
  LEGACY_ATTRIBUTE_SCORING_SYSTEM,
  getIdentifiabilityScoreRange,
  getSensitivityScoreRange,
} from "utils/AttributeScale";
import { getErrorMessage, isStaleVersionError } from "utils/errors";
import {
  buildEffectiveTableAssessments,
  getAttributeThresholds,
  limitThreshold,
} from "./attributeClassification";

const findById = (items, id) => items.find((item) => item.id === id) || null;

/** An assessment is only missing for good if the user may not view it. */
const isRecordLoading = ({ status }, id, record) =>
  status === "loading" && Boolean(id) && !record;

/**
 * Loads everything the report shows, so that it also works when it is opened
 * directly instead of from the overview.
 */
function useReportSourceData(activityId, token) {
  const dispatch = useDispatch();
  const activities = useSelector((state) => state.dataSharingActivities);
  const datasetAssessments = useSelector((state) => state.datasetAssessments);
  const recipientAssessments = useSelector(
    (state) => state.recipientAssessments
  );
  const datasets = useSelector((state) => state.datasets);
  const [loadingError, setLoadingError] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const loadSourceData = useCallback(async () => {
    setLoadingError(null);
    // Only the Excel export needs the datasets, so the report does not wait for them.
    dispatch(fetchDatasets(token));

    await Promise.all([
      dispatch(fetchDataSharingActivityById({ id: activityId, token }))
        .unwrap()
        .catch(setLoadingError),
      // Without these records, the report leaves out the respective details.
      dispatch(fetchDatasetAssessments(token)),
      dispatch(fetchRecipientAssessments(token)),
    ]);
    setIsLoaded(true);
  }, [activityId, dispatch, token]);

  useEffect(() => {
    if (token) loadSourceData();
  }, [loadSourceData, token]);

  // The overview may already have loaded the activity, so the calculation can start at once.
  const activity =
    activities.current?.id === activityId
      ? activities.current
      : findById(activities.items, activityId);
  const datasetAssessment = findById(
    datasetAssessments.items,
    activity?.datasetAssessmentId
  );
  const recipientAssessment = findById(
    recipientAssessments.items,
    activity?.recipientAssessmentId
  );
  const dataset = findById(datasets.items, datasetAssessment?.datasetId);

  return {
    activity,
    datasetAssessment,
    recipientAssessment,
    dataset,
    isLoaded,
    isLoadingReportData:
      isRecordLoading(activities, activityId, activity) ||
      isRecordLoading(
        datasetAssessments,
        activity?.datasetAssessmentId,
        datasetAssessment
      ) ||
      isRecordLoading(
        recipientAssessments,
        activity?.recipientAssessmentId,
        recipientAssessment
      ),
    isLoadingStatistics: datasets.status === "loading" && !dataset,
    loadingError,
    setLoadingError,
    loadSourceData,
  };
}

function getThresholdSource(temporaryThreshold, activity) {
  if (temporaryThreshold !== null) return "thresholdTemporary";
  return activity?.manualRiskThreshold == null
    ? "thresholdConfigured"
    : "thresholdSaved";
}

/**
 * Collects the data of one report. The result is calculated again whenever the
 * activity or the overall risk threshold changes. A threshold entered here is
 * temporary until somebody who may edit the activity saves it.
 */
export default function useDataSharingReport() {
  const { id } = useParams();
  const activityId = Number(id);
  const { user } = useAuth();
  const token = user?.access_token;
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const {
    activity,
    datasetAssessment,
    recipientAssessment,
    dataset,
    isLoaded,
    isLoadingReportData,
    isLoadingStatistics,
    loadingError,
    setLoadingError,
    loadSourceData,
  } = useReportSourceData(activityId, token);

  const attributeScoringSystem =
    datasetAssessment?.attributeScoringSystem ||
    LEGACY_ATTRIBUTE_SCORING_SYSTEM;
  const effectiveTables = useMemo(
    () =>
      buildEffectiveTableAssessments({
        activityTableAssessments: activity?.tableAssessments,
        datasetTableAssessments: datasetAssessment?.tableAssessments,
        dataset,
        scoringSystem: attributeScoringSystem,
      }),
    [
      activity?.tableAssessments,
      attributeScoringSystem,
      dataset,
      datasetAssessment?.tableAssessments,
    ]
  );

  const identifiabilityRange = getIdentifiabilityScoreRange(
    attributeScoringSystem
  );
  const sensitivityRange = getSensitivityScoreRange(attributeScoringSystem);
  const defaultThresholds = getAttributeThresholds(
    datasetAssessment,
    attributeScoringSystem
  );
  const [identifiabilityThreshold, setIdentifiabilityThreshold] = useState(
    defaultThresholds.identifiabilityThreshold
  );
  const [sensitivityThreshold, setSensitivityThreshold] = useState(
    defaultThresholds.sensitivityThreshold
  );

  // Entered values stay when the same data is loaded again.
  useEffect(() => {
    setIdentifiabilityThreshold(defaultThresholds.identifiabilityThreshold);
    setSensitivityThreshold(defaultThresholds.sensitivityThreshold);
  }, [
    defaultThresholds.identifiabilityThreshold,
    defaultThresholds.sensitivityThreshold,
  ]);

  // Overall risk threshold that the user tries out. Without one (null), the
  // calculation uses the saved or configured threshold.
  const [temporaryThreshold, setTemporaryThreshold] = useState(null);
  const [totalRiskResult, setTotalRiskResult] = useState(null);
  const [isComputing, setIsComputing] = useState(false);
  // True after the first calculation, also if it failed.
  const [isCalculated, setIsCalculated] = useState(false);
  const [calculationError, setCalculationError] = useState(null);

  const isActivityLoaded = Boolean(activity);
  const activityVersion = activity?.version;

  // The backend calculates with the saved activity, so every new version of the
  // activity needs a new result.
  useEffect(() => {
    if (!isActivityLoaded || !token) return undefined;

    // Only the latest request counts, because older ones can finish later.
    let isLatestRequest = true;
    setIsComputing(true);
    setCalculationError(null);

    calculateTotalRiskApi(
      { activityId, manualRiskThreshold: temporaryThreshold },
      token
    )
      .then((result) => {
        if (isLatestRequest) setTotalRiskResult(result);
      })
      .catch((error) => {
        if (!isLatestRequest) return;
        // An older result would not belong to the selected threshold.
        setTotalRiskResult(null);
        setCalculationError(error);
      })
      .finally(() => {
        if (!isLatestRequest) return;
        setIsComputing(false);
        setIsCalculated(true);
      });

    return () => {
      isLatestRequest = false;
    };
  }, [
    activityId,
    activityVersion,
    isActivityLoaded,
    temporaryThreshold,
    token,
  ]);

  const [isSavingThreshold, setIsSavingThreshold] = useState(false);
  const [savingError, setSavingError] = useState(null);

  /**
   * Saves the temporary threshold with the activity. Without one, the saved threshold is
   * removed. If the activity was changed in the meantime, nothing is saved, and the
   * report shows the current version first.
   */
  const saveRiskThreshold = async () => {
    setIsSavingThreshold(true);
    setSavingError(null);

    try {
      await dispatch(
        updateManualRiskThreshold({
          id: activityId,
          version: activity.version,
          manualRiskThreshold: temporaryThreshold,
          token,
        })
      ).unwrap();
      setTemporaryThreshold(null);
    } catch (error) {
      setSavingError(error);
      if (isStaleVersionError(error)) loadSourceData();
    } finally {
      setIsSavingThreshold(false);
    }
  };

  const getReportErrorMessage = () => {
    if (isStaleVersionError(savingError)) {
      return t("report.summary.thresholdNotSaved");
    }
    if (savingError) {
      return getErrorMessage(
        savingError,
        t("report.summary.saveThresholdError")
      );
    }
    if (calculationError) {
      return getErrorMessage(calculationError, t("report.calculateError"));
    }
    return loadingError
      ? getErrorMessage(loadingError, t("report.notFound"))
      : "";
  };

  const clearError = () => {
    setSavingError(null);
    setCalculationError(null);
    setLoadingError(null);
  };

  return {
    activityId,
    activity,
    datasetAssessment,
    recipientAssessment,

    // Assessments contain the configuration version that they were made with.
    datasetConfiguration: datasetAssessment?.configuration ?? null,
    recipientConfiguration: recipientAssessment?.configuration ?? null,
    attributeScoringSystem,

    effectiveTables,

    totalRiskResult,
    isComputing,
    // The report appears when it is complete. Records from an earlier visit are shown at
    // once, and later requests do not replace the whole report.
    isInitialLoading: !isCalculated || (!isLoaded && isLoadingReportData),
    isLoadingReportData,
    isLoadingStatistics,
    loadingError,
    errorMessage: getReportErrorMessage(),

    temporaryThreshold,
    thresholdSource: getThresholdSource(temporaryThreshold, activity),
    canSaveThreshold: Boolean(activity?.permissions.canEdit),
    isSavingThreshold,

    identifiabilityThreshold,
    sensitivityThreshold,
    identifiabilityRange,
    sensitivityRange,

    setTemporaryThreshold,
    saveRiskThreshold,
    updateIdentifiabilityThreshold: (value) =>
      setIdentifiabilityThreshold(limitThreshold(value, identifiabilityRange)),
    updateSensitivityThreshold: (value) =>
      setSensitivityThreshold(limitThreshold(value, sensitivityRange)),

    clearError,
  };
}
