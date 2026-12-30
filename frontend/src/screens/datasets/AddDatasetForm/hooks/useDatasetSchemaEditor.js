import { useCallback, useRef } from "react";
import { CSV_ERROR } from "features/attributeProfiling/csvProfiling";
import { profileCsvInBackground } from "features/attributeProfiling/profileCsvInBackground";
import { DataType } from "utils/DataType";
import {
  MeasurementScale,
  suggestMeasurementScale,
} from "utils/MeasurementScale";
import { getScaleAfterTypeChange } from "../utils/columnMeasurementScale";

const getUniqueName = (existingNames, baseName, getFallbackName) => {
  const usedNames = new Set(existingNames);
  let candidate = baseName;
  let counter = 0;

  while (usedNames.has(candidate)) {
    counter += 1;
    candidate = getFallbackName(counter);
  }

  return candidate;
};

/** Converts a profiled CSV column into an editable attribute. */
const toEditableColumn = ({
  name,
  dataType,
  typeNote,
  categoryKind,
  examples,
  countsByMarkerRule,
}) => ({
  // The original header keeps identifying the column after a rename.
  columnKey: name,
  originalColumnName: name,
  field: name,
  level: dataType,
  measurementScale: suggestMeasurementScale({ dataType, name, categoryKind }),
  // Until the user selects a scale.
  isScaleSuggested: true,
  excluded: false,
  typeNote,
  categoryKind,
  examples,
  countsByMarkerRule,
});

/**
 * Manages the tables of a new dataset: uploaded CSV files with their profiles,
 * manually added tables, and all edits of their schema.
 */
export function useDatasetSchemaEditor({ tables, setTables, setErrors, t }) {
  // Numbers never collide with the text keys of uploaded columns.
  const nextIdRef = useRef(0);
  const createId = useCallback(() => {
    nextIdRef.current += 1;
    return nextIdRef.current;
  }, []);

  const updateTable = useCallback(
    (tableId, getChanges) =>
      setTables((currentTables) =>
        currentTables.map((table) =>
          table._localTableId === tableId
            ? { ...table, ...getChanges(table) }
            : table
        )
      ),
    [setTables]
  );

  const updateAttribute = useCallback(
    (tableId, columnKey, getChanges) =>
      updateTable(tableId, ({ columnMeta }) => ({
        columnMeta: columnMeta.map((column) =>
          column.columnKey === columnKey
            ? { ...column, ...getChanges(column) }
            : column
        ),
      })),
    [updateTable]
  );

  const profileUploadedFile = useCallback(
    async (file, tableId) => {
      try {
        const { columns, warnings } = await profileCsvInBackground(file);
        // No effect if the table was removed in the meantime.
        updateTable(tableId, () => ({
          isParsing: false,
          columnMeta: columns.map(toEditableColumn),
          warnings,
        }));
      } catch (error) {
        setErrors((current) => ({
          ...current,
          tables: t(
            `attributeProfiling.errors.${error.code || CSV_ERROR.UNREADABLE}`,
            {
              name: file.name,
              columns: error.columnNames
                ?.map((name) => name || t("attributeProfiling.unnamedColumn"))
                .join(", "),
            }
          ),
        }));
        setTables((currentTables) =>
          currentTables.filter((table) => table._localTableId !== tableId)
        );
      }
    },
    [setErrors, setTables, t, updateTable]
  );

  /** Adds a table for every file. A file whose name is already used is not added. */
  const addUploadedFiles = useCallback(
    (files) => {
      // The state does not contain the other files of the same drop yet.
      const usedNames = new Set(tables.map(({ name }) => name));

      files.forEach((file) => {
        if (usedNames.has(file.name)) {
          setErrors((current) => ({
            ...current,
            tables: t("datasets.alerts.duplicateCsv", { name: file.name }),
          }));
          return;
        }

        usedNames.add(file.name);
        const tableId = createId();
        setTables((currentTables) => [
          ...currentTables,
          {
            _localTableId: tableId,
            name: file.name,
            originalFileName: file.name,
            isParsing: true,
          },
        ]);
        profileUploadedFile(file, tableId);
      });
    },
    [createId, profileUploadedFile, setErrors, setTables, t, tables]
  );

  const addManualTable = useCallback(() => {
    const localTableId = createId();
    setTables((currentTables) => [
      ...currentTables,
      {
        _localTableId: localTableId,
        name: getUniqueName(
          currentTables.map((table) => table.name),
          t("datasets.add.newTable"),
          (counter) => t("datasets.add.newTableCounter", { counter })
        ),
        columnMeta: [],
        isParsing: false,
      },
    ]);
  }, [createId, setTables, t]);

  const removeTable = useCallback(
    (tableId) => {
      setTables((currentTables) =>
        currentTables.filter((table) => table._localTableId !== tableId)
      );
      setErrors((current) => ({ ...current, tableName: "" }));
    },
    [setErrors, setTables]
  );

  /** Returns false if another table already has the name, see OnBlurRAInput. */
  const renameTable = useCallback(
    (tableId, newName) => {
      const isDuplicate = tables.some(
        (table) => table._localTableId !== tableId && table.name === newName
      );
      setErrors((current) => ({
        ...current,
        tableName: isDuplicate
          ? t("datasets.alerts.duplicateTableName", { name: newName })
          : "",
      }));
      if (isDuplicate) return false;

      updateTable(tableId, () => ({ name: newName }));
      return true;
    },
    [setErrors, t, tables, updateTable]
  );

  const addAttribute = useCallback(
    (tableId) => {
      const columnKey = createId();
      updateTable(tableId, ({ columnMeta }) => ({
        columnMeta: [
          ...columnMeta,
          {
            columnKey,
            field: getUniqueName(
              columnMeta.map((column) => column.field),
              t("datasets.add.newAttribute"),
              (counter) => t("datasets.add.newAttributeCounter", { counter })
            ),
            level: DataType.STRING,
            measurementScale: MeasurementScale.UNKNOWN,
            isScaleSuggested: true,
            excluded: false,
            countsByMarkerRule: null,
          },
        ],
      }));
    },
    [createId, t, updateTable]
  );

  const deleteAttribute = useCallback(
    (tableId, columnKey) =>
      updateTable(tableId, ({ columnMeta }) => ({
        columnMeta: columnMeta.filter(
          (column) => column.columnKey !== columnKey
        ),
      })),
    [updateTable]
  );

  const renameAttribute = useCallback(
    (tableId, columnKey, field) =>
      updateAttribute(tableId, columnKey, () => ({ field })),
    [updateAttribute]
  );

  const changeAttributeDataType = useCallback(
    (tableId, columnKey, level) =>
      updateAttribute(tableId, columnKey, (column) => ({
        level,
        measurementScale: getScaleAfterTypeChange(column, level),
      })),
    [updateAttribute]
  );

  const changeAttributeMeasurementScale = useCallback(
    (tableId, columnKey, measurementScale) =>
      updateAttribute(tableId, columnKey, () => ({
        measurementScale,
        isScaleSuggested: false,
      })),
    [updateAttribute]
  );

  const changeAttributeExclusion = useCallback(
    (tableId, columnKey, excluded) =>
      updateAttribute(tableId, columnKey, () => ({ excluded })),
    [updateAttribute]
  );

  return {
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
  };
}
