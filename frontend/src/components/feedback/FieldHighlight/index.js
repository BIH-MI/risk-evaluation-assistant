import { createContext, useContext } from "react";
import PropTypes from "prop-types";
import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";

/** Same colors as the groups of changes in the VersionConflictDialog. */
const SOURCE_COLORS = { saved: "info", own: "success" };

const FieldSourcesContext = createContext({});

/**
 * Tells the fields of a form which of them changed when the user combined two versions.
 * The value comes from useVersionedRecord: "saved" or "own" by field key.
 */
export const FieldSourcesProvider = FieldSourcesContext.Provider;

function getHighlightSx(source) {
  return ({ palette }) => {
    const color = palette[SOURCE_COLORS[source]].main;
    return {
      bgcolor: alpha(color, 0.12),
      // Unlike a border, a shadow does not move the content.
      boxShadow: `-3px 0 0 ${color}`,
    };
  };
}

/**
 * Highlights a form field whose value changed when the user combined two versions of the
 * record. The caption tells where the value comes from, so the color is not the only hint.
 * Both stay if the user edits the field afterwards, and disappear when the form is saved or
 * left.
 *
 * The surrounding element is always rendered. Otherwise, showing the highlight would
 * mount the input again, and it would lose its focus and its state.
 *
 * @param {string} fieldKey - Key of the field, see compareVersions.
 */
export function HighlightedField({ fieldKey, children, sx }) {
  const { t } = useTranslation();
  const source = useContext(FieldSourcesContext)[fieldKey];

  return (
    <Box sx={[source ? getHighlightSx(source) : {}, sx]}>
      {children}
      {source && (
        <RATypography variant="caption" color="text" display="block" px={0.5}>
          {t(`common.versionConflict.sources.${source}`)}
        </RATypography>
      )}
    </Box>
  );
}

HighlightedField.propTypes = {
  fieldKey: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  sx: PropTypes.object,
};

HighlightedField.defaultProps = { sx: {} };
