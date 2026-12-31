import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RADialog from "components/feedback/RADialog";
import RAInput from "components/input/RAInput";
import RABox from "components/layout/RABox";
import { MAX_NAME_LENGTH } from "utils/copyName";

/** Asks for the name of a copy. The state comes from useRecordCopy. */
export default function CopyDialog({
  suggestedName,
  isCopying,
  onConfirm,
  onClose,
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(suggestedName);
  const canConfirm = Boolean(name.trim()) && !isCopying;

  const confirm = () => {
    if (canConfirm) onConfirm(name.trim());
  };

  const handleKeyDown = ({ key, repeat }) => {
    // The key repeats while it is held down. This must not create several copies.
    if (key === "Enter" && !repeat) confirm();
  };

  return (
    <RADialog
      open
      title={t("common.copy.title")}
      onClose={onClose}
      onConfirm={confirm}
      cancelText={t("common.cancel")}
      confirmText={
        isCopying ? t("common.copy.inProgress") : t("common.copy.confirm")
      }
      confirmDisabled={!canConfirm}
    >
      {/* The margin leaves room for the label above the field. */}
      <RABox mt={1}>
        <RAInput
          label={t("common.copy.nameLabel")}
          fullWidth
          autoFocus
          value={name}
          inputProps={{ maxLength: MAX_NAME_LENGTH }}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </RABox>
    </RADialog>
  );
}

CopyDialog.propTypes = {
  suggestedName: PropTypes.string.isRequired,
  isCopying: PropTypes.bool.isRequired,
  /** (name) => void */
  onConfirm: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};
