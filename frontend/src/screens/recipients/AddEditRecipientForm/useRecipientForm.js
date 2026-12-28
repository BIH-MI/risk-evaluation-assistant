import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";

import { fetchRecipientApi } from "api/recipients";
import { useUnsavedChanges } from "hooks/editing/useUnsavedChanges";
import { useVersionedRecord } from "hooks/editing/useVersionedRecord";
import { useSharedUsers } from "hooks/users/useSharedUsers";
import { getErrorMessage } from "utils/errors";
import {
  addRecipient,
  updateRecipient,
} from "store/recipients/recipientsThunks";
import {
  describeRecipient,
  EMPTY_RECIPIENT_FORM,
  mapRecipientToFormValues,
  mergeRecipient,
} from "./recipientFormUtils";

/**
 * State, loading and saving of the recipient form.
 *
 * @param {Object} options
 * @param {boolean} [options.isViewMode=false] - Read-only view.
 */
export default function useRecipientForm({ isViewMode = false } = {}) {
  const { recipientId: rawRecipientId } = useParams();
  const recipientId = rawRecipientId ? Number(rawRecipientId) : null;
  const isEditMode = Boolean(recipientId);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const token = user?.access_token;
  const { t } = useTranslation();

  const [fields, setFields] = useState(EMPTY_RECIPIENT_FORM);
  const { sharedUsers, setSharedUsers, setSharedUsernames } = useSharedUsers();
  const values = {
    ...fields,
    sharedUsernames: sharedUsers.map(({ username }) => username),
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { markChanged, markSaved, hasUnsavedChanges } = useUnsavedChanges();

  const { record, loadError, save, fieldSources, conflictDialog } =
    useVersionedRecord({
      recordId: recipientId,
      token,
      viewPath: isViewMode ? null : `/recipients/${recipientId}/view`,
      load: () => fetchRecipientApi(recipientId, token),
      toValues: mapRecipientToFormValues,
      setValues: (newValues) => {
        setFields(newValues);
        setSharedUsernames(newValues.sharedUsernames);
      },
      describe: (newValues) => describeRecipient(newValues, t),
      merge: mergeRecipient,
    });

  const isReadOnly = isViewMode || isSubmitting;

  const handleFieldChange = (field, value) => {
    markChanged();
    setFields((previous) => ({ ...previous, [field]: value }));
  };

  const handleSharedUsersChange = (_event, users) => {
    markChanged();
    setSharedUsers(users);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isReadOnly) return;

    if (!values.name.trim()) {
      setSubmitError(t("recipients.alerts.nameRequired"));
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    try {
      if (isEditMode) {
        const isSaved = await save(values, (version) =>
          dispatch(
            updateRecipient({
              id: recipientId,
              updatedRecipient: { ...values, version },
              token,
            })
          ).unwrap()
        );
        if (!isSaved) return;
      } else {
        await dispatch(addRecipient({ newRecipient: values, token })).unwrap();
      }

      markSaved();
      navigate("/recipients");
    } catch (error) {
      setSubmitError(
        getErrorMessage(error, t("recipients.form.submissionFailed"))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    values,
    sharedUsers,
    isLoaded: !isEditMode || Boolean(record),
    loadError,
    isEditMode,
    isReadOnly,
    isSubmitting,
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
    handleFieldChange,
    handleSharedUsersChange,
    handleSubmit,
  };
}
