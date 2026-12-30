import Papa from "papaparse";
import { findDuplicateNames } from "utils/attributeNames";
import {
  detectCategoryKind,
  detectMeasurement,
  isMissingValueMarker,
} from "utils/detectMeasurement";
import { countsMarkersAsMissing } from "./attributeStatistics";
import { createCsvFileSource } from "./csvFileSource";

// The file is read in chunks, so only the distinct values are kept in memory.
const CHUNK_SIZE = 1024 * 1024;

// Upper limit for the kept values of all columns together. Beyond it, the
// schema is still detected, but no statistics are calculated.
const MAX_KEPT_VALUES = 2_000_000;

// The delimiters that Papa Parse recognizes.
const DELIMITERS = [",", ";", "\t", "|", Papa.RECORD_SEP, Papa.UNIT_SEP];

// Quotes only enclose a value if they are at the start of a field. Quotes within the value
// are doubled.
const QUOTED_VALUE = /(^|[,;\t|\r\n])("[^"]*")+/g;

const EXAMPLE_COUNT = 3;
const EXAMPLE_MAX_LENGTH = 60;

export const CSV_ERROR = Object.freeze({
  NO_COLUMNS: "noColumns",
  DUPLICATE_COLUMNS: "duplicateColumns",
  UNCLEAR_DELIMITER: "unclearDelimiter",
  UNREADABLE: "unreadable",
  UNSUPPORTED_ENCODING: "unsupportedEncoding",
});

const CSV_WARNING = Object.freeze({
  MALFORMED_RECORDS: "malformedRecords",
  TOO_MANY_VALUES: "tooManyValues",
});

export class CsvProfilingError extends Error {
  /** @param {string[]} [columnNames] - Columns that caused the error, if it concerns any. */
  constructor(code, columnNames = []) {
    super(`CSV profiling failed: ${code}`);
    this.code = code;
    this.columnNames = columnNames;
  }
}

/**
 * Finds the character that separates the columns. It has to divide the header and at least
 * half of the records into the same number of fields.
 *
 * Papa Parse only compares neighboring rows with each other. One incomplete record can
 * therefore be enough to make it prefer a character that only occurs within values, such as
 * the semicolon in "A1;B1".
 *
 * @param {string} text - Beginning of the file.
 * @returns {string|undefined} undefined if no delimiter fits, for example because the file
 *   has only one column. Papa Parse then decides as usual.
 * @throws {CsvProfilingError} if several delimiters fit. Choosing one would be a guess, and
 *   nobody would notice a wrong one.
 */
function detectDelimiter(text) {
  // Delimiters and line breaks between quotes belong to a value.
  const textWithoutQuotes = text.replace(QUOTED_VALUE, "$1x");

  const fitsFile = (delimiter) => {
    const [header = [], ...records] = Papa.parse(textWithoutQuotes, {
      delimiter,
      skipEmptyLines: true,
    }).data;
    // A space after every delimiter belongs to the delimiter, see below.
    const dividesHeader = header.slice(1).some((name) => !name.startsWith(" "));
    const matchingRecords = records.filter(
      ({ length }) => length === header.length
    );
    return dividesHeader && matchingRecords.length >= records.length / 2;
  };

  // Some files have a space after every delimiter, in the header and in the records. If only
  // the header has it, the character belongs to a name, such as the comma in "height, cm".
  // Both forms are therefore checked separately.
  const fittingDelimiters = DELIMITERS.filter(
    (delimiter) => fitsFile(delimiter) || fitsFile(`${delimiter} `)
  );

  if (fittingDelimiters.length > 1) {
    throw new CsvProfilingError(CSV_ERROR.UNCLEAR_DELIMITER);
  }
  return fittingDelimiters[0];
}

/**
 * Finds columns with the same name. Papa Parse silently renames them, for example a second
 * "age" to "age_1", and lists their original names separately.
 */
const findDuplicateColumns = ({ fields, renamedHeaders }) =>
  findDuplicateNames([...fields, ...Object.values(renamedHeaders ?? {})]);

/** Counts one column from its value frequencies, without another pass over the file. */
function countValues(
  { frequencies, emptyCount, recordCount },
  markersAreMissing
) {
  let missingCount = emptyCount;
  let distinctCount = 0;
  let singletonCount = 0;

  frequencies.forEach((count, value) => {
    if (markersAreMissing && isMissingValueMarker(value)) {
      missingCount += count;
      return;
    }
    distinctCount += 1;
    if (count === 1) singletonCount += 1;
  });

  return {
    recordCount,
    missingCount,
    distinctNonMissingValueCount: distinctCount,
    // A value that occurs once belongs to exactly one record.
    singletonNonMissingRecordCount: singletonCount,
  };
}

/** The most frequent values, for the local preview only. */
function getExamples(frequencies, markersAreMissing) {
  const examples = [];

  frequencies.forEach((count, value) => {
    if (markersAreMissing && isMissingValueMarker(value)) return;
    const position = examples.findIndex((example) => count > example.count);
    if (position === -1 && examples.length === EXAMPLE_COUNT) return;
    examples.splice(position === -1 ? examples.length : position, 0, {
      count,
      value,
    });
    examples.length = Math.min(examples.length, EXAMPLE_COUNT);
  });

  return examples.map(({ value }) =>
    value.length > EXAMPLE_MAX_LENGTH
      ? `${value.slice(0, EXAMPLE_MAX_LENGTH - 1)}…`
      : value
  );
}

function profileColumn({ name, frequencies, emptyCount }, options) {
  const { recordCount, allowDecimalComma, hasAllValues } = options;
  const values = Array.from(frequencies.keys());
  const { dataType, typeNote } = detectMeasurement(values, name, {
    allowDecimalComma,
  });
  const column = { frequencies, emptyCount, recordCount };

  return {
    name,
    dataType,
    categoryKind: detectCategoryKind(values),
    // Preview hints with raw values. They must never be stored.
    typeNote,
    examples: getExamples(frequencies, countsMarkersAsMissing(dataType)),
    // Both rules, so that the counts follow a corrected data type.
    countsByMarkerRule: hasAllValues
      ? {
          markersAsMissing: countValues(column, true),
          markersAsValues: countValues(column, false),
        }
      : null,
  };
}

/**
 * Counts records with a wrong number of fields or malformed quotes. The number is only
 * approximate, because Papa Parse numbers the records of these two errors differently. An
 * undetected delimiter concerns the whole file and is not counted.
 */
const countMalformedRecords = (errors) =>
  new Set(
    errors.filter(({ type }) => type !== "Delimiter").map(({ row }) => row)
  ).size;

/**
 * Reads a CSV file and describes every column.
 *
 * Values are compared as trimmed text: " A" and "A" are the same value, but 1
 * and 1.0 are not. Empty cells are always missing; see countsMarkersAsMissing
 * for markers such as "NA". Values that do not fit the data type, e.g. text in
 * a numeric column, are counted like all other values.
 *
 * A file with several columns of the same name is refused. Nobody could tell later which of
 * them an attribute describes.
 *
 * @param {File} file CSV file with a header row; it is only read locally.
 * @returns {Promise<{columns: Object[], warnings: Object[]}>}
 */
export async function profileCsvFile(file) {
  // Fails if the file was moved or deleted after its selection.
  const [{ source, encoding }, fileStart] = await Promise.all([
    createCsvFileSource(file, CHUNK_SIZE),
    // Decoded as UTF-8. Delimiters and quotes are the same characters in the other encoding.
    file.slice(0, CHUNK_SIZE).text(),
  ]).catch(() => {
    throw new CsvProfilingError(CSV_ERROR.UNREADABLE);
  });
  // Statistics of incorrectly decoded values would look valid, so nothing is counted.
  if (!encoding) throw new CsvProfilingError(CSV_ERROR.UNSUPPORTED_ENCODING);

  return new Promise((resolve, reject) => {
    let columns = null;
    let delimiter = null;
    let recordCount = 0;
    let malformedRecordCount = 0;
    let keptValueCount = 0;

    const countRecord = (record) => {
      columns.forEach((column) => {
        const value = record[column.name]?.trim();
        if (!value) {
          column.emptyCount += 1;
          return;
        }
        const count = column.frequencies.get(value) || 0;
        if (count === 0) keptValueCount += 1;
        column.frequencies.set(value, count + 1);
      });
    };

    const finish = () => {
      if (!columns?.length) {
        reject(new CsvProfilingError(CSV_ERROR.NO_COLUMNS));
        return;
      }

      const hasAllValues = keptValueCount <= MAX_KEPT_VALUES;
      const warnings = [];
      if (malformedRecordCount > 0) {
        warnings.push({
          code: CSV_WARNING.MALFORMED_RECORDS,
          count: malformedRecordCount,
        });
      }
      if (!hasAllValues) warnings.push({ code: CSV_WARNING.TOO_MANY_VALUES });

      resolve({
        columns: columns.map((column) =>
          profileColumn(column, {
            recordCount,
            // In a comma-separated file, a comma is no decimal separator.
            allowDecimalComma: delimiter !== ",",
            hasAllValues,
          })
        ),
        warnings,
      });
    };

    Papa.parse(source, {
      header: true,
      delimiter: detectDelimiter(fileStart),
      skipEmptyLines: true,
      chunkSize: CHUNK_SIZE,
      encoding,
      chunk: ({ data, errors, meta }, parser) => {
        if (!columns && meta.fields?.length) {
          const duplicateColumns = findDuplicateColumns(meta);
          if (duplicateColumns.length > 0) {
            reject(
              new CsvProfilingError(
                CSV_ERROR.DUPLICATE_COLUMNS,
                duplicateColumns
              )
            );
            parser.abort();
            return;
          }
          columns = meta.fields.map((name) => ({
            name,
            frequencies: new Map(),
            emptyCount: 0,
          }));
        }
        delimiter = meta.delimiter;
        recordCount += data.length;
        malformedRecordCount += countMalformedRecords(errors);
        data.forEach(countRecord);

        // Aborting calls "complete" as well.
        if (keptValueCount > MAX_KEPT_VALUES) parser.abort();
      },
      complete: finish,
      error: () => reject(new CsvProfilingError(CSV_ERROR.UNREADABLE)),
    });
  });
}
