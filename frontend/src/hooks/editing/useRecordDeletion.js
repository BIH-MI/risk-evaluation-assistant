import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  getErrorMessage,
  isDeletionBlockedError,
  isStaleVersionError,
} from "utils/errors";

/**
 * Deletes a listed record after the user has confirmed it in the DeletionDialog.
 *
 * @param {Object} options
 * @param {Function} [options.loadImpact] - (record) => Promise with the number of
 *   assessments and activities that are deleted as well, and whether this is blocked.
 * @param {Function} options.deleteRecord - (record) => Promise.
 * @param {Function} options.reload - Loads the list again after a failed deletion.
 */
export function useRecordDeletion({ loadImpact, deleteRecord, reload }) {
  const { t } = useTranslation();
  const [record, requestDeletion] = useState(null);
  const [impact, setImpact] = useState(null);
  const [deletionError, setDeletionError] = useState("");

  // Gives the effect the current function of the list, without loading the numbers again.
  const loadImpactRef = useRef(loadImpact);
  useEffect(() => {
    loadImpactRef.current = loadImpact;
  });

  useEffect(() => {
    setImpact(null);
    if (!record) return undefined;

    let isCurrent = true;
    // The warning is complete without the numbers, so a failure is not reported.
    loadImpactRef
      .current?.(record)
      .then((counts) => isCurrent && setImpact(counts))
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [record]);

  const describeError = (error) => {
    if (isStaleVersionError(error)) {
      return t("common.deletion.changedMeanwhile", { name: record.name });
    }
    // The dialog normally says so before. The dependent activities can have changed since.
    if (isDeletionBlockedError(error)) return t("common.deletion.blocked");
    return getErrorMessage(error, t("common.deletion.failed"));
  };

  const confirmDeletion = async () => {
    requestDeletion(null);
    setDeletionError("");
    try {
      await deleteRecord(record);
    } catch (error) {
      setDeletionError(describeError(error));
      reload();
    }
  };

  return {
    requestDeletion,
    deletionDialog: {
      record,
      impact,
      onCancel: () => requestDeletion(null),
      onConfirm: confirmDeletion,
    },
    deletionAlert: {
      id: "deletionError",
      color: "error",
      message: deletionError,
      onClose: () => setDeletionError(""),
    },
  };
}
