import React, { useEffect, useMemo, useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  copyRecipientAssessmentApi,
  fetchRecipientAssessmentDeletionImpactApi,
} from "api/recipientAssessments";

import getRecipientAssessmentsTableData from "./getRecipientAssessmentsTableData";
import {
  fetchRecipientAssessments,
  fetchRecipientAssessmentsByRecipientId,
  deleteRecipientAssessment,
} from "store/recipientAssessments/recipientAssessmentsThunks";
import { useRecordCopy } from "hooks/editing/useRecordCopy";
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

  const {
    items,
    status,
    error: errorMsg,
  } = useSelector((state) => state.recipientAssessments);
  const [isLoaded, setIsLoaded] = useState(false);

  const loadAssessments = useCallback(async () => {
    if (!token) return;
    if (recipientId != null) {
      await dispatch(
        fetchRecipientAssessmentsByRecipientId({ recipientId, token })
      );
    } else {
      await dispatch(fetchRecipientAssessments(token));
    }
    setIsLoaded(true);
  }, [dispatch, token, recipientId]);

  // Until the new list is loaded, the store still contains the previous one.
  useEffect(() => setIsLoaded(false), [recipientId]);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const sortedAssessments = useMemo(() => {
    if (!Array.isArray(items)) return [];

    return [...items].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA; // Newest first
    });
  }, [items]);

  const { requestCopy, copyDialog, copyAlert } = useRecordCopy({
    records: sortedAssessments,
    copyRecord: (assessment, name) =>
      copyRecipientAssessmentApi(
        assessment.recipientId,
        assessment.id,
        assessment.version,
        name,
        token
      ),
    reload: loadAssessments,
  });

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

  const { columns, rows } = useMemo(
    () =>
      getRecipientAssessmentsTableData(
        sortedAssessments,
        handleEdit,
        requestCopy,
        requestDeletion,
        t
      ),
    [sortedAssessments, handleEdit, requestCopy, requestDeletion, t]
  );

  if (!isLoaded) return <FormLoading />;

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

      {copyDialog && <CopyDialog {...copyDialog} />}

      <DeletionDialog
        {...deletionDialog}
        title={t("recipientAssessments.list.confirmDeletionTitle")}
        warning={t("recipientAssessments.list.deleteWarning")}
        cancelText={t("recipientAssessments.list.keepIt")}
        confirmText={t("recipientAssessments.list.delete")}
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
                ? errorMsg || t("recipientAssessments.list.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
