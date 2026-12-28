// src/utils/CSVDropzone.js
import React, { useCallback } from "react";
import { Box, Typography } from "@mui/material";
import { useDropzone } from "react-dropzone";
import { useTranslation } from "react-i18next";
import RATypography from "components/display/RATypography";
import RAButton from "components/input/RAButton";

/**
 * Drop area for CSV files. It only checks the file extension; useDatasetSchemaEditor reads
 * the files, and AddDatasetForm shows all errors.
 */
export function CSVDropzone({ onFilesAdded, onManualAdd, setError }) {
  const { t } = useTranslation();

  const onDrop = useCallback(
    (acceptedFiles) => {
      setError("");
      const invalid = acceptedFiles.some(
        (f) => !f.name.toLowerCase().endsWith(".csv")
      );
      if (invalid) {
        setError(t("datasets.alerts.onlyCsv"));
        return;
      }
      onFilesAdded(acceptedFiles);
    },
    [onFilesAdded, setError, t]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    multiple: true,
  });

  return (
    <Box
      {...getRootProps()}
      sx={{
        border: "2px dashed",
        borderColor: isDragActive ? "primary.main" : "grey.400",
        p: 4,
        textAlign: "center",
        bgcolor: isDragActive ? "action.hover" : "inherit",
        minHeight: 200,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        cursor: "pointer",
      }}
    >
      <input {...getInputProps()} />

      <RATypography variant="subtitle2">
        {isDragActive
          ? t("datasets.add.dropzoneRelease")
          : t("datasets.add.dropzoneDrag")}
      </RATypography>

      <Typography variant="caption" color="textSecondary">
        {t("datasets.add.dropzoneOr")}
      </Typography>

      <RAButton
        size="small"
        variant="gradient"
        onClick={(e) => {
          e.stopPropagation(); // Prevent dropzone click (file dialog)
          if (onManualAdd) onManualAdd();
        }}
      >
        {t("datasets.add.addManualTable")}
      </RAButton>
    </Box>
  );
}
