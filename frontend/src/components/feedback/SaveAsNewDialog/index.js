import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import RADialog from "components/feedback/RADialog";
import RAInput from "components/input/RAInput";
import { useModificationTexts } from "hooks/editing/useModificationTexts";

/** Offers to save the entries under a new name, see useSaveConflict. */
export default function SaveAsNewDialog({
  recordType,
  conflict,
  name,
  isSaving,
  onSave,
  onClose,
}) {
  const { t } = useTranslation();
  const { title, message } = useModificationTexts(recordType, conflict);
  const [newName, setNewName] = useState(
    t("common.saveAsNew.defaultName", { name })
  );

  return (
    <RADialog
      open
      title={title}
      onClose={onClose}
      onConfirm={() => onSave(newName.trim())}
      cancelText={t("common.versionConflict.keepEditing")}
      confirmText={
        isSaving ? t("common.saving") : t("common.saveAsNew.confirm")
      }
      confirmDisabled={isSaving || !newName.trim()}
    >
      <RATypography variant="body2" mb={2}>
        {message} {t("common.saveAsNew.instruction")}{" "}
        {!conflict.isDeleted && t("common.saveAsNew.reload")}
      </RATypography>
      <RAInput
        label={t("common.saveAsNew.nameLabel")}
        fullWidth
        value={newName}
        onChange={(event) => setNewName(event.target.value)}
      />
    </RADialog>
  );
}

SaveAsNewDialog.propTypes = {
  /** Key of the record in common.versionConflict.records. */
  recordType: PropTypes.string.isRequired,
  conflict: PropTypes.shape({ isDeleted: PropTypes.bool }).isRequired,
  /** Name of the configuration or scoring system that cannot be saved. */
  name: PropTypes.string.isRequired,
  isSaving: PropTypes.bool.isRequired,
  /** (newName) => void */
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};
