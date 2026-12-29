import React, { useCallback, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";
import RAUserAutocomplete from "components/input/RAUserAutocomplete";
import RAButton from "components/input/RAButton";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import UnsavedChangesGuard from "components/feedback/UnsavedChangesGuard";
import { useUnsavedChanges } from "hooks/editing/useUnsavedChanges";
import { CSVDropzone } from "utils/CSVDropzone";
import { DatasetPreviewTable } from "./components/DatasetPreviewTable";
import { useDatasetSchemaEditor } from "./hooks/useDatasetSchemaEditor";
import { useDatasetSubmission } from "./hooks/useDatasetSubmission";

/**
 * Registers a dataset from local CSV files or manually entered tables. The
 * files are read in the browser; only the schema and aggregate statistics are
 * saved.
 */
export default function AddDatasetForm() {
  const { user } = useAuth();
  const { t } = useTranslation();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sharedUsers, setSharedUsers] = useState([]);
  const [tables, setTables] = useState([]);
  const [errors, setErrors] = useState({ tables: "", tableName: "" });
  const { markChanged, markSaved, hasUnsavedChanges } = useUnsavedChanges();

  const changeTables = useCallback(
    (getTables) => {
      markChanged();
      setTables(getTables);
    },
    [markChanged]
  );

  const {
    addUploadedFiles,
    addManualTable,
    removeTable,
    renameTable,
    addAttribute,
    deleteAttribute,
    renameAttribute,
    changeAttributeDataType,
    changeAttributeMeasurementScale,
    changeAttributeExclusion,
  } = useDatasetSchemaEditor({
    tables,
    setTables: changeTables,
    setErrors,
    t,
  });

  const { handleSubmit, isSubmitting } = useDatasetSubmission({
    name,
    description,
    sharedUsers,
    tables,
    token: user?.access_token,
    t,
    setErrors,
    onSaved: markSaved,
  });

  const setTablesError = useCallback(
    (message) => setErrors((current) => ({ ...current, tables: message })),
    []
  );

  const isSubmitDisabled =
    isSubmitting ||
    !name.trim() ||
    !tables.length ||
    tables.some((table) => table.isParsing);

  return (
    <RABox py={8}>
      <RABox
        component="form"
        onSubmit={handleSubmit}
        // Changes during saving would be lost, because the request has already been sent.
        // Unlike disabled fields, "inert" also blocks the file upload and keeps the look of
        // the form. React 18 passes it on only as a text.
        inert={isSubmitting ? "" : undefined}
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          // Form fields and preview tables share one readable width.
          "& > :not(button)": {
            width: "100%",
            maxWidth: 1100,
            alignSelf: "center",
          },
        }}
      >
        <RATypography variant="h5" textAlign="center">
          {t("datasets.add.title")}
        </RATypography>

        <OnBlurRAInput
          label={t("datasets.form.datasetNameLabel")}
          value={name}
          onCommit={(newName) => {
            markChanged();
            setName(newName);
          }}
          fullWidth
          required
        />

        <OnBlurRAInput
          label={t("datasets.form.datasetDescriptionLabel")}
          value={description}
          onCommit={(newDescription) => {
            markChanged();
            setDescription(newDescription);
          }}
          fullWidth
          multiline
          rows={3}
        />

        <RAUserAutocomplete
          label={t("datasets.form.sharedUsers")}
          value={sharedUsers}
          onChange={(_event, newUsers) => {
            markChanged();
            setSharedUsers(newUsers);
          }}
          placeholder={t("datasets.form.searchUsersPlaceholder")}
        />

        <CSVDropzone
          onFilesAdded={addUploadedFiles}
          onManualAdd={addManualTable}
          setError={setTablesError}
        />
        <RATypography variant="caption" color="text" textAlign="center">
          {t("attributeProfiling.localProcessing")}
        </RATypography>

        {tables.length > 0 && (
          <RATypography variant="h6" textAlign="center" mt={4}>
            {t("datasets.add.dataTablesPreview")}
          </RATypography>
        )}

        {tables.map((table) => (
          <DatasetPreviewTable
            key={table._localTableId}
            file={table}
            onRemove={removeTable}
            onTableNameChange={renameTable}
            onColumnNameChange={renameAttribute}
            onDataTypeChange={changeAttributeDataType}
            onMeasurementScaleChange={changeAttributeMeasurementScale}
            onExcludedChange={changeAttributeExclusion}
            onAddColumn={addAttribute}
            onDeleteColumn={deleteAttribute}
          />
        ))}

        <RAButton
          type="submit"
          variant="contained"
          size="small"
          disabled={isSubmitDisabled}
          sx={{ alignSelf: "center", mt: 2 }}
        >
          {isSubmitting ? t("common.saving") : t("datasets.add.createButton")}
        </RAButton>
      </RABox>

      <UnsavedChangesGuard hasUnsavedChanges={hasUnsavedChanges} />

      <RAFloatingAlertStack
        alerts={[
          {
            id: "tables",
            color: "error",
            message: errors.tables,
            onClose: () => setTablesError(""),
          },
          {
            id: "tableName",
            color: "error",
            message: errors.tableName,
            onClose: () =>
              setErrors((current) => ({ ...current, tableName: "" })),
          },
        ]}
      />
    </RABox>
  );
}
