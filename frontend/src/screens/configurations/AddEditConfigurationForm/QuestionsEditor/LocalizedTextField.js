import React from "react";
import PropTypes from "prop-types";
import { Stack } from "@mui/material";

import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";

import { getLanguageLabel } from "../languages";
import { readText, writeText } from "./questionTexts";

/**
 * One text of a question or option. The first displayed language is the edited one; the
 * fields of the other languages follow below it.
 */
export default function LocalizedTextField({
  item,
  field,
  label,
  isLabelVisible,
  languages,
  isMissingTextMarked,
  onChange,
  ...fieldProps
}) {
  const visibleLabel = isLabelVisible ? label : "";

  return (
    <Stack spacing={1}>
      {languages.displayed.map((language, index) => {
        const isTranslation = index > 0;
        const languageLabel = getLanguageLabel(language);
        const text = readText(item, field, language, languages.source);

        return (
          <OnBlurRAInput
            key={language}
            {...fieldProps}
            size="small"
            fullWidth
            label={isTranslation ? languageLabel : visibleLabel}
            inputProps={{
              "aria-label": isTranslation
                ? `${label} (${languageLabel})`
                : label,
            }}
            value={text}
            error={
              isMissingTextMarked &&
              language === languages.source &&
              !text.trim()
            }
            onCommit={(newText) =>
              onChange(
                writeText(item, field, language, languages.source, newText)
              )
            }
          />
        );
      })}
    </Stack>
  );
}

LocalizedTextField.propTypes = {
  item: PropTypes.object.isRequired,
  field: PropTypes.oneOf(["text", "explanation"]).isRequired,
  label: PropTypes.string.isRequired,
  isLabelVisible: PropTypes.bool,
  languages: PropTypes.shape({
    source: PropTypes.string.isRequired,
    displayed: PropTypes.arrayOf(PropTypes.string).isRequired,
  }).isRequired,
  isMissingTextMarked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
};

LocalizedTextField.defaultProps = {
  isLabelVisible: true,
  isMissingTextMarked: false,
};
