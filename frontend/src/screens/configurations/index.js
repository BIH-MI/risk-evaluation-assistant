import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "react-oidc-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import RADialog from "components/feedback/RADialog";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import RAInput from "components/input/RAInput";
import { isAdminUser } from "utils/auth";
import { getErrorMessage } from "utils/errors";

import getConfigurationsTableData from "./getConfigurationsTableData";

import {
  fetchConfigurations,
  forkConfiguration,
  archiveConfiguration,
  setDefaultConfiguration,
} from "../../store/configurations/configurationThunks";

export default function Configurations() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const isAdmin = isAdminUser(user);
  const token = user?.access_token;

  const status = useSelector((state) => state.configurations.status);
  const rawItems = useSelector((state) => state.configurations.items);

  const [forkDialogOpen, setForkDialogOpen] = useState(false);
  const [toForkId, setToForkId] = useState(null);
  const [toForkBaseName, setToForkBaseName] = useState("");
  const [newConfigName, setNewConfigName] = useState("");
  const [isForking, setIsForking] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);

  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (!token) return;
    dispatch(fetchConfigurations(token))
      .unwrap()
      .catch((err) => setErrorMsg(getErrorMessage(err)));
  }, [dispatch, token]);

  // Sort by newest
  const sortedConfigurations = useMemo(() => {
    if (!rawItems) return [];
    return [...rawItems].sort((a, b) => {
      const dateA = new Date(a.lastModifiedDate || a.creationDate || 0);
      const dateB = new Date(b.lastModifiedDate || b.creationDate || 0);
      return dateB - dateA;
    });
  }, [rawItems]);

  const handleAdd = () => {
    navigate("/configuration/new");
  };

  const handleEdit = (id) => {
    navigate(`/configuration/${id}/edit`);
  };

  const handleForkClick = (config) => {
    setToForkId(config.id);
    setToForkBaseName(config.name);
    setNewConfigName(`${config.name} Fork`);
    setForkDialogOpen(true);
  };

  const handleForkClose = () => {
    setForkDialogOpen(false);
    setToForkId(null);
    setToForkBaseName("");
    setNewConfigName("");
  };

  const handleForkConfirm = () => {
    if (toForkId && newConfigName.trim() && token) {
      setIsForking(true);
      dispatch(forkConfiguration({ id: toForkId, newConfigName, token }))
        .unwrap()
        .then(() => {
          handleForkClose();
          dispatch(fetchConfigurations(token));
        })
        // The dialog stays open, so that the entered name can be corrected.
        .catch((err) =>
          setErrorMsg(
            getErrorMessage(err, t("configurations.alerts.forkError"))
          )
        )
        .finally(() => setIsForking(false));
    }
  };

  const handleSetDefault = (config) => {
    if (!config?.id || !token) return;
    dispatch(setDefaultConfiguration({ id: config.id, token }))
      .unwrap()
      .then(() => dispatch(fetchConfigurations(token)))
      .catch((err) => {
        setErrorMsg(
          getErrorMessage(err, "Failed to set default configuration.")
        );
      });
  };

  const handleArchiveConfirm = () => {
    if (!archiveTarget?.id || !token) return;
    dispatch(archiveConfiguration({ id: archiveTarget.id, token }))
      .unwrap()
      .then(() => {
        setArchiveTarget(null);
        dispatch(fetchConfigurations(token));
      })
      .catch((err) => {
        setErrorMsg(
          getErrorMessage(err, "Failed to archive configuration.")
        );
        setArchiveTarget(null);
      });
  };

  const { columns, rows } = getConfigurationsTableData(
    sortedConfigurations,
    (config) => handleEdit(config.id),
    handleForkClick,
    handleSetDefault,
    setArchiveTarget,
    isAdmin,
    t
  );

  return (
    <RABox>
      <RABox py={3} sx={{ "& .MuiTableRow-root": { height: 56 } }}>
        <DataTable
          table={{ columns, rows }}
          canSearch
          canAdd={isAdmin}
          searchColumnKey="displayName"
          searchPlaceholder={t(
            "configurations.searchPlaceholder",
            "Search configurations"
          )}
          onAddClick={isAdmin ? handleAdd : undefined}
        />
      </RABox>

      <RADialog
        open={forkDialogOpen}
        title={t("configurations.dialogs.forkTitle", "Fork Configuration")}
        onClose={handleForkClose}
        onConfirm={handleForkConfirm}
        cancelText={t("common.cancel", "Cancel")}
        confirmText={
          isForking
            ? t("common.saving")
            : t("configurations.dialogs.createFork", "Create Fork")
        }
        confirmDisabled={isForking}
      >
        <RABox mt={1}>
          <RATypography variant="body2" mb={3} component="div">
            <Trans
              i18nKey="configurations.dialogs.forkDesc"
              values={{ name: toForkBaseName }}
              components={{ strong: <strong /> }}
              defaults="Create a new standalone copy of <strong>{{name}}</strong>."
            />
          </RATypography>
          <RAInput
            label={t(
              "configurations.dialogs.forkNewName",
              "New Configuration Name"
            )}
            fullWidth
            value={newConfigName}
            onChange={(e) => setNewConfigName(e.target.value)}
          />
        </RABox>
      </RADialog>

      <RADialog
        open={Boolean(archiveTarget)}
        title="Archive Configuration"
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
        cancelText={t("common.cancel", "Cancel")}
        confirmText="Archive"
      >
        <RATypography variant="body2">
          Archive {archiveTarget?.name}? Existing assessments will keep using
          their saved configuration version, but this configuration will no
          longer be selectable for new assessments.
        </RATypography>
      </RADialog>

      <RAFloatingAlertStack
        alerts={[
          {
            id: "errorMsg",
            color: "error",
            message: errorMsg,
            onClose: () => setErrorMsg(null),
          },
          {
            id: "loading",
            color: "info",
            dismissible: false,
            message:
              status === "loading"
                ? t("configurations.alerts.loading", "Loading configurations...")
                : "",
          },
        ]}
      />
    </RABox>
  );
}
