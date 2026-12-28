import { formatNumber, formatPercentage } from "utils/formatNumber";

/**
 * Figures that the outcome matrix can show. The strictness sets the cell color: 0
 * stands for no limit on the data risk, values close to 1 for a very strict one.
 * Dark cells therefore mean the same in every view.
 */
export const OUTCOME_VIEWS = [
  {
    field: "attackProbability",
    format: formatPercentage,
    getStrictness: (probability) => probability,
  },
  {
    field: "anonymizationThreshold",
    format: formatPercentage,
    getStrictness: (threshold) => 1 - threshold,
  },
  {
    field: "equivalentK",
    format: formatNumber,
    getStrictness: (k) => 1 - 1 / k,
  },
];

export const DEFAULT_OUTCOME_VIEW = OUTCOME_VIEWS[1];
