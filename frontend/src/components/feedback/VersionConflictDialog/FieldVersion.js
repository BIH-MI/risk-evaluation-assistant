import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

export const changePropType = PropTypes.shape({
  key: PropTypes.string.isRequired,
  type: PropTypes.oneOf(["field", "question", "attribute"]).isRequired,
  attribute: PropTypes.string,
  label: PropTypes.string.isRequired,
  // The field as it is in each version; missing if the version does not have it.
  before: PropTypes.object,
  saved: PropTypes.object,
  own: PropTypes.object,
});

/** Shows a changed field as it is in one of the versions, see compareVersions. */
export default function FieldVersion({ change, version }) {
  const { t } = useTranslation();
  const field = change[version];

  // The object, for example a shared user, was added later.
  if (!field && version === "before") return "–";

  const getText = (text) => {
    if (text === undefined) return t("common.versionConflict.removed");
    return text || t("common.versionConflict.empty");
  };
  const getPartLabel = ({ attribute, label }) =>
    attribute && attribute !== change.attribute
      ? `${attribute}, ${label}`
      : label;

  return (
    <>
      {getText(field?.text)}
      {field?.changedParts.map((part) => (
        <div key={part.key}>
          {getPartLabel(part)}: {getText(part.text)}
        </div>
      ))}
    </>
  );
}

FieldVersion.propTypes = {
  change: changePropType.isRequired,
  version: PropTypes.oneOf(["before", "saved", "own"]).isRequired,
};
