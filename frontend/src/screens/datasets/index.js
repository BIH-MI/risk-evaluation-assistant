import React, { useEffect, useMemo, useCallback } from "react";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import DeletionDialog from "components/feedback/DeletionDialog";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RABox from "components/layout/RABox";
import { fetchDatasetDeletionImpactApi } from "api/datasets";
import getDatasetsTableData from "./getDatasetsTableData";

import {
  deleteDataset,
  fetchDatasets,
} from "../../store/datasets/datasetsThunks";
import { useRecordDeletion } from "hooks/editing/useRecordDeletion";
import { useSessionExpired } from "hooks/session/useSessionExpired";

export default function Datasets() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const sessionExpired = useSessionExpired();
  const { user } = useAuth();
  const token = user?.access_token;

  const status = useSelector((state) => state.datasets.status);
  const rawItems = useSelector((state) => state.datasets.items);
  const errorMsg = useSelector((state) => state.datasets.error);

  const datasets = useMemo(() => {
    if (!Array.isArray(rawItems)) return [];
    return [...rawItems].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA;
    });
  }, [rawItems]);

  useEffect(() => {
    if (!token) return;
    dispatch(fetchDatasets(token));
  }, [dispatch, token]);

  const { requestDeletion, deletionDialog, deletionAlert } = useRecordDeletion({
    loadImpact: ({ id }) => fetchDatasetDeletionImpactApi(id, token),
    deleteRecord: ({ id, version }) =>
      dispatch(deleteDataset({ datasetId: id, version, token })).unwrap(),
    reload: () => dispatch(fetchDatasets(token)),
  });

  const handleAdd = useCallback(() => navigate("/datasets/new"), [navigate]);

  const handleEdit = useCallback(
    (id) => navigate(`/datasets/${id}/edit`),
    [navigate]
  );

  const handleViewAssessments = useCallback(
    (datasetId) => {
      navigate(`/datasets/${datasetId}/assessments`);
    },
    [navigate]
  );

  const handleAddAssessment = useCallback(
    (datasetId) => {
      navigate(`/datasets/${datasetId}/assessments/new`);
    },
    [navigate]
  );

  const { columns, rows } = useMemo(
    () =>
      getDatasetsTableData(
        datasets,
        handleEdit,
        requestDeletion,
        handleViewAssessments,
        handleAddAssessment,
        t
      ),
    [
      datasets,
      handleEdit,
      requestDeletion,
      handleViewAssessments,
      handleAddAssessment,
      t,
    ]
  );

  return (
    <RABox>
      <RABox py={3} sx={{ "& .MuiTableRow-root": { height: 56 } }}>
        <DataTable
          table={{ columns, rows }}
          canSearch
          canAdd
          showTotalEntries
          isSorted
          searchColumnKey="name"
          searchPlaceholder={t("datasets.searchPlaceholder")}
          onAddClick={handleAdd}
        />
      </RABox>

      <DeletionDialog
        {...deletionDialog}
        title={t("datasets.dialog.confirmDeletionTitle")}
        warning={t("datasets.dialog.deleteWarning")}
        cancelText={t("datasets.dialog.keepIt")}
        confirmText={t("datasets.dialog.delete")}
      />

      <RAFloatingAlertStack
        alerts={[
          deletionAlert,
          {
            id: "loading",
            color: "info",
            dismissible: false,
            message: status === "loading" ? t("datasets.alerts.loading") : "",
          },
          {
            id: "failed",
            color: "error",
            message:
              status === "failed" && !sessionExpired
                ? errorMsg || t("datasets.alerts.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
