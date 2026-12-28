import { useState } from "react";

import { isStaleVersionError } from "utils/errors";

/**
 * Handles configurations and scoring systems that someone else changed or deleted while
 * the user was editing them.
 *
 * Their parts depend on each other, so the two versions are not combined. The entries
 * stay in the form, and the SaveAsNewDialog offers to save them under a new name.
 *
 * @param {Function} loadLatest - () => Promise; loads the version that is saved now.
 */
export function useSaveConflict(loadLatest) {
  const [conflict, setConflict] = useState(null);

  /** Shows the dialog if this is why saving failed. Resolves with false otherwise. */
  const checkForConflict = async (error) => {
    const isDeleted = error.status === 404;
    if (!isDeleted && !isStaleVersionError(error)) return false;

    // The dialog also works without the information who saved the newer version.
    const latestVersion = isDeleted
      ? null
      : await loadLatest().catch(() => null);
    setConflict({
      isDeleted,
      modifiedBy: latestVersion?.modifiedBy,
      modificationDate: latestVersion?.modificationDate,
    });
    return true;
  };

  return {
    /** Props of the useModificationTexts hook, or null without a conflict. */
    conflict,
    checkForConflict,
    clearConflict: () => setConflict(null),
  };
}
