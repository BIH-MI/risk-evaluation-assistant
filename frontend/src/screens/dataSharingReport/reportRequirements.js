import { formatNumber, formatPercentage } from "utils/formatNumber";

/**
 * Lists the recommended anonymization requirements for the accepted state and the Excel
 * export.
 *
 * A limit on the maximum risk applies to every record and is met by a minimum k.
 * A limit on the average risk allows single records with a higher risk. It is
 * therefore not converted into a k; the minimum equivalence class size and the
 * uniqueness assessment are independent requirements. IPC 2025 calls the evaluation of
 * uniqueness and average risk strict average risk.
 *
 * @returns {{label: string, value: (number|string), isPercentage?: boolean}[]}
 */
export function getRequirementRows(result, t) {
  const recommendation = result?.recommendation;
  if (!recommendation) return [];

  const text = (key) => t(`report.requirements.${key}`);
  const isMaximumRisk = recommendation.riskMetric === "MAXIMUM_RISK";

  const riskLimit = [
    {
      label: text("riskMetric"),
      value: text(isMaximumRisk ? "maximumRisk" : "strictAverageRisk"),
    },
    {
      label: text("anonymizationThreshold"),
      value: recommendation.maximumDataRisk,
      isPercentage: true,
    },
  ];
  const safeguards = isMaximumRisk
    ? [
        { label: text("minimumK"), value: recommendation.minimumK },
        { label: text("privacyModel"), value: text("maximumRiskModel") },
        { label: text("verification"), value: text("maximumRiskVerification") },
      ]
    : [
        {
          label: text("minimumEquivalenceClassSize"),
          value:
            recommendation.minimumEquivalenceClassSize ??
            text("safeguardSwitchedOff"),
        },
        { label: text("privacyModel"), value: text("averageRiskModel") },
        { label: text("uniqueness"), value: text("uniquenessAssessment") },
        { label: text("verification"), value: text("averageRiskVerification") },
      ];

  return [...riskLimit, ...safeguards];
}

/** Rounds numbers for display only; the export keeps the exact values. */
export function formatRequirementValue({ value, isPercentage }) {
  if (isPercentage) return formatPercentage(value);
  return typeof value === "number" ? formatNumber(value) : value;
}
