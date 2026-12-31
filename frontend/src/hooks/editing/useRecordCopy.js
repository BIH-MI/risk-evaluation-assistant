import { useState } from "react";
import { useTranslation } from "react-i18next";

import { suggestCopyName } from "utils/copyName";

/**
 * Copies a listed record after the user has entered a name in the CopyDialog.
 *
 * @param {Object} options
 * @param {Array} options.records - The listed records with their id, name, and version.
 * @param {Function} options.copyRecord - (record, name) => Promise.
 * @param {Function} options.reload - Loads the list again. It reports its own errors.
 */
export function useRecordCopy({ records, copyRecord, reload }) {
  const { t } = useTranslation();
  const [selectedRecord, requestCopy] = useState(null);
  const [isCopying, setIsCopying] = useState(false);
  const [alert, setAlert] = useState(null);

  // Someone can change the record while the dialog is open. The backend then refuses the copy,
  // and the next attempt uses the version from the updated list.
  const record =
    records.find(({ id }) => id === selectedRecord?.id) ?? selectedRecord;

  const createCopy = async (name) => {
    setIsCopying(true);
    setAlert(null);
    try {
      await copyRecord(record, name);
      // The dialog stays open until the list shows the copy.
      await reload();
      requestCopy(null);
      setAlert({ color: "success", message: t("common.copy.success") });
    } catch (error) {
      await reload();
      // i18next uses the first of these texts that exists.
      const message = t(
        [
          `common.copy.errors.${error.code}`,
          `common.copy.errors.${error.status}`,
          "common.copy.errors.general",
        ],
        { name: record.name }
      );
      setAlert({ color: "error", message });
    } finally {
      setIsCopying(false);
    }
  };

  return {
    requestCopy,
    copyDialog: record && {
      suggestedName: suggestCopyName(
        record.name ?? "",
        records.map(({ name }) => name),
        t("common.copy.label")
      ),
      isCopying,
      onConfirm: createCopy,
      onClose: () => {
        // A request that is already running cannot be cancelled.
        if (!isCopying) requestCopy(null);
      },
    },
    copyAlert: {
      id: "copy",
      ...alert,
      onClose: () => setAlert(null),
    },
  };
}
