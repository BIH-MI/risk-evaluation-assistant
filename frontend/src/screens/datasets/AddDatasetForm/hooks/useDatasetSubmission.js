import { useCallback } from "react";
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

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();
      if (!name.trim()) return;

      const showTablesError = (message) =>
        setErrors((current) => ({ ...current, tables: message }));
      const validationMessage = validateDatasetSubmission({ tables, t });
      if (validationMessage) {
        showTablesError(validationMessage);
        return;
      }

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
        );
    },
    [
      description,
      dispatch,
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

  return handleSubmit;
}
