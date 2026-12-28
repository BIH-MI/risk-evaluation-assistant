import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useAuth } from "react-oidc-context";

import { previewRiskOutcomesApi } from "api/risk";
import { toRiskModelPayload } from "store/configurations/configurationThunks";
import { completeRiskModel } from "utils/riskModel";

const PREVIEW_DELAY_MS = 400;

/**
 * Loads the possible outcomes of the edited configuration, including unsaved
 * changes. The backend calculates them with the formulas of the real assessment,
 * so that the preview cannot differ from it.
 */
export default function useRiskOutcomes({ isReadOnly }) {
  const { user } = useAuth();
  const token = user?.access_token;
  // Selected one by one, so that other changes do not update the preview.
  const categories = useSelector(
    (state) => state.configurations.configDetails?.categories
  );
  const riskMatrix = useSelector(
    (state) => state.configurations.configDetails?.riskMatrix
  );
  const thresholds = useSelector(
    (state) => state.configurations.configDetails?.thresholds
  );

  const [outcomes, setOutcomes] = useState(null);
  const [hasError, setHasError] = useState(false);

  // The editor shows suggested values that are saved with the next update.
  const riskModel = useMemo(() => {
    const storedValues = { categories, riskMatrix, thresholds };
    return toRiskModelPayload(
      isReadOnly
        ? storedValues
        : { categories, ...completeRiskModel(storedValues) }
    );
  }, [categories, riskMatrix, thresholds, isReadOnly]);

  useEffect(() => {
    if (!token) return undefined;

    let isCurrent = true;
    const timer = setTimeout(() => {
      previewRiskOutcomesApi(riskModel, token)
        .then((result) => {
          if (!isCurrent) return;
          setOutcomes(result);
          setHasError(false);
        })
        .catch(() => {
          if (!isCurrent) return;
          setOutcomes(null);
          setHasError(true);
        });
    }, PREVIEW_DELAY_MS);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [riskModel, token]);

  return { outcomes, hasError };
}
