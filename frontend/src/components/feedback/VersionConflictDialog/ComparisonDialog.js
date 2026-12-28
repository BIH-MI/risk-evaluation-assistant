import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import RADialog from "components/feedback/RADialog";
import RABox from "components/layout/RABox";
import { useModificationTexts } from "hooks/editing/useModificationTexts";
import ChangeGroup from "./ChangeGroup";
import ConflictChoice from "./ConflictChoice";
import FieldVersion, { changePropType } from "./FieldVersion";

/**
 * Compares the entries of a form with a version that was saved in the meantime.
 *
 * Changes of different fields are combined. If both sides changed the same field, the
 * user has to choose, so nothing is preselected.
 */
export default function ComparisonDialog({
  recordType,
  latestRecord,
  comparison,
  onApply,
  onClose,
}) {
  const { t } = useTranslation();
  // Selected version ("saved" or "own") by key of the conflict.
  const [choices, setChoices] = useState({});

  const { adopted, kept, conflicts, lost } = comparison;
  const { title, message } = useModificationTexts(recordType, {
    modifiedBy: latestRecord.lastModifiedBy,
    modificationDate: latestRecord.lastModifiedDate,
  });

  const getTitle = (column) => t(`common.versionConflict.columns.${column}`);
  const conflictTitles = {
    before: getTitle("original"),
    saved: getTitle("saved"),
    own: getTitle("own"),
  };
  const adoptedTitles = {
    before: getTitle("previous"),
    saved: getTitle("updated"),
  };
  const ownTitles = { before: getTitle("previous"), own: getTitle("updated") };

  const renderConflict = (change, version) =>
    version === "before" ? (
      <FieldVersion change={change} version={version} />
    ) : (
      <ConflictChoice
        change={change}
        version={version}
        versionTitle={conflictTitles[version]}
        isChosen={choices[change.key] === version}
        onChoose={() =>
          setChoices((current) => ({ ...current, [change.key]: version }))
        }
      />
    );

  const handleApply = () => {
    const ownChoices = conflicts.filter(({ key }) => choices[key] === "own");
    onApply(new Set([...kept, ...ownChoices].map(({ key }) => key)));
  };

  return (
    <RADialog
      open
      maxWidth="md"
      title={title}
      onClose={onClose}
      onConfirm={handleApply}
      cancelText={t("common.versionConflict.keepEditing")}
      confirmText={t("common.versionConflict.apply")}
      confirmDisabled={conflicts.some(({ key }) => !choices[key])}
    >
      <RABox display="flex" flexDirection="column" gap={2}>
        <RATypography variant="body2">{message}</RATypography>

        <ChangeGroup
          title={t("common.versionConflict.conflicts")}
          color="warning"
          changes={conflicts}
          versionTitles={conflictTitles}
          renderVersion={renderConflict}
        />
        <ChangeGroup
          title={t("common.versionConflict.lost")}
          color="warning"
          changes={lost}
          versionTitles={ownTitles}
        />
        <ChangeGroup
          title={t("common.versionConflict.adopted")}
          color="info"
          changes={adopted}
          versionTitles={adoptedTitles}
        />
        <ChangeGroup
          title={t("common.versionConflict.kept")}
          color="success"
          changes={kept}
          versionTitles={ownTitles}
        />
      </RABox>
    </RADialog>
  );
}

const changesPropType = PropTypes.arrayOf(changePropType).isRequired;

ComparisonDialog.propTypes = {
  recordType: PropTypes.string.isRequired,
  latestRecord: PropTypes.shape({
    lastModifiedBy: PropTypes.string,
    lastModifiedDate: PropTypes.string,
  }).isRequired,
  comparison: PropTypes.shape({
    adopted: changesPropType,
    kept: changesPropType,
    conflicts: changesPropType,
    lost: changesPropType,
  }).isRequired,
  onApply: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};
