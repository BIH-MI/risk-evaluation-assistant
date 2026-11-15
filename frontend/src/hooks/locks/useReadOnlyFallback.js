import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

/**
 * Lets an edit form fall back to the record's read-only view when someone else
 * holds the edit lock, or when the lock is lost while editing.
 *
 * @param {string} viewPath - Route of the record's read-only view
 * @param {string} ns - Translation namespace with `alerts.editingBy` and `alerts.lockFailed`
 * @returns {{ onLockFailed: Function, lockNotice: string|null }}
 *   onLockFailed: error callback for useActiveLock; replaces the edit page with the view.
 *   lockNotice: on a view reached this way, the message saying who is editing; otherwise null.
 */
export function useReadOnlyFallback(viewPath, ns) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const [lockNotice] = useState(() => {
    if (!location.state?.lockConflict) return null;
    const { lockedBy } = location.state;
    return lockedBy
      ? t(`${ns}.alerts.editingBy`, { user: lockedBy })
      : t(`${ns}.alerts.lockFailed`);
  });

  // Drop the notice from the history entry so a reload doesn't repeat it.
  useEffect(() => {
    if (location.state?.lockConflict) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  const onLockFailed = useCallback(
    (err, lockedBy) =>
      navigate(viewPath, {
        replace: true,
        state: { lockConflict: true, lockedBy: lockedBy || null },
      }),
    [navigate, viewPath]
  );

  return { onLockFailed, lockNotice };
}
