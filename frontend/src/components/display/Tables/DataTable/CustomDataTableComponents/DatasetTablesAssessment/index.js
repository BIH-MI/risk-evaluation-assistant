import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { FormControlLabel, Checkbox } from "@mui/material";
import RABox from "components/layout/RABox";
import DataTable from "components/display/Tables/DataTable";
import RAInput from "components/input/RAInput";
import { useMaterialUIController } from "context";
import { useTranslation } from "react-i18next";
import { useDatasetAssessmentFormTableConfig } from "./useDatasetAssessmentFormTableConfig";

const lightTableContainerSx = ({ borders }) => ({
  boxShadow: "none",
  border: `${borders.borderWidth[1]} solid`,
  borderColor: "divider",
  borderRadius: borders.borderRadius.xl,
  bgcolor: "background.paper",
  overflow: "hidden",
});

const lightTableFooterSx = ({ borders }) => ({
  boxShadow: "none",
  borderTop: `${borders.borderWidth[1]} solid`,
  borderColor: "divider",
  bgcolor: "background.paper",
});

const datasetAssessmentEntriesPerPage = Object.freeze({
  defaultValue: "all",
  entries: [10, 15, 20, 25],
  allowAll: true,
});

const getRowProps = (row) => ({
  sx: row.original?.isExcluded
    ? { backgroundColor: "rgba(255, 0, 0, 0.1)" }
    : {},
});

/**
 * Attribute scores of all dataset tables. Used by dataset assessments and by data
 * sharing activities that override the scores.
 */
function DatasetTablesAssessment({
  tables,
  setTables,
  scoringSystem,
  attributeEvidenceById,
  originalAssessmentValuesByAttributeId,
  isReadOnly,
}) {
  const { t } = useTranslation();
  const [{ darkMode }] = useMaterialUIController();
  const [showExcluded, setShowExcluded] = useState(false);

  const { columnsByTable } = useDatasetAssessmentFormTableConfig(
    tables,
    setTables,
    {
      scoringSystem,
      attributeEvidenceById,
      originalAssessmentValuesByAttributeId,
      isReadOnly,
    },
    t
  );

  const visibleAttributesByTable = useMemo(
    () =>
      Object.fromEntries(
        tables.map(({ tableId, attributes }) => [
          tableId,
          showExcluded
            ? attributes
            : attributes.filter((attribute) => !attribute.isExcluded),
        ])
      ),
    [showExcluded, tables]
  );

  return (
    <>
      {tables.map((table) => (
        <RABox key={table.tableId} mb={4}>
          <RABox
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            mb={1}
          >
            <RAInput
              label={t("datasetAssessments.attributesTable.tableName")}
              value={table.tableName}
              disabled
              variant="standard"
              sx={{ maxWidth: 300 }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={showExcluded}
                  onChange={(event) => setShowExcluded(event.target.checked)}
                  color="primary"
                />
              }
              label={t("datasetAssessments.attributesTable.showExcludedFields")}
              sx={{ m: 0 }}
            />
          </RABox>

          {/* Keeps the selectors readable on small screens. */}
          <RABox sx={{ overflowX: "auto", pb: 1, mb: 2 }}>
            <RABox sx={{ minWidth: "1050px" }}>
              <DataTable
                table={{
                  columns: columnsByTable[table.tableId],
                  rows: visibleAttributesByTable[table.tableId],
                }}
                entriesPerPage={datasetAssessmentEntriesPerPage}
                searchColumnKey="name"
                searchPlaceholder={t(
                  "datasetAssessments.attributesTable.searchAttributes"
                )}
                rowProps={getRowProps}
                tableContainerSx={darkMode ? undefined : lightTableContainerSx}
                footerSx={darkMode ? undefined : lightTableFooterSx}
              />
            </RABox>
          </RABox>
        </RABox>
      ))}
    </>
  );
}

DatasetTablesAssessment.propTypes = {
  tables: PropTypes.arrayOf(PropTypes.object).isRequired,
  setTables: PropTypes.func.isRequired,
  scoringSystem: PropTypes.object,
  attributeEvidenceById: PropTypes.object,
  originalAssessmentValuesByAttributeId: PropTypes.object,
  isReadOnly: PropTypes.bool,
};

DatasetTablesAssessment.defaultProps = {
  scoringSystem: null,
  attributeEvidenceById: undefined,
  originalAssessmentValuesByAttributeId: undefined,
  isReadOnly: false,
};

export default DatasetTablesAssessment;
