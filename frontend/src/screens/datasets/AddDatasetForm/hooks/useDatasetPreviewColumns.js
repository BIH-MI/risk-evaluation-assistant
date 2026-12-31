import React, { useMemo } from "react";
import { IconButton, Tooltip } from "@mui/material";
import DeleteIcon from "@mui/icons-material/DeleteOutline";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import {
  DataTypeCell,
  MeasurementScaleCell,
  MemoCheckboxCell,
  MemoNameCell,
} from "components/display/Tables/DataTable/CustomDataTableComponents/RowComponents";
import ExampleValues from "features/attributeProfiling/ExampleValues";
import StatisticsTooltip from "features/attributeProfiling/StatisticsTooltip";
import { DataType } from "utils/DataType";
import { DataTypeNote } from "../components/DataTypeNote";

// Longer names do not fit the name input; they are shown in full on hover.
const NAME_TOOLTIP_MIN_LENGTH = 24;

/**
 * Configures the columns of the DatasetPreviewTable. Unlike in the table of a registered
 * dataset, example values from the file are shown.
 *
 * Stable column definitions keep the inputs mounted and focused after edits. Columns
 * without `align` have a centered header above left-aligned inputs.
 *
 * @param {number} tableId - Local ID of the table.
 * @param {Object} handlers - Change handlers of the schema editor; they must be stable.
 */
export function useDatasetPreviewColumns(
  tableId,
  {
    onColumnNameChange,
    onDataTypeChange,
    onMeasurementScaleChange,
    onExcludedChange,
    onDeleteColumn,
  }
) {
  const { t } = useTranslation();

  return useMemo(
    () => [
      {
        Header: t("datasets.attributesTable.index"),
        id: "rowIndex",
        width: 40,
        align: "center",
        Cell: ({ row }) => (
          <RATypography variant="caption">{row.index + 1}</RATypography>
        ),
      },
      {
        Header: t("datasets.attributesTable.name"),
        accessor: "field",
        // Takes the width the other columns leave.
        width: "auto",
        Cell: ({ row: { original } }) => (
          <MemoNameCell
            initialValue={original.field}
            tooltip={
              original.field.length >= NAME_TOOLTIP_MIN_LENGTH
                ? original.field
                : ""
            }
            onCommit={(value) =>
              onColumnNameChange(tableId, original.columnKey, value)
            }
          />
        ),
      },
      {
        Header: t("datasets.attributesTable.examples"),
        id: "examples",
        width: 190,
        Cell: ({ row: { original } }) => (
          <ExampleValues examples={original.examples} />
        ),
      },
      {
        Header: t("datasets.attributesTable.dataType"),
        accessor: "dataType",
        // Includes the space for the note beside the select.
        width: 186,
        Cell: ({ row: { original } }) => (
          <RABox display="flex" alignItems="center" gap={0.5}>
            <RABox sx={{ flex: 1, minWidth: 0 }}>
              <DataTypeCell
                value={original.dataType}
                onCommit={(value) =>
                  onDataTypeChange(tableId, original.columnKey, value)
                }
              />
            </RABox>
            {/* The fixed width keeps the selects aligned. The note explains why STRING
                was detected, so it is not needed for any other type. */}
            <RABox sx={{ width: 20, flexShrink: 0, display: "flex" }}>
              {original.typeNote && original.dataType === DataType.STRING && (
                <DataTypeNote
                  typeNote={original.typeNote}
                  attributeName={original.field}
                />
              )}
            </RABox>
          </RABox>
        ),
      },
      {
        Header: (
          <Tooltip title={t("attributeProfiling.definitions.scale")} arrow>
            <span tabIndex={0}>
              {t("attributeProfiling.statistics.measurementScale")}
            </span>
          </Tooltip>
        ),
        id: "measurementScale",
        width: 160,
        Cell: ({ row: { original } }) => (
          <MeasurementScaleCell
            value={original.measurementScale}
            dataType={original.dataType}
            isSuggested={original.isScaleSuggested}
            error={
              original.isScaleCompatible
                ? ""
                : t("datasets.attributesTable.incompatibleScale")
            }
            onCommit={(value) =>
              onMeasurementScaleChange(tableId, original.columnKey, value)
            }
          />
        ),
      },
      {
        Header: t("datasets.attributesTable.statistics"),
        id: "statistics",
        width: 90,
        align: "center",
        Cell: ({ row: { original } }) => (
          <StatisticsTooltip
            statistics={original.statistics}
            attributeName={original.field}
          />
        ),
      },
      {
        Header: t("datasets.attributesTable.excluded"),
        accessor: "excluded",
        width: 90,
        align: "center",
        Cell: ({ row: { original } }) => (
          <MemoCheckboxCell
            initialValue={original.excluded}
            onCommit={(checked) =>
              onExcludedChange(tableId, original.columnKey, checked)
            }
          />
        ),
      },
      {
        Header: t("datasets.attributesTable.delete"),
        id: "delete",
        width: 64,
        align: "center",
        Cell: ({ row: { original } }) => (
          <IconButton
            size="small"
            color="error"
            aria-label={t("datasets.attributesTable.delete")}
            onClick={() => onDeleteColumn(tableId, original.columnKey)}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        ),
      },
    ],
    [
      onColumnNameChange,
      onDataTypeChange,
      onDeleteColumn,
      onExcludedChange,
      onMeasurementScaleChange,
      t,
      tableId,
    ]
  );
}
