import { useCallback, useEffect } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { unstable_useBlocker as useBlocker } from "react-router-dom";

import RADialog from "components/feedback/RADialog";

/**
 * Asks before the user leaves a form with unsaved changes. Within REA this is a
 * dialog; for closing or reloading the page, the browser shows its own.
 */
export default function UnsavedChangesGuard({ hasUnsavedChanges }) {
  const { t } = useTranslation();

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        currentLocation.pathname !== nextLocation.pathname &&
        hasUnsavedChanges(),
      [hasUnsavedChanges]
    )
  );

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!hasUnsavedChanges()) return;
      event.preventDefault();
      event.returnValue = ""; // Required by older browsers.
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  return (
    <RADialog
      open={blocker.state === "blocked"}
      title={t("common.unsavedChanges.title")}
      onClose={() => blocker.reset()}
      onConfirm={() => blocker.proceed()}
      cancelText={t("common.unsavedChanges.stay")}
      confirmText={t("common.unsavedChanges.leave")}
    >
      {t("common.unsavedChanges.message")}
    </RADialog>
  );
}

UnsavedChangesGuard.propTypes = {
  /** From useUnsavedChanges. */
  hasUnsavedChanges: PropTypes.func.isRequired,
};
