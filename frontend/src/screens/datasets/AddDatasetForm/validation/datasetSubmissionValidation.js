import { describeAttributeNameProblem } from "utils/attributeNames";
import { isCompatibleScale } from "utils/MeasurementScale";

/** Returns the first problem that prevents saving the tables, or "". */
export function validateDatasetSubmission({ tables, t }) {
  if (!tables.length) {
    return t("datasets.alerts.noTables");
  }
  if (tables.some((table) => table.isParsing)) {
    return t("datasets.alerts.parsingInProgress");
  }

  const nameProblem = describeAttributeNameProblem(
    tables.map(({ name, columnMeta = [] }) => ({
      name,
      attributeNames: columnMeta.map(({ field }) => field),
    })),
    t
  );
  if (nameProblem) return nameProblem;

  const columns = tables.flatMap((table) => table.columnMeta || []);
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
