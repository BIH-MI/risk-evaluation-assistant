import React, { useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import DeletionDialog from "components/feedback/DeletionDialog";
import RABox from "components/layout/RABox";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import { fetchRecipientDeletionImpactApi } from "api/recipients";

import {
  deleteRecipient,
  fetchRecipients,
} from "store/recipients/recipientsThunks";
import getRecipientsTableData from "./getRecipientsTableData";

import { fetchRecipientAssessments } from "../../store/recipientAssessments/recipientAssessmentsThunks";
import { useRecordDeletion } from "hooks/editing/useRecordDeletion";
import { useSessionExpired } from "hooks/session/useSessionExpired";

export default function Recipients() {
  const { user } = useAuth();
  const token = user?.access_token;

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const sessionExpired = useSessionExpired();

  // Redux state
  const {
    items: rawRecipients,
    status,
    error,
  } = useSelector((state) => state.recipients);

  // Fetch recipients & assessments
  useEffect(() => {
    if (!token) return;
    dispatch(fetchRecipients(token));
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

  const { requestDeletion, deletionDialog, deletionAlert } = useRecordDeletion({
    loadImpact: ({ id }) => fetchRecipientDeletionImpactApi(id, token),
    deleteRecord: ({ id, version }) =>
      dispatch(deleteRecipient({ id, version, token })).unwrap(),
    reload: () => dispatch(fetchRecipients(token)),
  });

  // Handlers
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

  // Build table
  const { columns, rows } = useMemo(
    () =>
      getRecipientsTableData(
        recipients,
        handleEdit,
        requestDeletion,
        handleViewAssessments,
        handleAddAssessment,
        t
      ),
    [
      recipients,
      handleEdit,
      requestDeletion,
      handleViewAssessments,
      handleAddAssessment,
      t,
    ]
  );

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

      <DeletionDialog
        {...deletionDialog}
        title={t("recipients.list.deleteTitle")}
        warning={t("recipients.list.deleteWarning")}
        cancelText={t("recipients.list.cancel")}
        confirmText={t("recipients.list.delete")}
      />

      <RAFloatingAlertStack
        alerts={[
          deletionAlert,
          {
            id: "loading",
            color: "info",
            dismissible: false,
            message: status === "loading" ? t("recipients.list.loading") : "",
          },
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
