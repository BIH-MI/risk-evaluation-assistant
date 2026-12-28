import { formatNumber, formatPercentage } from "utils/formatNumber";

/**
 * Label and formatted value of every statistic; "N/A" if it is unknown. Exports
 * can use the unrounded raw value instead.
 */
export function getStatisticsRows({ statistics, t }) {
  const orNotAvailable = (value, format) =>
    value == null ? t("attributeProfiling.notAvailable") : format(value);
  const rows = [
    ["dataType", (value) => t(`attributeProfiling.dataTypes.${value}`)],
    ["measurementScale", (value) => t(`attributeProfiling.scales.${value}`)],
    ["recordCount", formatNumber],
    ["nonMissingCount", formatNumber],
    ["missingRatio", formatPercentage],
    ["distinctValueCount", formatNumber],
    ["distinctValueRatio", formatPercentage],
    ["uniqueRecordRatio", formatPercentage],
  ];

  return rows.map(([key, format]) => ({
    key,
    label: t(`attributeProfiling.statistics.${key}`),
    value: orNotAvailable(statistics[key], format),
    rawValue: statistics[key],
    isPercentage: format === formatPercentage,
  }));
}
