import PropTypes from "prop-types";

import ComparisonDialog from "./ComparisonDialog";
import EntriesDialog from "./EntriesDialog";

/** Handles entries that could not be saved as they are; see useVersionedRecord. */
export default function VersionConflictDialog({
  recordType,
  conflict,
  onApply,
  onClose,
}) {
  if (!conflict) return null;

  return conflict.error ? (
    <EntriesDialog
      error={conflict.error}
      entries={conflict.entries}
      onClose={onClose}
    />
  ) : (
    <ComparisonDialog
      recordType={recordType}
      latestRecord={conflict.latestRecord}
      comparison={conflict.comparison}
      onApply={onApply}
      onClose={onClose}
    />
  );
}

VersionConflictDialog.propTypes = {
  /** Key of the record in common.versionConflict.records. */
  recordType: PropTypes.string.isRequired,
  conflict: PropTypes.shape({
    error: PropTypes.object,
    entries: PropTypes.array,
    latestRecord: PropTypes.object,
    comparison: PropTypes.object,
  }),
  onApply: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

VersionConflictDialog.defaultProps = {
  conflict: null,
};
