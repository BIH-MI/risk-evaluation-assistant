import React, { useEffect, useMemo, useCallback, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import CopyDialog from "components/feedback/CopyDialog";
import DeletionDialog from "components/feedback/DeletionDialog";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RABox from "components/layout/RABox";
import { copyDatasetApi, fetchDatasetDeletionImpactApi } from "api/datasets";
import getDatasetsTableData from "./getDatasetsTableData";

import {
  deleteDataset,
  fetchDatasets,
} from "../../store/datasets/datasetsThunks";
import { useRecordCopy } from "hooks/editing/useRecordCopy";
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
  const [isLoaded, setIsLoaded] = useState(false);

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
    dispatch(fetchDatasets(token)).then(() => setIsLoaded(true));
  }, [dispatch, token]);

  const { requestCopy, copyDialog, copyAlert } = useRecordCopy({
    records: datasets,
    copyRecord: ({ id, version }, name) =>
      copyDatasetApi(id, version, name, token),
    reload: () => dispatch(fetchDatasets(token)),
  });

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
        requestCopy,
        requestDeletion,
        handleViewAssessments,
        handleAddAssessment,
        t
      ),
    [
      datasets,
      handleEdit,
      requestCopy,
      requestDeletion,
      handleViewAssessments,
      handleAddAssessment,
      t,
    ]
  );

  // Rows from an earlier visit are shown at once and updated in the background.
  if (!isLoaded && datasets.length === 0) return <FormLoading />;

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

      {copyDialog && <CopyDialog {...copyDialog} />}

      <DeletionDialog
        {...deletionDialog}
        title={t("datasets.dialog.confirmDeletionTitle")}
        warning={t("datasets.dialog.deleteWarning")}
        cancelText={t("datasets.dialog.keepIt")}
        confirmText={t("datasets.dialog.delete")}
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
                ? errorMsg || t("datasets.alerts.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
