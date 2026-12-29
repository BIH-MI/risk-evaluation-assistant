import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useNavigate } from "react-router-dom";

import DataTable from "components/display/Tables/DataTable";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RADialog from "components/feedback/RADialog";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { isAdminUser } from "utils/auth";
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
      setErrorMsg(err.message || "Failed to load scoring systems.");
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
        setErrorMsg(err.message || "Failed to duplicate scoring system.");
      } finally {
        setCopyingIds((ids) => ids.filter((id) => id !== system.id));
      }
    },
    [copyingIds, loadSystems, token]
  );

  const handleSetDefault = useCallback(
    async (system) => {
      if (!token) return;
      try {
        await setDefaultAttributeScoringSystemApi(system.id, token);
        await loadSystems();
      } catch (err) {
        setErrorMsg(err.message || "Failed to set default scoring system.");
      }
    },
    [loadSystems, token]
  );

  const handleArchiveConfirm = useCallback(async () => {
    if (!archiveTarget || !token) return;
    try {
      await archiveAttributeScoringSystemApi(archiveTarget.id, token);
      setArchiveTarget(null);
      await loadSystems();
    } catch (err) {
      setErrorMsg(err.message || "Failed to archive scoring system.");
      setArchiveTarget(null);
    }
  }, [archiveTarget, loadSystems, token]);

  const { columns, rows } = useMemo(
    () =>
      getScoringSystemTableData(
        sortedSystems,
        copyingIds,
        openEditDialog,
        handleDuplicate,
        handleSetDefault,
        setArchiveTarget,
        isAdmin
      ),
    [
      copyingIds,
      handleDuplicate,
      handleSetDefault,
      isAdmin,
      openEditDialog,
      sortedSystems,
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
          searchPlaceholder="Search scoring systems"
          onAddClick={isAdmin ? openCreateDialog : undefined}
        />
      </RABox>

      <RADialog
        open={Boolean(archiveTarget)}
        title="Archive Scoring System"
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
        cancelText="Cancel"
        confirmText="Archive"
      >
        <RATypography variant="body2">
          Archive {archiveTarget?.name}? Existing assessments will keep using
          their saved scoring-system version, but this system will no longer be
          selectable for new assessments.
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
