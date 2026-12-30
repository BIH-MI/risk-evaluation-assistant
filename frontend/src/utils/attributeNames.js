/**
 * Returns the names that occur more than once.
 *
 * Names that only differ in surrounding whitespace look the same and count as equal. The
 * whitespace is only ignored for this comparison; no name is ever changed.
 */
export function findDuplicateNames(names) {
  const usedNames = new Set();
  const duplicateNames = new Set();

  names.forEach((name) => {
    const comparedName = name.trim();
    if (usedNames.has(comparedName)) duplicateNames.add(comparedName);
    usedNames.add(comparedName);
  });

  return [...duplicateNames];
}

/**
 * Returns the first problem with the attribute names of a dataset, or "".
 *
 * The name of an attribute is its only link to the column of the source file. Every
 * attribute therefore needs a name of its own within its table. The backend checks the
 * same.
 *
 * @param {Object[]} tables - [{name, attributeNames}]
 */
export function describeAttributeNameProblem(tables, t) {
  const hasMissingName = tables.some(({ attributeNames }) =>
    attributeNames.some((name) => !name.trim())
  );
  if (hasMissingName) return t("datasets.alerts.attributeNameRequired");

  const problems = tables.flatMap(({ name: table, attributeNames }) =>
    findDuplicateNames(attributeNames).map((name) => ({ name, table }))
  );
  return problems.length > 0
    ? t("datasets.alerts.duplicateAttributeName", problems[0])
    : "";
}
