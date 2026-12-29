import { useCallback, useMemo, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import {
  createAttributeScoringSystemApi,
  fetchAttributeScoringSystemApi,
  updateAttributeScoringSystemApi,
} from "api/attributeScoringSystems";
import { useSaveConflict } from "hooks/editing/useSaveConflict";
import { useUnsavedChanges } from "hooks/editing/useUnsavedChanges";
import { getErrorMessage } from "utils/errors";

import {
  ATTRIBUTE_DIMENSIONS,
  MAX_SCORE_OPTIONS_PER_DIMENSION,
  MIN_SCORE_OPTIONS_PER_DIMENSION,
} from "./attributeScoringSystemConstants";
import {
  buildAttributeScoringSystemPayload,
  calculateDimensionValueRange,
  calculateScoringRanges,
  createEmptyScoringSystemForm,
  createScoreOptionClientId,
  getNextAvailableScoreLabel,
  hasScoringSystemFormErrors,
  normalizeDisplayNumber,
  normalizeScoringSystemToForm,
  sortScoreOptionsByValue,
  validateScoringSystemForm,
} from "./attributeScoringSystemFormUtils";

const LIST_ROUTE = "/configuration/attribute-scoring-systems";

/**
 * State and saving of the scoring system form.
 *
 * @param {Object} options
 * @param {?Object} options.scoringSystem - Saved system, or null for a new one.
 * @param {Object[]} options.systems - All systems; their names must be unique.
 */
export default function useAttributeScoringSystemForm({
  scoringSystem,
  systems,
}) {
  const navigate = useNavigate();
  // Also renders the form again after a language change, so the messages are translated.
  const { t } = useTranslation();
  const { user } = useAuth();
  const token = user?.access_token;

  const [initialForm] = useState(() =>
    scoringSystem
      ? normalizeScoringSystemToForm(scoringSystem)
      : createEmptyScoringSystemForm()
  );
  const [form, setForm] = useState(initialForm);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const { conflict, checkForConflict, clearConflict } = useSaveConflict(() =>
    fetchAttributeScoringSystemApi(scoringSystem.id, token)
  );
  const { markChanged, markSaved, hasUnsavedChanges } = useUnsavedChanges();

  const changeForm = useCallback(
    (update) => {
      markChanged();
      setForm(update);
    },
    [markChanged]
  );

  const validationErrors = validateScoringSystemForm(form, systems);
  const hasErrors = hasScoringSystemFormErrors(validationErrors);

  const ranges = useMemo(
    () => calculateScoringRanges(form.scoreOptions),
    [form.scoreOptions]
  );

  const dimensionRanges = useMemo(
    () =>
      ATTRIBUTE_DIMENSIONS.reduce((rangesByDimension, dimension) => {
        rangesByDimension[dimension.key] = calculateDimensionValueRange(
          form.scoreOptions[dimension.key]
        );
        return rangesByDimension;
      }, {}),
    [form.scoreOptions]
  );

  const updateField = useCallback(
    (field, value) => {
      changeForm((previous) => ({ ...previous, [field]: value }));
    },
    [changeForm]
  );

  const updateScoreOption = useCallback(
    (dimensionKey, optionClientId, changes) => {
      changeForm((previous) => {
        const options = previous.scoreOptions[dimensionKey] || [];

        return {
          ...previous,
          scoreOptions: {
            ...previous.scoreOptions,
            [dimensionKey]: options.map((option) =>
              option.clientId === optionClientId
                ? { ...option, ...changes }
                : option
            ),
          },
        };
      });
    },
    [changeForm]
  );

  const updateScoreOptionValue = useCallback(
    (dimensionKey, optionClientId, value) => {
      changeForm((previous) => {
        const options = previous.scoreOptions[dimensionKey] || [];

        return {
          ...previous,
          scoreOptions: {
            ...previous.scoreOptions,
            [dimensionKey]: sortScoreOptionsByValue(
              options.map((option) =>
                option.clientId === optionClientId
                  ? { ...option, value }
                  : option
              )
            ),
          },
        };
      });
    },
    [changeForm]
  );

  const addScoreOption = useCallback(
    (dimensionKey) => {
      changeForm((previous) => {
        const existingOptions = previous.scoreOptions[dimensionKey] || [];

        if (existingOptions.length >= MAX_SCORE_OPTIONS_PER_DIMENSION) {
          return previous;
        }

        const numericValues = existingOptions
          .map((option) => Number(option.value))
          .filter(Number.isFinite);
        const nextValue = numericValues.length
          ? Math.max(...numericValues) + 1
          : 1;

        return {
          ...previous,
          scoreOptions: {
            ...previous.scoreOptions,
            [dimensionKey]: sortScoreOptionsByValue([
              ...existingOptions,
              {
                clientId: createScoreOptionClientId(),
                label: getNextAvailableScoreLabel(existingOptions),
                value: normalizeDisplayNumber(nextValue),
              },
            ]),
          },
        };
      });
    },
    [changeForm]
  );

  const removeScoreOption = useCallback(
    (dimensionKey, optionClientId) => {
      changeForm((previous) => {
        const options = previous.scoreOptions[dimensionKey] || [];

        if (options.length <= MIN_SCORE_OPTIONS_PER_DIMENSION) {
          return previous;
        }

        return {
          ...previous,
          scoreOptions: {
            ...previous.scoreOptions,
            [dimensionKey]: options.filter(
              (option) => option.clientId !== optionClientId
            ),
          },
        };
      });
    },
    [changeForm]
  );

  const runSave = async (sendRequest) => {
    setSaving(true);
    setErrorMessage("");

    try {
      await sendRequest(buildAttributeScoringSystemPayload(form, initialForm));
      markSaved();
      navigate(LIST_ROUTE);
    } catch (error) {
      const hasConflict =
        Boolean(scoringSystem) && (await checkForConflict(error));
      if (!hasConflict) {
        setErrorMessage(
          getErrorMessage(error, t("attributeScoringSystems.alerts.saveError"))
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setShowErrors(true);
    if (hasErrors || saving) return;

    runSave((payload) =>
      scoringSystem
        ? updateAttributeScoringSystemApi(
            scoringSystem.id,
            // Version that the user edited. The backend rejects the update if someone
            // else has saved a newer one.
            { ...payload, version: scoringSystem.currentVersion },
            token
          )
        : createAttributeScoringSystemApi(payload, token)
    );
  };

  const saveAsNew = (name) =>
    runSave((payload) =>
      createAttributeScoringSystemApi(
        // A new system has no saved state that the backend could keep.
        { ...payload, name, active: form.active },
        token
      )
    );

  /**
   * Prevent accidental submission while editing numeric/text fields. Explicit
   * Save remains the only submission action, except from controls where Enter
   * is intentionally supported.
   */
  const handleFormKeyDown = useCallback((event) => {
    if (
      event.key === "Enter" &&
      event.target.tagName !== "TEXTAREA" &&
      event.target.tagName !== "BUTTON"
    ) {
      event.preventDefault();
    }
  }, []);

  return {
    form,
    saving,
    errorMessage,
    clearError: () => setErrorMessage(""),
    conflict,
    clearConflict,
    saveAsNew,
    hasUnsavedChanges,
    ranges,
    dimensionRanges,
    validationErrors,
    showErrors,
    updateField,
    updateScoreOption,
    updateScoreOptionValue,
    addScoreOption,
    removeScoreOption,
    handleSubmit,
    handleFormKeyDown,
  };
}
