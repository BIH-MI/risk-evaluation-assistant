import React, { useCallback, useMemo } from "react";

import { HighlightedField } from "components/feedback/FieldHighlight";
import { ATTRIBUTE_SCALE_FIELDS } from "utils/AttributeScale";
import { attributeKey } from "utils/compareVersions";
import { MemoCheckboxCell, MemoNameCell } from "../RowComponents";
import ScaleCellWithEvidence from "./cells/ScaleCellWithEvidence";
import { getTableIdsKey } from "./utils/assessmentTableUtils";

// Default options take part in the column memoization. Fresh objects would
// replace every Cell component on each value update.
const EMPTY_ATTRIBUTE_VALUES = Object.freeze({});

/**
 * Configures the columns of the attribute assessment tables.
 *
 * @param {Object[]} tables - Tables with their assessed attributes.
 * @param {Function} setTables - State setter of the tables.
 * @param {Object} options
 * @param {Object} [options.scoringSystem] - Attribute scoring system of the assessment.
 * @param {Object} [options.attributeEvidenceById] - Statistics by attribute and score field.
 * @param {Object} [options.originalAssessmentValuesByAttributeId] - Scores of the
 *   dataset assessment that a data sharing activity overrides.
 * @param {boolean} [options.isReadOnly=false]
 * @param {Function} t - i18next translation function.
 */
export function useDatasetAssessmentFormTableConfig(
  tables,
  setTables,
  {
    scoringSystem = null,
    attributeEvidenceById = EMPTY_ATTRIBUTE_VALUES,
    originalAssessmentValuesByAttributeId = EMPTY_ATTRIBUTE_VALUES,
    isReadOnly = false,
  },
  t
) {
  // The columns depend only on the IDs of the tables. With the tables as a dependency,
  // every changed score would create new Cell components and remount all inputs.
  const tableIdsKey = getTableIdsKey(tables);

  const changeAttr = useCallback(
    (tableId, attributeId, changes) => {
      setTables((prev) =>
        prev.map((table) =>
          String(table.tableId) === String(tableId)
            ? {
                ...table,
                attributes: table.attributes.map((attribute) =>
                  String(attribute.attributeId) === String(attributeId)
                    ? { ...attribute, ...changes }
                    : attribute
                ),
              }
            : table
        )
      );
    },
    [setTables]
  );

  const columnsByTable = useMemo(() => {
    const buildScoreColumn = (tableId, field) => ({
      Header: t(`datasetAssessments.attributesTable.${field}`),
      accessor: field,
      align: "center",
      width: "10%",
      Cell: ({ row }) => (
        <HighlightedField
          fieldKey={attributeKey(row.original.attributeId, field)}
        >
          <ScaleCellWithEvidence
            tableId={tableId}
            row={row}
            field={field}
            scoringSystem={scoringSystem}
            changeAttr={changeAttr}
            attributeEvidenceById={attributeEvidenceById}
            originalAssessmentValuesByAttributeId={
              originalAssessmentValuesByAttributeId
            }
            isReadOnly={isReadOnly}
            t={t}
          />
        </HighlightedField>
      ),
    });

    const buildColumns = (tableId) => [
      {
        Header: t("datasetAssessments.attributesTable.name"),
        accessor: "name",
        align: "left",
        width: "30%",
        Cell: ({ row: { original } }) => (
          <HighlightedField fieldKey={attributeKey(original.attributeId)}>
            <MemoNameCell disabled initialValue={original.name} />
          </HighlightedField>
        ),
      },
      ...ATTRIBUTE_SCALE_FIELDS.map((field) =>
        buildScoreColumn(tableId, field)
      ),
      {
        Header: t("datasetAssessments.attributesTable.directIdentifier"),
        accessor: "isDirectIdentifier",
        align: "center",
        width: "10%",
        Cell: ({ row: { original } }) => (
          <HighlightedField
            fieldKey={attributeKey(original.attributeId, "isDirectIdentifier")}
          >
            <MemoCheckboxCell
              // Excluded attributes are not classified and show a dash.
              initialValue={
                original.isExcluded
                  ? null
                  : Boolean(original.isDirectIdentifier)
              }
              disabled={isReadOnly}
              onCommit={(isDirectIdentifier) =>
                changeAttr(tableId, original.attributeId, {
                  isDirectIdentifier,
                })
              }
            />
          </HighlightedField>
        ),
      },
    ];

    const tableIds = tableIdsKey ? tableIdsKey.split("|") : [];
    return Object.fromEntries(
      tableIds.map((tableId) => [tableId, buildColumns(tableId)])
    );
  }, [
    tableIdsKey,
    changeAttr,
    scoringSystem,
    attributeEvidenceById,
    originalAssessmentValuesByAttributeId,
    isReadOnly,
    t,
  ]);

  return { columnsByTable };
}
