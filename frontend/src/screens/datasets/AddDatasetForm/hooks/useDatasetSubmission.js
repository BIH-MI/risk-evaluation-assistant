import { useCallback, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { addDataset } from "store/datasets/datasetsThunks";
import { getErrorMessage } from "utils/errors";
import { buildDatasetPayload } from "../utils/buildDatasetPayload";
import { validateDatasetSubmission } from "../validation/datasetSubmissionValidation";

/** Validates and saves the schema and aggregate statistics of a new dataset. */
export function useDatasetSubmission({
  name,
  description,
  sharedUsers,
  tables,
  token,
  t,
  setErrors,
  onSaved,
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();
      // Every request creates a dataset, so a second one must not start meanwhile.
      if (isSubmitting || !name.trim()) return;

      const showTablesError = (message) =>
        setErrors((current) => ({ ...current, tables: message }));
      const validationMessage = validateDatasetSubmission({ tables, t });
      if (validationMessage) {
        showTablesError(validationMessage);
        return;
      }

      setIsSubmitting(true);
      dispatch(
        addDataset({
          newDataset: buildDatasetPayload({
            name,
            description,
            sharedUsers,
            tables,
          }),
          token,
        })
      )
        .unwrap()
        .then(() => {
          onSaved();
          navigate("/datasets");
        })
        .catch((error) =>
          showTablesError(
            getErrorMessage(error, t("datasets.alerts.submissionFailed"))
          )
        )
        .finally(() => setIsSubmitting(false));
    },
    [
      description,
      dispatch,
      isSubmitting,
      name,
      navigate,
      onSaved,
      setErrors,
      sharedUsers,
      t,
      tables,
      token,
    ]
  );

  return { handleSubmit, isSubmitting };
}
