import React, { useCallback, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import { useDispatch } from "react-redux";
import { IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslation } from "react-i18next";

import RABox from "../../../components/layout/RABox";
import RAButton from "../../../components/input/RAButton";
import OnBlurRAInput from "../../../components/input/RAInput/OnBlurRAInput";
import RATypography from "../../../components/display/RATypography";
import DataTable from "../../../components/display/Tables/DataTable";
import RAUserAutocomplete from "../../../components/input/RAUserAutocomplete";
import {
  FieldSourcesProvider,
  HighlightedField,
} from "../../../components/feedback/FieldHighlight";
import FormLoading from "../../../components/feedback/FormLoading";
import RAFloatingAlertStack from "../../../components/feedback/RAFloatingAlertStack";
import UnsavedChangesGuard from "../../../components/feedback/UnsavedChangesGuard";
import VersionConflictDialog from "../../../components/feedback/VersionConflictDialog";

import { fetchDatasetApi } from "../../../api/datasets";
import { useDatasetFormTableConfig } from "./useDatasetFormTableConfig";
import { buildEditDatasetPayload } from "./buildEditDatasetPayload";
import {
  describeDataset,
  findIncompatibleAttributes,
  mergeDataset,
  tableNameKey,
  toDatasetFormValues,
} from "./datasetFormValues";
import { updateDataset } from "../../../store/datasets/datasetsThunks";
import { useUnsavedChanges } from "../../../hooks/editing/useUnsavedChanges";
import { useVersionedRecord } from "../../../hooks/editing/useVersionedRecord";
import { useSharedUsers } from "../../../hooks/users/useSharedUsers";
import { describeAttributeNameProblem } from "../../../utils/attributeNames";
import { getErrorMessage } from "../../../utils/errors";

// The columns fit without horizontal scrolling on desktop.
const attributeTableContainerSx = {
  "& table": { tableLayout: "fixed", minWidth: 840 },
  "& thead th, & tbody td": { px: 1 },
};

/** Edit form and read-only view of a dataset and its tables. */
export default function EditDatasetForm({ isViewMode = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { datasetId: datasetIdParam } = useParams();
  const datasetId = Number(datasetIdParam);
  const { user } = useAuth();
  const { t } = useTranslation();
  const token = user?.access_token;

  // --- Form State ---
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tables, setTables] = useState([]);
  const [tableNameError, setTableNameError] = useState("");
  const { sharedUsers, setSharedUsers, setSharedUsernames } = useSharedUsers();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { markChanged, markSaved, hasUnsavedChanges } = useUnsavedChanges();

  // --- Loading and Saving ---
  const { record, loadError, save, fieldSources, conflictDialog } =
    useVersionedRecord({
      recordId: datasetId,
      token,
      viewPath: isViewMode ? null : `/datasets/${datasetId}/view`,
      load: () => fetchDatasetApi(datasetId, token),
      toValues: toDatasetFormValues,
      setValues: (values) => {
        setName(values.name);
        setDescription(values.description);
        setSharedUsernames(values.sharedUsernames);
        setTables(values.tables);
      },
      describe: (values) => describeDataset(values, t),
      merge: mergeDataset,
    });

  const isReadOnly = isViewMode || isSubmitting;
  const incompatibleAttributes = useMemo(
    () => findIncompatibleAttributes(tables, record?.tables || []),
    [record, tables]
  );

  // --- Handlers ---
  const changeTables = useCallback(
    (getTables) => {
      markChanged();
      setTables(getTables);
    },
    [markChanged]
  );

  // Returns false if the name is rejected, see OnBlurRAInput.
  const handleTableNameChange = (tableId, newName) => {
    const isDuplicate = tables.some(
      (table) => table.id !== tableId && table.name === newName
    );
    if (isDuplicate) {
      setTableNameError(t("datasets.alerts.duplicateTable", { name: newName }));
      return false;
    }
    setTableNameError("");
    changeTables((prev) =>
      prev.map((table) =>
        table.id === tableId ? { ...table, name: newName } : table
      )
    );
    return true;
  };

  const handleRemoveTable = (tableId) =>
    changeTables((prev) => prev.filter((table) => table.id !== tableId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isReadOnly) return;

    const nameProblem = describeAttributeNameProblem(
      tables.map((table) => ({
        name: table.name,
        attributeNames: table.attributes.map((attribute) => attribute.name),
      })),
      t
    );
    if (nameProblem) {
      setSubmitError(nameProblem);
      return;
    }
    if (incompatibleAttributes.length > 0) {
      setSubmitError(
        t("datasets.alerts.incompatibleScale", {
          name: incompatibleAttributes[0].name,
        })
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    const values = {
      name,
      description,
      sharedUsernames: sharedUsers.map(({ username }) => username),
      tables,
    };

    try {
      const isSaved = await save(values, (version) =>
        dispatch(
          updateDataset({
            datasetId,
            updatedDataset: buildEditDatasetPayload(values, version),
            token,
          })
        ).unwrap()
      );
      if (!isSaved) return;

      markSaved();
      navigate("/datasets");
    } catch (err) {
      setSubmitError(getErrorMessage(err, t("datasets.alerts.saveFailed")));
    } finally {
      setIsSubmitting(false);
    }
  };

  const { columns, rowsByTable } = useDatasetFormTableConfig({
    tables,
    setTables: changeTables,
    incompatibleAttributes,
    disabled: isReadOnly,
    t,
  });

  if (!record) return <FormLoading error={loadError} />;

  return (
    <FieldSourcesProvider value={fieldSources}>
      <RABox px={4} py={8}>
        <RABox
          component="form"
          onSubmit={handleSubmit}
          sx={{
            maxWidth: 1100,
            mx: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <RATypography variant="h5" textAlign="center">
            {isViewMode
              ? t("datasets.form.viewDataset")
              : t("datasets.form.editDataset")}
          </RATypography>

          <HighlightedField fieldKey="name">
            <OnBlurRAInput
              label={t("datasets.form.datasetNameLabel")}
              value={name}
              onCommit={(newName) => {
                markChanged();
                setName(newName);
              }}
              fullWidth
              disabled={isReadOnly}
            />
          </HighlightedField>
          <HighlightedField fieldKey="description">
            <OnBlurRAInput
              label={t("datasets.form.datasetDescriptionLabel")}
              value={description}
              onCommit={(newDescription) => {
                markChanged();
                setDescription(newDescription);
              }}
              multiline
              rows={3}
              fullWidth
              disabled={isReadOnly}
            />
          </HighlightedField>

          <RAUserAutocomplete
            label={t("datasets.form.sharedUsers")}
            value={sharedUsers}
            onChange={(_e, newUsers) => {
              markChanged();
              setSharedUsers(newUsers);
            }}
            placeholder={t("datasets.form.searchUsersPlaceholder")}
            readOnly={isReadOnly}
          />

          <RABox mt={6}>
            {tables.length > 0 && (
              <RATypography variant="h6" mb={2} textAlign="center">
                {t("datasets.form.datasetTables")}
              </RATypography>
            )}
            {tables.map((table) => (
              <RABox key={table.id} mb={4}>
                <RABox
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={1}
                >
                  <HighlightedField fieldKey={tableNameKey(table.id)}>
                    <OnBlurRAInput
                      label={t("datasets.form.tableName")}
                      value={table.name}
                      onCommit={(newName) =>
                        handleTableNameChange(table.id, newName)
                      }
                      variant="standard"
                      sx={{ maxWidth: 300 }}
                      disabled={isReadOnly}
                    />
                  </HighlightedField>

                  <IconButton
                    size="small"
                    onClick={() => handleRemoveTable(table.id)}
                    disabled={isReadOnly}
                    sx={{
                      bgcolor: "error.main",
                      color: "#fff",
                      "&:hover": { bgcolor: "error.dark" },
                      width: 28,
                      height: 28,
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </RABox>

                <DataTable
                  table={{ columns, rows: rowsByTable[table.id] }}
                  canSearch
                  searchColumnKey="name"
                  searchPlaceholder={t("datasets.form.searchAttributes")}
                  pagination={{ enabled: true }}
                  tableContainerSx={attributeTableContainerSx}
                />
              </RABox>
            ))}
          </RABox>

          {!isViewMode && (
            <RAButton
              type="submit"
              sx={{ alignSelf: "center", mt: 2 }}
              disabled={isReadOnly}
            >
              {isSubmitting
                ? t("common.saving")
                : t("datasets.form.saveChanges")}{" "}
            </RAButton>
          )}
        </RABox>
      </RABox>

      <VersionConflictDialog recordType="dataset" {...conflictDialog} />
      <UnsavedChangesGuard hasUnsavedChanges={hasUnsavedChanges} />

      <RAFloatingAlertStack
        alerts={[
          {
            id: "submitError",
            color: "error",
            message: submitError,
            onClose: () => setSubmitError(""),
          },
          {
            id: "tableName",
            color: "error",
            message: tableNameError,
            onClose: () => setTableNameError(""),
          },
        ]}
      />
    </FieldSourcesProvider>
  );
}
