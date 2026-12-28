import PropTypes from "prop-types";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import { changePropType } from "./FieldVersion";

/** Columns that name the changed field, with the property of the change they show. */
const NAME_COLUMNS = {
  field: { field: "label" },
  question: { question: "label" },
  attribute: { attribute: "attribute", property: "label" },
};

// The table scrolls horizontally if a small screen has less space.
const MINIMUM_COLUMN_WIDTH = 120;

const cellSx = { verticalAlign: "top", overflowWrap: "anywhere" };

/**
 * Lists changes of the same type, one per row.
 *
 * @param {string} type - "field", "question" or "attribute".
 * @param {Object[]} changes - See compareVersions.
 * @param {Object} versionTitles - Column titles by version ("before", "saved", "own").
 * @param {Function} renderVersion - (change, version) => node
 */
export default function ChangeTable({
  type,
  changes,
  versionTitles,
  renderVersion,
}) {
  const { t } = useTranslation();
  const nameColumns = Object.entries(NAME_COLUMNS[type]);
  const titles = [
    ...nameColumns.map(([column]) =>
      t(`common.versionConflict.columns.${column}`)
    ),
    ...Object.values(versionTitles),
  ];

  return (
    <TableContainer sx={{ boxShadow: "none", bgcolor: "transparent" }}>
      <Table
        size="small"
        sx={{
          tableLayout: "fixed",
          minWidth: titles.length * MINIMUM_COLUMN_WIDTH,
        }}
      >
        <TableHead sx={{ display: "table-header-group" }}>
          <TableRow>
            {titles.map((title) => (
              <TableCell key={title}>
                <RATypography variant="caption" fontWeight="bold">
                  {title}
                </RATypography>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {changes.map((change) => (
            <TableRow key={change.key}>
              {nameColumns.map(([column, property]) => (
                <TableCell key={column} sx={cellSx}>
                  <RATypography variant="button" fontWeight="medium">
                    {change[property]}
                  </RATypography>
                </TableCell>
              ))}
              {Object.keys(versionTitles).map((version) => (
                <TableCell key={version} sx={cellSx}>
                  <RATypography
                    variant="button"
                    fontWeight="regular"
                    component="div"
                  >
                    {renderVersion(change, version)}
                  </RATypography>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

ChangeTable.propTypes = {
  type: PropTypes.oneOf(Object.keys(NAME_COLUMNS)).isRequired,
  changes: PropTypes.arrayOf(changePropType).isRequired,
  versionTitles: PropTypes.objectOf(PropTypes.string).isRequired,
  renderVersion: PropTypes.func.isRequired,
};
