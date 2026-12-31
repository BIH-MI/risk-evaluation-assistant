import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import CopyDialog from "components/feedback/CopyDialog";
import DeletionDialog from "components/feedback/DeletionDialog";
import FormLoading from "components/feedback/FormLoading";
import RABox from "components/layout/RABox";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import {
  copyDatasetAssessmentApi,
  fetchDatasetAssessmentDeletionImpactApi,
} from "api/datasetAssessments";

import getDatasetAssessmentsTableData from "./getDatasetAssessmentsTableData";
import {
  fetchDatasetAssessments,
  fetchDatasetAssessmentsByDatasetId,
  deleteDatasetAssessment,
} from "store/datasetAssessments/datasetAssessmentsThunks";

import { useRecordCopy } from "hooks/editing/useRecordCopy";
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

  const {
    items: assessments,
    status,
    error: errorMsg,
  } = useSelector((state) => state.datasetAssessments);
  const [isLoaded, setIsLoaded] = useState(false);

  const loadAssessments = useCallback(async () => {
    if (!token) return;
    if (datasetId != null) {
      await dispatch(fetchDatasetAssessmentsByDatasetId({ datasetId, token }));
    } else {
      await dispatch(fetchDatasetAssessments(token));
    }
    setIsLoaded(true);
  }, [dispatch, token, datasetId]);

  // Until the new list is loaded, the store still contains the previous one.
  useEffect(() => setIsLoaded(false), [datasetId]);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const sortedAssessments = useMemo(() => {
    if (!Array.isArray(assessments)) return [];
    return [...assessments].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA;
    });
  }, [assessments]);

  const { requestCopy, copyDialog, copyAlert } = useRecordCopy({
    records: sortedAssessments,
    copyRecord: (assessment, name) =>
      copyDatasetAssessmentApi(
        assessment.datasetId,
        assessment.id,
        assessment.version,
        name,
        token
      ),
    reload: loadAssessments,
  });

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

  const { columns, rows } = useMemo(
    () =>
      getDatasetAssessmentsTableData(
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
          showTotalEntries
          isSorted
          noEndBorder
          canSearch
          searchColumnKey="name"
          searchPlaceholder={t("datasetAssessments.list.searchPlaceholder")}
        />
      </RABox>

      {copyDialog && <CopyDialog {...copyDialog} />}

      <DeletionDialog
        {...deletionDialog}
        title={t("datasetAssessments.list.confirmDeletionTitle")}
        warning={t("datasetAssessments.list.deleteWarning")}
        cancelText={t("datasetAssessments.list.keepIt")}
        confirmText={t("datasetAssessments.list.delete")}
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
                ? errorMsg || t("datasetAssessments.list.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
