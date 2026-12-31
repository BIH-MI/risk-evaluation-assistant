import React, { useEffect, useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import CopyDialog from "components/feedback/CopyDialog";
import DeletionDialog from "components/feedback/DeletionDialog";
import FormLoading from "components/feedback/FormLoading";
import RABox from "components/layout/RABox";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import {
  copyRecipientApi,
  fetchRecipientDeletionImpactApi,
} from "api/recipients";

import {
  deleteRecipient,
  fetchRecipients,
} from "store/recipients/recipientsThunks";
import getRecipientsTableData from "./getRecipientsTableData";

import { fetchRecipientAssessments } from "../../store/recipientAssessments/recipientAssessmentsThunks";
import { useRecordCopy } from "hooks/editing/useRecordCopy";
import { useRecordDeletion } from "hooks/editing/useRecordDeletion";
import { useSessionExpired } from "hooks/session/useSessionExpired";

export default function Recipients() {
  const { user } = useAuth();
  const token = user?.access_token;

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const sessionExpired = useSessionExpired();

  const {
    items: rawRecipients,
    status,
    error,
  } = useSelector((state) => state.recipients);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!token) return;
    dispatch(fetchRecipients(token)).then(() => setIsLoaded(true));
    dispatch(fetchRecipientAssessments(token));
  }, [dispatch, token]);

  const recipients = useMemo(() => {
    if (!Array.isArray(rawRecipients)) return [];
    return [...rawRecipients].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA;
    });
  }, [rawRecipients]);

  const { requestCopy, copyDialog, copyAlert } = useRecordCopy({
    records: recipients,
    copyRecord: ({ id, version }, name) =>
      copyRecipientApi(id, version, name, token),
    reload: () => dispatch(fetchRecipients(token)),
  });

  const { requestDeletion, deletionDialog, deletionAlert } = useRecordDeletion({
    loadImpact: ({ id }) => fetchRecipientDeletionImpactApi(id, token),
    deleteRecord: ({ id, version }) =>
      dispatch(deleteRecipient({ id, version, token })).unwrap(),
    reload: () => dispatch(fetchRecipients(token)),
  });

  const handleAdd = useCallback(() => navigate("/recipients/new"), [navigate]);

  const handleEdit = useCallback(
    (recipientId) => navigate(`/recipients/${recipientId}/edit`),
    [navigate]
  );

  const handleViewAssessments = useCallback(
    (recipientId) => navigate(`/recipients/${recipientId}/assessments`),
    [navigate]
  );

  const handleAddAssessment = useCallback(
    (recipientId) => navigate(`/recipients/${recipientId}/assessments/new`),
    [navigate]
  );

  const { columns, rows } = useMemo(
    () =>
      getRecipientsTableData(
        recipients,
        handleEdit,
        requestCopy,
        requestDeletion,
        handleViewAssessments,
        handleAddAssessment,
        t
      ),
    [
      recipients,
      handleEdit,
      requestCopy,
      requestDeletion,
      handleViewAssessments,
      handleAddAssessment,
      t,
    ]
  );

  // Rows from an earlier visit are shown at once and updated in the background.
  if (!isLoaded && recipients.length === 0) return <FormLoading />;

  return (
    <RABox>
      <RABox py={3}>
        <DataTable
          table={{ columns, rows }}
          canSearch
          searchColumnKey="name"
          searchPlaceholder={t("recipients.list.searchPlaceholder")}
          canAdd
          onAddClick={handleAdd}
        />
      </RABox>

      {copyDialog && <CopyDialog {...copyDialog} />}

      <DeletionDialog
        {...deletionDialog}
        title={t("recipients.list.deleteTitle")}
        warning={t("recipients.list.deleteWarning")}
        cancelText={t("recipients.list.cancel")}
        confirmText={t("recipients.list.delete")}
      />

      <RAFloatingAlertStack
        alerts={[
          copyAlert,
          deletionAlert,
          {
            id: "failed",
            color: "error",
            message:
              status === "failed" && !sessionExpired
                ? error || t("recipients.list.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
