import { useCallback, useRef } from "react";

/**
 * Remembers whether the user has changed a form. The input handlers report the
 * changes, because forms also fill in fields on their own.
 *
 * The UnsavedChangesGuard asks before the changes are lost.
 */
export function useUnsavedChanges() {
  const hasChangesRef = useRef(false);

  const markChanged = useCallback(() => {
    hasChangesRef.current = true;
  }, []);

  const markSaved = useCallback(() => {
    hasChangesRef.current = false;
  }, []);

  const hasUnsavedChanges = useCallback(() => {
    // Text fields hand over their text only when they lose the focus.
    document.activeElement?.blur();
    return hasChangesRef.current;
  }, []);

  return { markChanged, markSaved, hasUnsavedChanges };
}
