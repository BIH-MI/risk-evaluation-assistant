import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import RADialog from "components/feedback/RADialog";

/**
 * Asks before a record is deleted together with everything that depends on it. If this
 * would remove a protected activity, the dialog only explains why it is not possible.
 * The state comes from useRecordDeletion, the texts from the list screen.
 */
export default function DeletionDialog({
  record,
  impact,
  title,
  warning,
  cancelText,
  confirmText,
  onCancel,
  onConfirm,
}) {
  const { t } = useTranslation();

  if (!record) return null;

  const isBlocked = Boolean(impact?.blocked);

  return (
    <RADialog
      open
      title={title}
      onClose={onCancel}
      onConfirm={onConfirm}
      cancelText={cancelText}
      confirmText={confirmText}
      confirmDisabled={isBlocked}
    >
      <RATypography
        variant="body2"
        fontWeight="bold"
        gutterBottom
        sx={{ overflowWrap: "anywhere" }}
      >
        {record.name}
      </RATypography>
      {isBlocked ? t("common.deletion.blocked") : warning}
      {impact && !isBlocked && (
        <RATypography variant="body2" fontWeight="bold" mt={2}>
          {t("common.deletion.affected", {
            assessments: t("common.deletion.assessments", {
              count: impact.assessments,
            }),
            activities: t("common.deletion.activities", {
              count: impact.activities,
            }),
          })}
        </RATypography>
      )}
    </RADialog>
  );
}

DeletionDialog.propTypes = {
  record: PropTypes.shape({ name: PropTypes.string }),
  impact: PropTypes.shape({
    assessments: PropTypes.number.isRequired,
    activities: PropTypes.number.isRequired,
    blocked: PropTypes.bool.isRequired,
  }),
  title: PropTypes.string.isRequired,
  warning: PropTypes.string.isRequired,
  cancelText: PropTypes.string.isRequired,
  confirmText: PropTypes.string.isRequired,
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};

DeletionDialog.defaultProps = {
  record: null,
  impact: null,
};
