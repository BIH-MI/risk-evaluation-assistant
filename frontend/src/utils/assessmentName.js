/** Suggests a name for a new assessment of a dataset or recipient. */
export function buildSuggestedAssessmentName(record) {
  if (!record) return "";
  return `${record.name} / Assessment ${record.assessmentIds.length + 1}`;
}
