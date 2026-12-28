import React, { useEffect, useMemo, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import DeletionDialog from "components/feedback/DeletionDialog";
import RABox from "components/layout/RABox";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import { fetchRecipientAssessmentDeletionImpactApi } from "api/recipientAssessments";

import getRecipientAssessmentsTableData from "./getRecipientAssessmentsTableData";
import {
  fetchRecipientAssessments,
  fetchRecipientAssessmentsByRecipientId,
  deleteRecipientAssessment,
} from "store/recipientAssessments/recipientAssessmentsThunks";
import { useRecordDeletion } from "hooks/editing/useRecordDeletion";
import { useSessionExpired } from "hooks/session/useSessionExpired";

export default function RecipientAssessments() {
  const { recipientId: rawId } = useParams();
  const recipientId = rawId ? Number(rawId) : null;
  const { user } = useAuth();
  const token = user?.access_token;

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const sessionExpired = useSessionExpired();

  // Redux data
  const {
    items,
    status,
    error: errorMsg,
  } = useSelector((state) => state.recipientAssessments);

  const loadAssessments = useCallback(() => {
    if (!token) return;
    if (recipientId != null) {
      // Context-specific fetch
      dispatch(fetchRecipientAssessmentsByRecipientId({ recipientId, token }));
    } else {
      // Global fetch
      dispatch(fetchRecipientAssessments(token));
    }
  }, [dispatch, token, recipientId]);

  useEffect(loadAssessments, [loadAssessments]);

  const sortedAssessments = useMemo(() => {
    if (!Array.isArray(items)) return [];

    return [...items].sort((a, b) => {
      // Sort by lastModifiedDate, fallback to creationDate
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA; // Newest first
    });
  }, [items]);

  const { requestDeletion, deletionDialog, deletionAlert } = useRecordDeletion({
    loadImpact: (assessment) =>
      fetchRecipientAssessmentDeletionImpactApi(
        assessment.recipientId,
        assessment.id,
        token
      ),
    deleteRecord: (assessment) =>
      dispatch(
        deleteRecipientAssessment({
          recipientId: assessment.recipientId,
          assessmentId: assessment.id,
          version: assessment.version,
          token,
        })
      ).unwrap(),
    reload: loadAssessments,
  });

  const handleEdit = useCallback(
    (rId, aId) => navigate(`/recipients/${rId}/assessments/${aId}/edit`),
    [navigate]
  );

  // Build table columns & rows
  const { columns, rows } = useMemo(
    () =>
      getRecipientAssessmentsTableData(
        sortedAssessments,
        handleEdit,
        requestDeletion,
        t
      ),
    [sortedAssessments, handleEdit, requestDeletion, t]
  );

  return (
    <RABox>
      <RABox py={3} sx={{ "& .MuiTableRow-root": { height: 65 } }}>
        <DataTable
          table={{ columns, rows }}
          canSearch
          showTotalEntries
          isSorted
          searchColumnKey="organization"
          searchPlaceholder={t("recipientAssessments.list.searchPlaceholder")}
        />
      </RABox>

      <DeletionDialog
        {...deletionDialog}
        title={t("recipientAssessments.list.confirmDeletionTitle")}
        warning={t("recipientAssessments.list.deleteWarning")}
        cancelText={t("recipientAssessments.list.keepIt")}
        confirmText={t("recipientAssessments.list.delete")}
      />

      <RAFloatingAlertStack
        alerts={[
          deletionAlert,
          {
            id: "loading",
            color: "info",
            dismissible: false,
            message:
              status === "loading" ? t("recipientAssessments.list.loading") : "",
          },
          {
            id: "failed",
            color: "error",
            message:
              status === "failed" && !sessionExpired
                ? errorMsg || t("recipientAssessments.list.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
