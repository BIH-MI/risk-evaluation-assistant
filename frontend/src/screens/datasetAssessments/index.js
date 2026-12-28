import React, { useCallback, useEffect, useMemo } from "react";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import DeletionDialog from "components/feedback/DeletionDialog";
import RABox from "components/layout/RABox";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import { fetchDatasetAssessmentDeletionImpactApi } from "api/datasetAssessments";

import getDatasetAssessmentsTableData from "./getDatasetAssessmentsTableData";
import {
  fetchDatasetAssessments,
  fetchDatasetAssessmentsByDatasetId,
  deleteDatasetAssessment,
} from "store/datasetAssessments/datasetAssessmentsThunks";

import { useRecordDeletion } from "hooks/editing/useRecordDeletion";
import { useSessionExpired } from "hooks/session/useSessionExpired";

export default function DatasetAssessments() {
  const { datasetId: rawId } = useParams();
  const datasetId = rawId ? Number(rawId) : null;
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { t } = useTranslation();
  const sessionExpired = useSessionExpired();
  const token = user?.access_token;

  // Redux data
  const {
    items: assessments,
    status,
    error: errorMsg,
  } = useSelector((state) => state.datasetAssessments);

  const loadAssessments = useCallback(() => {
    if (!token) return;
    if (datasetId != null) {
      dispatch(fetchDatasetAssessmentsByDatasetId({ datasetId, token }));
    } else {
      dispatch(fetchDatasetAssessments(token));
    }
  }, [dispatch, token, datasetId]);

  useEffect(loadAssessments, [loadAssessments]);

  const sortedAssessments = useMemo(() => {
    if (!Array.isArray(assessments)) return [];
    return [...assessments].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA;
    });
  }, [assessments]);

  const { requestDeletion, deletionDialog, deletionAlert } = useRecordDeletion({
    loadImpact: (assessment) =>
      fetchDatasetAssessmentDeletionImpactApi(
        assessment.datasetId,
        assessment.id,
        token
      ),
    deleteRecord: (assessment) =>
      dispatch(
        deleteDatasetAssessment({
          datasetId: assessment.datasetId,
          assessmentId: assessment.id,
          version: assessment.version,
          token,
        })
      ).unwrap(),
    reload: loadAssessments,
  });

  const handleEdit = useCallback(
    (dsId, assessmentId) =>
      navigate(`/datasets/${dsId}/assessments/${assessmentId}/edit`),
    [navigate]
  );

  // Table setup
  const { columns, rows } = useMemo(
    () =>
      getDatasetAssessmentsTableData(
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
          showTotalEntries
          isSorted
          noEndBorder
          canSearch
          searchColumnKey="name"
          searchPlaceholder={t("datasetAssessments.list.searchPlaceholder")}
        />
      </RABox>

      <DeletionDialog
        {...deletionDialog}
        title={t("datasetAssessments.list.confirmDeletionTitle")}
        warning={t("datasetAssessments.list.deleteWarning")}
        cancelText={t("datasetAssessments.list.keepIt")}
        confirmText={t("datasetAssessments.list.delete")}
      />

      <RAFloatingAlertStack
        alerts={[
          deletionAlert,
          {
            id: "loading",
            color: "info",
            dismissible: false,
            message:
              status === "loading" ? t("datasetAssessments.list.loading") : "",
          },
          {
            id: "failed",
            color: "error",
            message:
              status === "failed" && !sessionExpired
                ? errorMsg || t("datasetAssessments.list.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
