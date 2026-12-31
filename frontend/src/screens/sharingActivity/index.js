import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import CopyDialog from "components/feedback/CopyDialog";
import DeletionDialog from "components/feedback/DeletionDialog";
import FormLoading from "components/feedback/FormLoading";
import RABox from "components/layout/RABox";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import { copyDataSharingActivityApi } from "api/dataSharingActivities";

import getDataSharingActivitiesTableData from "./getDataSharingActivitiesTableData";
import {
  fetchDataSharingActivities,
  deleteDataSharingActivity,
} from "store/dataSharingActivities/dataSharingActivitiesThunks";
import { useRecordCopy } from "hooks/editing/useRecordCopy";
import { useRecordDeletion } from "hooks/editing/useRecordDeletion";
import { useSessionExpired } from "hooks/session/useSessionExpired";

export default function DataSharingActivities() {
  const { user } = useAuth();
  const token = user?.access_token;

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const sessionExpired = useSessionExpired();

  const {
    items: rawActivities,
    status,
    error,
  } = useSelector((state) => state.dataSharingActivities);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!token) return;
    dispatch(fetchDataSharingActivities(token)).then(() => setIsLoaded(true));
  }, [dispatch, token]);

  const activities = useMemo(() => {
    if (!Array.isArray(rawActivities)) return [];
    return [...rawActivities].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate);
      const dateB = new Date(b.lastModifiedDate || b.creationDate);
      return dateB - dateA;
    });
  }, [rawActivities]);

  const { requestCopy, copyDialog, copyAlert } = useRecordCopy({
    records: activities,
    copyRecord: ({ id, version }, name) =>
      copyDataSharingActivityApi(id, version, name, token),
    reload: () => dispatch(fetchDataSharingActivities(token)),
  });

  const { requestDeletion, deletionDialog, deletionAlert } = useRecordDeletion({
    deleteRecord: ({ id, version }) =>
      dispatch(deleteDataSharingActivity({ id, version, token })).unwrap(),
    reload: () => dispatch(fetchDataSharingActivities(token)),
  });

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

  const { columns, rows } = useMemo(
    () =>
      getDataSharingActivitiesTableData(
        activities,
        handleEdit,
        requestCopy,
        requestDeletion,
        handleViewReport,
        t
      ),
    [activities, handleEdit, requestCopy, requestDeletion, handleViewReport, t]
  );

  // Rows from an earlier visit are shown at once and updated in the background.
  if (!isLoaded && activities.length === 0) return <FormLoading />;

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
          searchColumnKey="name"
          searchPlaceholder={t("dataSharingActivities.list.searchPlaceholder")}
          onAddClick={handleAdd}
        />
      </RABox>

      {copyDialog && (
        <CopyDialog
          {...copyDialog}
          note={t("dataSharingActivities.list.copyNote")}
        />
      )}

      <DeletionDialog
        {...deletionDialog}
        title={t("dataSharingActivities.list.confirmDeletionTitle")}
        warning={t("dataSharingActivities.list.deleteWarning")}
        cancelText={t("dataSharingActivities.list.keepIt")}
        confirmText={t("dataSharingActivities.list.delete")}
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
                ? error || t("dataSharingActivities.list.error")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
