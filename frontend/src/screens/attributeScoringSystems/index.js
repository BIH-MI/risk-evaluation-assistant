import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RADialog from "components/feedback/RADialog";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { isAdminUser } from "utils/auth";
import { getErrorMessage } from "utils/errors";
import {
  archiveAttributeScoringSystemApi,
  duplicateAttributeScoringSystemApi,
  fetchAttributeScoringSystemsApi,
  setDefaultAttributeScoringSystemApi,
} from "api/attributeScoringSystems";

import getScoringSystemTableData from "./getScoringSystemTableData";

export default function AttributeScoringSystems() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const token = user?.access_token;
  const isAdmin = isAdminUser(user);

  const [systems, setSystems] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [archiveTarget, setArchiveTarget] = useState(null);
  // Systems that are being copied. The user can copy several at the same time.
  const [copyingIds, setCopyingIds] = useState([]);

  const loadSystems = useCallback(async () => {
    if (!token) return;
    setErrorMsg("");
    try {
      const data = await fetchAttributeScoringSystemsApi(token);
      setSystems(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setIsLoaded(true);
    }
  }, [token]);

  useEffect(() => {
    loadSystems();
  }, [loadSystems]);

  const sortedSystems = useMemo(() => {
    return [...systems].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate || 0);
      const dateB = new Date(b.lastModifiedDate || b.creationDate || 0);
      return dateB - dateA;
    });
  }, [systems]);

  const openCreateDialog = useCallback(() => {
    navigate("/configuration/attribute-scoring-systems/new");
  }, [navigate]);

  const openEditDialog = useCallback((system) => {
    navigate(`/configuration/attribute-scoring-systems/${system.id}/edit`);
  }, [navigate]);

  const handleDuplicate = useCallback(
    async (system) => {
      // Every request creates a copy. The disabled button would still react to the space key.
      if (!token || copyingIds.includes(system.id)) return;

      setCopyingIds((ids) => [...ids, system.id]);
      try {
        await duplicateAttributeScoringSystemApi(system.id, token);
        // The action stays disabled until the list shows the copy.
        await loadSystems();
      } catch (err) {
        setErrorMsg(
          getErrorMessage(
            err,
            t("attributeScoringSystems.alerts.duplicateError")
          )
        );
      } finally {
        setCopyingIds((ids) => ids.filter((id) => id !== system.id));
      }
    },
    [copyingIds, loadSystems, t, token]
  );

  const handleSetDefault = useCallback(
    async (system) => {
      if (!token) return;
      try {
        await setDefaultAttributeScoringSystemApi(system.id, token);
        await loadSystems();
      } catch (err) {
        setErrorMsg(
          getErrorMessage(
            err,
            t("attributeScoringSystems.alerts.setDefaultError")
          )
        );
      }
    },
    [loadSystems, t, token]
  );

  const handleArchiveConfirm = useCallback(async () => {
    if (!archiveTarget || !token) return;
    try {
      await archiveAttributeScoringSystemApi(archiveTarget.id, token);
      setArchiveTarget(null);
      await loadSystems();
    } catch (err) {
      setErrorMsg(
        getErrorMessage(err, t("attributeScoringSystems.alerts.archiveError"))
      );
      setArchiveTarget(null);
    }
  }, [archiveTarget, loadSystems, t, token]);

  const { columns, rows } = useMemo(
    () =>
      getScoringSystemTableData(
        sortedSystems,
        copyingIds,
        openEditDialog,
        handleDuplicate,
        handleSetDefault,
        setArchiveTarget,
        isAdmin,
        t
      ),
    [
      copyingIds,
      handleDuplicate,
      handleSetDefault,
      isAdmin,
      openEditDialog,
      sortedSystems,
      t,
    ]
  );

  if (!isLoaded) return <FormLoading />;

  return (
    <RABox>
      <RABox py={3} sx={{ "& .MuiTableRow-root": { height: 56 } }}>
        <DataTable
          table={{ columns, rows }}
          canSearch
          canAdd={isAdmin}
          searchColumnKey="displayName"
          searchPlaceholder={t("attributeScoringSystems.searchPlaceholder")}
          onAddClick={isAdmin ? openCreateDialog : undefined}
        />
      </RABox>

      <RADialog
        open={Boolean(archiveTarget)}
        title={t("attributeScoringSystems.dialogs.archiveTitle")}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
        cancelText={t("common.cancel")}
        confirmText={t("attributeScoringSystems.dialogs.archive")}
      >
        <RATypography variant="body2">
          {t("attributeScoringSystems.dialogs.archiveDesc", {
            name: archiveTarget?.name,
          })}
        </RATypography>
      </RADialog>

      <RAFloatingAlertStack
        alerts={[
          {
            id: "errorMsg",
            color: "error",
            message: errorMsg,
            onClose: () => setErrorMsg(""),
          },
        ]}
      />
    </RABox>
  );
}
