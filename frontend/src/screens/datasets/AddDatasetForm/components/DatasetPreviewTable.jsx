import React, { useMemo } from "react";
import PropTypes from "prop-types";
import { IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";
import DataTable from "components/display/Tables/DataTable";
import FormLoading from "components/feedback/FormLoading";
import {
  getAttributeStatistics,
  getCountsForDataType,
} from "features/attributeProfiling/attributeStatistics";
import { isCompatibleScale } from "utils/MeasurementScale";
import { useDatasetPreviewColumns } from "../hooks/useDatasetPreviewColumns";

// Narrower cell padding than the shared table default, so the columns fit
// without horizontal scrolling on desktop. The fixed layout keeps column
// widths from following each page's content. Scoped to this table.
const previewTableContainerSx = {
  "& table": { tableLayout: "fixed", minWidth: 1000 },
  "& thead th, & tbody td": { px: 1 },
  "& tbody td": { verticalAlign: "middle" },
};

// Height of a row with inputs; also used to pad the last page, so the table
// has the same size on every page.
const PREVIEW_ROW_HEIGHT = 70;

/**
 * Editable schema of one table of a new dataset with descriptive statistics of
 * every attribute. Examples and statistics are calculated in the browser.
 */
export const DatasetPreviewTable = React.memo(function DatasetPreviewTable({
  file,
  onRemove,
  onTableNameChange,
  onColumnNameChange,
  onDataTypeChange,
  onMeasurementScaleChange,
  onExcludedChange,
  onAddColumn,
  onDeleteColumn,
}) {
  const { t } = useTranslation();
  const { _localTableId: tableId, columnMeta, warnings = [] } = file;

  const columns = useDatasetPreviewColumns(tableId, {
    onColumnNameChange,
    onDataTypeChange,
    onMeasurementScaleChange,
    onExcludedChange,
    onDeleteColumn,
  });

  const rows = useMemo(
    () =>
      (columnMeta || []).map((column) => ({
        // Tells a column with the header "1" from the first added attribute.
        id: JSON.stringify(column.columnKey),
        columnKey: column.columnKey,
        field: column.field,
        dataType: column.level,
        measurementScale: column.measurementScale,
        isScaleSuggested: column.isScaleSuggested,
        isScaleCompatible: isCompatibleScale(
          column.level,
          column.measurementScale
        ),
        typeNote: column.typeNote,
        examples: column.examples,
        excluded: column.excluded,
        statistics: getAttributeStatistics(
          getCountsForDataType(column.countsByMarkerRule, column.level)
        ),
      })),
    [columnMeta]
  );

  // Every file has its own area, because several files can be processed at the same time.
  if (file.isParsing) {
    return (
      <RABox
        mt={2}
        sx={{
          p: 2,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
          display: "flex",
          flexDirection: "column",
          minHeight: 150,
          bgcolor: "action.hover",
        }}
      >
        <FormLoading message={t("datasets.add.parsing", { name: file.name })} />
      </RABox>
    );
  }

  return (
    <RABox mt={2} p={2}>
      <RABox
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
        mb={1}
      >
        <OnBlurRAInput
          label={t("datasets.form.tableName")}
          value={file.name}
          onCommit={(newName) => onTableNameChange(tableId, newName)}
          fullWidth
          sx={{ maxWidth: 250 }}
          variant="standard"
        />

        <IconButton
          size="small"
          onClick={() => onRemove(tableId)}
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

      {warnings.map(({ code, count }) => (
        <RATypography
          key={code}
          variant="caption"
          display="block"
          color="warning"
          mb={1}
        >
          {t(`attributeProfiling.warnings.${code}`, { count })}
        </RATypography>
      ))}

      <DataTable
        table={{ columns, rows }}
        canSearch={false}
        isSorted={false}
        pagination={{ variant: "gradient", color: "info" }}
        canAdd
        onAddClick={() => onAddColumn(tableId)}
        tableContainerSx={previewTableContainerSx}
        rowHeight={PREVIEW_ROW_HEIGHT}
      />
    </RABox>
  );
});

DatasetPreviewTable.propTypes = {
  file: PropTypes.shape({
    _localTableId: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    isParsing: PropTypes.bool,
    columnMeta: PropTypes.arrayOf(PropTypes.object),
    warnings: PropTypes.arrayOf(PropTypes.object),
  }).isRequired,
  onRemove: PropTypes.func.isRequired,
  onTableNameChange: PropTypes.func.isRequired,
  onColumnNameChange: PropTypes.func.isRequired,
  onDataTypeChange: PropTypes.func.isRequired,
  onMeasurementScaleChange: PropTypes.func.isRequired,
  onExcludedChange: PropTypes.func.isRequired,
  onAddColumn: PropTypes.func.isRequired,
  onDeleteColumn: PropTypes.func.isRequired,
};
