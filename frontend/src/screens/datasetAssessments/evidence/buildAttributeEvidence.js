import { getAttributeStatistics } from "features/attributeProfiling/attributeStatistics";

/**
 * Collects the evidence shown next to the scores, keyed by dataset attribute.
 * The aggregate statistics support the rating of Distinguishability but never
 * change it.
 */
export function buildAttributeEvidence({ dataset }) {
  const evidenceByAttributeId = {};

  (dataset?.tables || []).forEach((table) => {
    (table.attributes || []).forEach((attribute) => {
      evidenceByAttributeId[attribute.id] = {
        distinguishability: { statistics: getAttributeStatistics(attribute) },
      };
    });
  });

  return evidenceByAttributeId;
}
