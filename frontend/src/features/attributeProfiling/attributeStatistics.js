import { DataType } from "utils/DataType";

/**
 * Descriptive statistics of single attributes.
 *
 * Only the counts listed in STATISTIC_COUNT_FIELDS are stored; all ratios are
 * derived from them here. Missing values are not a value of their own, so distinct
 * and singleton counts ignore them.
 * The statistics describe one attribute at a time and are no measure of the
 * re-identification risk of a dataset.
 */
const STATISTIC_COUNT_FIELDS = Object.freeze([
  "recordCount",
  "missingCount",
  "distinctNonMissingValueCount",
  "singletonNonMissingRecordCount",
]);

const getStatisticCounts = (source) =>
  Object.fromEntries(
    STATISTIC_COUNT_FIELDS.map((field) => [field, source?.[field] ?? null])
  );

/**
 * Markers such as "NA" or "NULL" mean that a number or date is missing. In text
 * columns they stay values, because there "NA" or "None" can be a real answer.
 */
export const countsMarkersAsMissing = (dataType) =>
  dataType !== DataType.STRING;

/**
 * Selects the counts of a new CSV column that apply to its data type. A profile
 * contains them for both marker rules, so they follow a corrected data type.
 */
export const getCountsForDataType = (countsByMarkerRule, dataType) =>
  getStatisticCounts(
    countsMarkersAsMissing(dataType)
      ? countsByMarkerRule?.markersAsMissing
      : countsByMarkerRule?.markersAsValues
  );

/** Returns null if a count is unknown or there is nothing to divide by. */
const getRatio = (numerator, denominator) =>
  numerator == null || !denominator ? null : numerator / denominator;

/**
 * Derives the displayed statistics from the stored counts.
 *
 *   missing ratio         = missing values / records
 *   distinct value ratio  = distinct values / non-missing records
 *   unique record ratio   = records with a value that occurs once / non-missing records
 *
 * Ratios are fractions from 0 to 1 and null if they cannot be calculated, for
 * example for empty columns or datasets that were never profiled.
 */
export function getAttributeStatistics(attribute = {}) {
  const {
    recordCount,
    missingCount,
    distinctNonMissingValueCount,
    singletonNonMissingRecordCount,
  } = getStatisticCounts(attribute);
  const nonMissingCount =
    recordCount == null || missingCount == null
      ? null
      : recordCount - missingCount;

  return {
    dataType: attribute.dataType ?? null,
    measurementScale: attribute.measurementScale ?? null,
    recordCount,
    nonMissingCount,
    missingRatio: getRatio(missingCount, recordCount),
    distinctValueCount: distinctNonMissingValueCount,
    distinctValueRatio: getRatio(distinctNonMissingValueCount, nonMissingCount),
    uniqueRecordRatio: getRatio(
      singletonNonMissingRecordCount,
      nonMissingCount
    ),
  };
}
