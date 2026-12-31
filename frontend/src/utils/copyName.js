/** Longest name that the backend accepts for a copy. */
export const MAX_NAME_LENGTH = 255;

/**
 * Suggests a name such as "Study data (Copy)". If the list already contains it, a number is
 * added: "Study data (Copy 2)". Names do not have to be unique, so the user can change it freely.
 *
 * @param {string} name - Name of the original.
 * @param {string[]} listedNames - Names that the user sees in the list.
 * @param {string} label - "Copy" in the current language.
 */
export function suggestCopyName(name, listedNames, label) {
  let number = 1;
  let suggestion;
  do {
    const suffix = number === 1 ? ` (${label})` : ` (${label} ${number})`;
    // A long name is shortened so that the suffix still fits.
    suggestion = name.slice(0, MAX_NAME_LENGTH - suffix.length) + suffix;
    number += 1;
  } while (listedNames.includes(suggestion));
  return suggestion;
}
