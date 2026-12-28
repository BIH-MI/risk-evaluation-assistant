import PropTypes from "prop-types";

import RATypography from "components/display/RATypography";
import RABox from "components/layout/RABox";
import ChangeTable from "./ChangeTable";
import FieldVersion, { changePropType } from "./FieldVersion";

const CHANGE_TYPES = ["field", "question", "attribute"];

/**
 * Lists the changes that are treated in the same way, for example all conflicts.
 *
 * Each type of change has a table of its own, because the columns differ. The other
 * props are described in ChangeTable.
 */
export default function ChangeGroup({
  title,
  color,
  changes,
  versionTitles,
  renderVersion = (change, version) => (
    <FieldVersion change={change} version={version} />
  ),
}) {
  if (changes.length === 0) return null;

  return (
    <RABox
      component="section"
      pl={1.5}
      sx={{ borderLeft: 3, borderColor: `${color}.main` }}
    >
      <RATypography variant="subtitle2" fontWeight="bold">
        {title}
      </RATypography>
      {CHANGE_TYPES.map((type) => {
        const changesOfType = changes.filter((change) => change.type === type);
        return (
          changesOfType.length > 0 && (
            <ChangeTable
              key={type}
              type={type}
              changes={changesOfType}
              versionTitles={versionTitles}
              renderVersion={renderVersion}
            />
          )
        );
      })}
    </RABox>
  );
}

ChangeGroup.propTypes = {
  title: PropTypes.string.isRequired,
  color: PropTypes.oneOf(["info", "success", "warning"]).isRequired,
  changes: PropTypes.arrayOf(changePropType).isRequired,
  versionTitles: PropTypes.objectOf(PropTypes.string).isRequired,
  renderVersion: PropTypes.func,
};
