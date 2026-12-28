import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import RADialog from "components/feedback/RADialog";
import RAInput from "components/input/RAInput";
import { EXISTS } from "utils/compareVersions";
import { getErrorMessage } from "utils/errors";

const listProperties = (properties = []) =>
  properties.flatMap(({ label, text, parts }) => [
    `${label}: ${text}`,
    ...listProperties(parts),
  ]);

/** Lists the fields of a form as text, one line per field, question or attribute. */
function listEntries(fields = []) {
  return fields.flatMap(({ type, attribute, label, value, text, parts }) => {
    if (type === "attribute") {
      return `${attribute}: ${listProperties(parts).join(", ")}`;
    }
    const isDescribedByParts = value === EXISTS && Boolean(parts);
    return [
      ...(isDescribedByParts ? [] : [`${label}: ${text}`]),
      ...listEntries(parts),
    ];
  });
}

/** Lets the user copy the entries if they can no longer be saved, see isAccessLostError. */
export default function EntriesDialog({ error, entries, onClose }) {
  const { t } = useTranslation();

  return (
    <RADialog
      open
      maxWidth="md"
      title={t("common.versionConflict.notSavedTitle")}
      onClose={onClose}
      onConfirm={onClose}
      cancelText={null}
      confirmText={t("common.close")}
    >
      <RATypography variant="body2">{getErrorMessage(error)}</RATypography>
      <RATypography variant="body2" my={1}>
        {t("common.versionConflict.copyEntries")}
      </RATypography>
      <RAInput
        multiline
        fullWidth
        maxRows={12}
        value={listEntries(entries).join("\n")}
        inputProps={{
          readOnly: true,
          "aria-label": t("common.versionConflict.yourEntries"),
        }}
      />
    </RADialog>
  );
}

EntriesDialog.propTypes = {
  error: PropTypes.shape({ message: PropTypes.string }).isRequired,
  // Fields of the form, see compareVersions.
  entries: PropTypes.arrayOf(PropTypes.object).isRequired,
  onClose: PropTypes.func.isRequired,
};
