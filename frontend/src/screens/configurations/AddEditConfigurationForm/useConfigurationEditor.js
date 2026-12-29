import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useNavigate } from "react-router-dom";

import { fetchConfigurationDraftApi } from "api/configurations";
import { useSaveConflict } from "hooks/editing/useSaveConflict";
import { setFullConfig } from "store/configurations/configurationSlice";
import {
  createConfiguration,
  fetchConfiguration,
  publishConfiguration,
  saveConfigurationDraft,
} from "store/configurations/configurationThunks";
import { getErrorMessage } from "utils/errors";
import { DEFAULT_MINIMUM_CLASS_SIZE } from "./MinimumClassSizeField";

const NEW_CONFIGURATION = {
  id: null,
  name: "",
  description: "",
  categories: [
    {
      code: "IMPACT",
      name: "Impact",
      assessmentPhase: "DATASET_ASSESSMENT",
      riskEffect: "INCREASES_RISK",
      riskBands: [],
    },
    {
      code: "CONTROLS",
      name: "Controls",
      assessmentPhase: "RECIPIENT_ASSESSMENT",
      riskEffect: "DECREASES_RISK",
      riskBands: [],
    },
    {
      code: "LIKELIHOOD",
      name: "Likelihood",
      assessmentPhase: "RECIPIENT_ASSESSMENT",
      riskEffect: "INCREASES_RISK",
      riskBands: [],
    },
  ],
  questions: [],
  riskMatrix: [],
  thresholds: [],
  minimumEquivalenceClassSize: DEFAULT_MINIMUM_CLASS_SIZE,
  // Shown in the report: the parameters do not come from a publication.
  provenance: { origin: "CUSTOM" },
};

/**
 * Loading and saving of the configuration editor. The entries are in the Redux store,
 * because each part of the editor changes them on its own.
 *
 * Changes are always saved in a draft. For a published configuration without one, the
 * editor starts with the published content, and the first save creates the draft.
 *
 * @param {?number} configId - Saved configuration, or null for a new one.
 * @param {boolean} isViewMode - Shows the published version instead of the draft.
 */
export default function useConfigurationEditor(configId, isViewMode) {
  const dispatch = useDispatch();
  const store = useStore();
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = user?.access_token;
  const { t, i18n } = useTranslation();

  const configuration = useSelector(
    (state) => state.configurations.configDetails
  );
  // Without unsaved changes, the editor shows exactly this object.
  const savedConfigurationRef = useRef(null);

  const [loadError, setLoadError] = useState(null);
  // "draft" or "publish" while a request is running, so that the button of this action
  // can show it. Null means that nothing is being saved.
  const [savingAction, setSavingAction] = useState(null);
  const { conflict, checkForConflict, clearConflict } = useSaveConflict(() =>
    fetchConfigurationDraftApi(configId, token)
  );
  const [alert, setAlert] = useState({ color: "success", message: "" });

  const showSavedConfiguration = useCallback(
    (savedConfiguration) => {
      savedConfigurationRef.current = savedConfiguration;
      dispatch(setFullConfig(savedConfiguration));
    },
    [dispatch]
  );

  const isLoaded = Boolean(configuration) && configuration.id === configId;

  // A renewed access token must not replace the entries, so a configuration is
  // loaded only once.
  useEffect(() => {
    if (isLoaded) return undefined;
    if (!configId) {
      showSavedConfiguration({
        ...NEW_CONFIGURATION,
        defaultLanguage: i18n.resolvedLanguage,
      });
      return undefined;
    }
    if (!token) return undefined;

    let isCurrent = true;
    dispatch(fetchConfiguration({ id: configId, isDraft: !isViewMode, token }))
      .unwrap()
      .then((loadedConfiguration) => {
        if (!isCurrent) return;
        setLoadError(null);
        showSavedConfiguration(loadedConfiguration);
      })
      .catch((error) => {
        if (isCurrent) setLoadError(error);
      });

    return () => {
      isCurrent = false;
    };
  }, [
    configId,
    dispatch,
    i18n,
    isLoaded,
    isViewMode,
    showSavedConfiguration,
    token,
  ]);

  // The store outlives the editor, so the next one must not start with these entries.
  useEffect(() => () => dispatch(setFullConfig(null)), [dispatch]);

  const hasUnsavedChanges = useCallback(() => {
    // Text fields hand over their text only when they lose the focus.
    document.activeElement?.blur();
    return (
      store.getState().configurations.configDetails !==
      savedConfigurationRef.current
    );
  }, [store]);

  const showError = useCallback(
    (message) => setAlert({ color: "error", message }),
    []
  );

  const runSave = async (action, save, errorFallback) => {
    setSavingAction(action);
    try {
      await save();
    } catch (error) {
      const hasConflict = Boolean(configId) && (await checkForConflict(error));
      if (!hasConflict) showError(getErrorMessage(error, errorFallback));
    } finally {
      setSavingAction(null);
    }
  };

  /** Saves the entries with one of the thunks and continues with the saved version. */
  const saveRevision = (action, thunk, successMessage) =>
    runSave(action, async () => {
      const savedConfiguration = await dispatch(
        thunk({ configuration, token })
      ).unwrap();

      showSavedConfiguration(savedConfiguration);
      setAlert({ color: "success", message: successMessage });
    });

  /** Saves the entries as a new draft and continues with it. */
  const create = (name) =>
    runSave(
      "draft",
      async () => {
        const createdConfiguration = await dispatch(
          createConfiguration({
            configuration: { ...configuration, name },
            token,
          })
        ).unwrap();

        // The entries are saved, so the UnsavedChangesGuard must not stop the navigation.
        savedConfigurationRef.current = configuration;
        clearConflict();
        setAlert({
          color: "success",
          message: t("configurations.editor.successSave"),
        });
        navigate(`/configuration/${createdConfiguration.id}/edit`);
      },
      t("configurations.editor.errorCreate")
    );

  return {
    configuration,
    isLoaded,
    loadError,
    isSaving: savingAction !== null,
    savingAction,
    conflict,
    clearConflict,
    alert,
    showError,
    clearAlert: () => setAlert((current) => ({ ...current, message: "" })),
    hasUnsavedChanges,
    saveDraft: () =>
      configId
        ? saveRevision(
            "draft",
            saveConfigurationDraft,
            t("configurations.editor.successSave")
          )
        : create(configuration.name),
    publish: () =>
      saveRevision(
        "publish",
        publishConfiguration,
        t("configurations.editor.successPublish")
      ),
    saveAsNew: create,
  };
}
