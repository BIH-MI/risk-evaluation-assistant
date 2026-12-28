import { isCompatibleScale } from "utils/MeasurementScale";

/** Returns the first problem that prevents saving the tables, or "". */
export function validateDatasetSubmission({ tables, t }) {
  if (!tables.length) {
    return t("datasets.alerts.noTables");
  }
  if (tables.some((table) => table.isParsing)) {
    return t("datasets.alerts.parsingInProgress");
  }

  const columns = tables.flatMap((table) => table.columnMeta || []);
  if (columns.some((column) => !column.field.trim())) {
    return t("datasets.alerts.attributeNameRequired");
  }
  const incompatibleColumn = columns.find(
    (column) => !isCompatibleScale(column.level, column.measurementScale)
  );
  if (incompatibleColumn) {
    return t("datasets.alerts.incompatibleScale", {
      name: incompatibleColumn.field,
    });
  }

  return "";
}
