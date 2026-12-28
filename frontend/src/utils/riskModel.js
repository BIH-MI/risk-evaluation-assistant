/**
 * Values suggested for bands that have no saved value yet. LOW, MEDIUM, and HIGH
 * follow the IPC 2025 based default configuration; NONE and MAX are kept for
 * custom configurations with more levels.
 *
 * Keys: controls band, then likelihood band.
 */
const SUGGESTED_ATTACK_PROBABILITIES = {
  HIGH_LOW: 0.15,
  HIGH_MEDIUM: 0.2,
  HIGH_HIGH: 0.25,
  HIGH_MAX: 0.4,
  MEDIUM_LOW: 0.25,
  MEDIUM_MEDIUM: 0.3,
  MEDIUM_HIGH: 0.4,
  MEDIUM_MAX: 0.6,
  LOW_LOW: 0.4,
  LOW_MEDIUM: 0.5,
  LOW_HIGH: 0.6,
  LOW_MAX: 0.8,
  NONE_LOW: 0.6,
  NONE_MEDIUM: 0.8,
  NONE_HIGH: 0.9,
  NONE_MAX: 1.0,
};

const SUGGESTED_THRESHOLDS = {
  LOW: 0.09,
  MEDIUM: 0.075,
  HIGH: 0.05,
  MAX: 0.05,
};

const normalizeLabel = (label) =>
  String(label ?? "")
    .trim()
    .toUpperCase();

/** Returns undefined for unknown bands, because a guessed value could be too permissive. */
export const suggestAttackProbability = (controlsLabel, likelihoodLabel) =>
  SUGGESTED_ATTACK_PROBABILITIES[
    `${normalizeLabel(controlsLabel)}_${normalizeLabel(likelihoodLabel)}`
  ];

/** Falls back to the strictest suggested threshold for unknown bands. */
export const suggestThreshold = (impactLabel) =>
  SUGGESTED_THRESHOLDS[normalizeLabel(impactLabel)] ??
  SUGGESTED_THRESHOLDS.HIGH;

export const findMatrixRow = (riskMatrix, controlsLabel, likelihoodLabel) =>
  (riskMatrix || []).find(
    (row) =>
      normalizeLabel(row.conditions?.CONTROLS) ===
        normalizeLabel(controlsLabel) &&
      normalizeLabel(row.conditions?.LIKELIHOOD) ===
        normalizeLabel(likelihoodLabel)
  );

export const findThreshold = (thresholds, impactLabel) =>
  (thresholds || []).find(
    (threshold) =>
      normalizeLabel(threshold.riskClassification) ===
      normalizeLabel(impactLabel)
  );

/**
 * Returns the matrix and thresholds as the editor shows them: suggested values are
 * included, and rows of renamed or deleted bands are left out.
 */
export const completeRiskModel = ({ categories, riskMatrix, thresholds }) => {
  const labelsOf = (code) =>
    (categories || [])
      .find((category) => category.code === code)
      ?.riskBands?.map((band) => band.label)
      .filter((label) => normalizeLabel(label)) || [];
  // A row without a condition for a category applies to all of its bands.
  const isObsolete = (label, labels) =>
    label !== undefined &&
    !labels.some((known) => normalizeLabel(known) === normalizeLabel(label));

  const impactLabels = labelsOf("IMPACT");
  const controlsLabels = labelsOf("CONTROLS");
  const likelihoodLabels = labelsOf("LIKELIHOOD");

  const completeMatrix = (riskMatrix || []).filter(
    (row) =>
      !isObsolete(row.conditions?.CONTROLS, controlsLabels) &&
      !isObsolete(row.conditions?.LIKELIHOOD, likelihoodLabels)
  );
  controlsLabels.forEach((controlsLabel) => {
    likelihoodLabels.forEach((likelihoodLabel) => {
      const suggested = suggestAttackProbability(
        controlsLabel,
        likelihoodLabel
      );
      if (
        suggested !== undefined &&
        !findMatrixRow(completeMatrix, controlsLabel, likelihoodLabel)
      ) {
        completeMatrix.push({
          conditions: { CONTROLS: controlsLabel, LIKELIHOOD: likelihoodLabel },
          contextRisk: suggested,
        });
      }
    });
  });

  return {
    riskMatrix: completeMatrix,
    thresholds: impactLabels.map(
      (label) =>
        findThreshold(thresholds, label) || {
          riskClassification: label,
          thresholdValue: suggestThreshold(label),
        }
    ),
  };
};
