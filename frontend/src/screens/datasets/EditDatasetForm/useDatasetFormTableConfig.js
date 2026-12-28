import React, { useCallback, useMemo } from "react";
import { IconButton } from "@mui/material";
import DeleteIcon from "@mui/icons-material/DeleteOutline";

import RATypography from "components/display/RATypography";
import {
  DataTypeCell,
  MeasurementScaleCell,
  MemoCheckboxCell,
  MemoNameCell,
} from "components/display/Tables/DataTable/CustomDataTableComponents/RowComponents";
import { HighlightedField } from "components/feedback/FieldHighlight";
import { getAttributeStatistics } from "features/attributeProfiling/attributeStatistics";
import StatisticsTooltip from "features/attributeProfiling/StatisticsTooltip";
import { attributeKey } from "utils/compareVersions";

/**
 * Configures the editable attribute tables of a dataset.
 *
 * @param {Object} options
 * @param {Object[]} options.tables - Tables with their attributes.
 * @param {Function} options.setTables - State setter of the tables.
 * @param {Object[]} options.incompatibleAttributes - Attributes whose measurement scale
 *   has to be corrected, see findIncompatibleAttributes.
 * @param {boolean} [options.disabled=false] - Read-only view or saving.
 * @param {Function} options.t - i18next translation function.
 */
export function useDatasetFormTableConfig({
  tables = [],
  setTables,
  incompatibleAttributes,
  disabled = false,
  t,
}) {
  const updateAttributes = useCallback(
    (tableId, getAttributes) => {
      setTables((prev) =>
        prev.map((table) =>
          table.id === tableId
            ? { ...table, attributes: getAttributes(table.attributes) }
            : table
        )
      );
    },
    [setTables]
  );

  // Stable column definitions keep the inputs mounted and focused after edits. Columns
  // without `align` have a centered header above left-aligned inputs.
  const columns = useMemo(() => {
    const changeAttr = ({ tableId, id }, changes) =>
      updateAttributes(tableId, (attributes) =>
        attributes.map((attribute) =>
          attribute.id === id ? { ...attribute, ...changes } : attribute
        )
      );
    const deleteAttr = ({ tableId, id }) =>
      updateAttributes(tableId, (attributes) =>
        attributes.filter((attribute) => attribute.id !== id)
      );

    return [
      {
        Header: t("datasets.attributesTable.index"),
        id: "rowIndex",
        align: "center",
        width: 40,
        Cell: ({ row }) => (
          <RATypography variant="caption">{row.index + 1}</RATypography>
        ),
      },
      {
        Header: t("datasets.attributesTable.name"),
        accessor: "name",
        width: "auto",
        Cell: ({ row: { original } }) => (
          <HighlightedField fieldKey={attributeKey(original.id, "name")}>
            <MemoNameCell
              initialValue={original.name}
              disabled={disabled}
              onCommit={(name) => changeAttr(original, { name })}
            />
          </HighlightedField>
        ),
      },
      {
        Header: t("datasets.attributesTable.dataType"),
        accessor: "dataType",
        width: 164,
        Cell: ({ row: { original } }) => (
          <HighlightedField fieldKey={attributeKey(original.id, "dataType")}>
            <DataTypeCell
              value={original.dataType}
              disabled={disabled}
              onCommit={(dataType) => changeAttr(original, { dataType })}
            />
          </HighlightedField>
        ),
      },
      {
        Header: t("attributeProfiling.statistics.measurementScale"),
        accessor: "measurementScale",
        width: 160,
        Cell: ({ row: { original } }) => (
          <HighlightedField
            fieldKey={attributeKey(original.id, "measurementScale")}
          >
            <MeasurementScaleCell
              value={original.measurementScale}
              dataType={original.dataType}
              // Without a stored scale, the cell shows "Unknown". Selecting it is a
              // change that has to be saved, too.
              isSuggested={original.measurementScale === null}
              error={
                original.isScaleCompatible
                  ? ""
                  : t("datasets.attributesTable.incompatibleScale")
              }
              disabled={disabled}
              onCommit={(measurementScale) =>
                changeAttr(original, { measurementScale })
              }
            />
          </HighlightedField>
        ),
      },
      {
        Header: t("datasets.attributesTable.statistics"),
        id: "statistics",
        align: "center",
        width: 124,
        Cell: ({ row: { original } }) => (
          <StatisticsTooltip
            statistics={original.statistics}
            attributeName={original.name}
          />
        ),
      },
      {
        Header: t("datasets.attributesTable.excluded"),
        accessor: "excluded",
        align: "center",
        width: 90,
        Cell: ({ row: { original } }) => (
          <HighlightedField fieldKey={attributeKey(original.id, "excluded")}>
            <MemoCheckboxCell
              initialValue={original.excluded}
              disabled={disabled}
              onCommit={(excluded) => changeAttr(original, { excluded })}
            />
          </HighlightedField>
        ),
      },
      {
        Header: t("datasets.attributesTable.delete"),
        id: "delete",
        align: "center",
        width: 64,
        Cell: ({ row: { original } }) => (
          <IconButton
            size="small"
            color="error"
            disabled={disabled}
            aria-label={t("datasets.attributesTable.delete")}
            onClick={() => deleteAttr(original)}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        ),
      },
    ];
  }, [disabled, t, updateAttributes]);

  const rowsByTable = useMemo(
    () =>
      Object.fromEntries(
        tables.map((table) => [
          table.id,
          table.attributes.map((attribute) => ({
            ...attribute,
            tableId: table.id,
            isScaleCompatible: !incompatibleAttributes.includes(attribute),
            // Stored at registration; edits of the attribute do not change them.
            statistics: getAttributeStatistics(attribute),
          })),
        ])
      ),
    [incompatibleAttributes, tables]
  );

  return { columns, rowsByTable };
}
