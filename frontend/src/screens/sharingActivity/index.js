import React, { useCallback, useEffect, useMemo } from "react";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import DeletionDialog from "components/feedback/DeletionDialog";
import RABox from "components/layout/RABox";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";

import getDataSharingActivitiesTableData from "./getDataSharingActivitiesTableData";
import {
  fetchDataSharingActivities,
  deleteDataSharingActivity,
} from "store/dataSharingActivities/dataSharingActivitiesThunks";
import { useRecordDeletion } from "hooks/editing/useRecordDeletion";
import { useSessionExpired } from "hooks/session/useSessionExpired";

export default function DataSharingActivities() {
  const { user } = useAuth();
  const token = user?.access_token;

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const sessionExpired = useSessionExpired();

  // Pull in the list from Redux
  const {
    items: rawActivities,
    status,
    error,
  } = useSelector((state) => state.dataSharingActivities);

  // Fetch all activities once we have a token
  useEffect(() => {
    if (!token) return;
    dispatch(fetchDataSharingActivities(token));
  }, [dispatch, token]);

  const activities = useMemo(() => {
    if (!Array.isArray(rawActivities)) return [];
    return [...rawActivities].sort((a, b) => {
      // Use lastModifiedDate if available, otherwise fallback to creationDate
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA;
    });
  }, [rawActivities]);

  const { requestDeletion, deletionDialog, deletionAlert } = useRecordDeletion({
    deleteRecord: ({ id, version }) =>
      dispatch(deleteDataSharingActivity({ id, version, token })).unwrap(),
    reload: () => dispatch(fetchDataSharingActivities(token)),
  });

  // Handlers
  const handleAdd = useCallback(
    () => navigate("/data-sharing-activities/new"),
    [navigate]
  );

  const handleEdit = useCallback(
    (id) => navigate(`/data-sharing-activities/${id}/edit`),
    [navigate]
  );

  const handleViewReport = useCallback(
    (id) => navigate(`/data-sharing-activities/${id}/report`),
    [navigate]
  );

  // Build table columns & rows
  const { columns, rows } = useMemo(
    () =>
      getDataSharingActivitiesTableData(
        activities,
        handleEdit,
        requestDeletion,
        handleViewReport,
        t
      ),
    [activities, handleEdit, requestDeletion, handleViewReport, t]
  );

  return (
    <RABox>
      <RABox
        py={3}
        sx={{
          "& .MuiTableRow-root": { height: 65 },
          // Nine columns only fit with less space between them.
          "& th, & td": { px: 1.5 },
        }}
      >
        <DataTable
          table={{ columns, rows }}
          canSearch
          canAdd
          showTotalEntries
          isSorted
          searchColumnKey="datasetAssessmentName"
          searchPlaceholder={t("dataSharingActivities.list.searchPlaceholder")}
          onAddClick={handleAdd}
        />
      </RABox>

      <DeletionDialog
        {...deletionDialog}
        title={t("dataSharingActivities.list.confirmDeletionTitle")}
        warning={t("dataSharingActivities.list.deleteWarning")}
        cancelText={t("dataSharingActivities.list.keepIt")}
        confirmText={t("dataSharingActivities.list.delete")}
      />

      <RAFloatingAlertStack
        alerts={[
          deletionAlert,
          {
            id: "loading",
            color: "info",
            dismissible: false,
            message:
              status === "loading"
                ? t("dataSharingActivities.list.loading")
                : "",
          },
          {
            id: "failed",
            color: "error",
            message:
              status === "failed" && !sessionExpired
                ? error || t("dataSharingActivities.list.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
