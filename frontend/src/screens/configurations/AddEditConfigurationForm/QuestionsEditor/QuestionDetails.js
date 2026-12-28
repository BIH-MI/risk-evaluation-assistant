import React from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Stack } from "@mui/material";
import TranslateIcon from "@mui/icons-material/Translate";

import RAButton from "components/input/RAButton";
import RABox from "components/layout/RABox";

import LocalizedTextField from "./LocalizedTextField";
import OptionsEditor from "./OptionsEditor";

/** Fields of an open question below its text and weight. */
export default function QuestionDetails({
  question,
  languages,
  areTranslationsShown,
  isMissingTextMarked,
  isReadOnly,
  onToggleTranslations,
  onChange,
}) {
  const { t } = useTranslation();

  return (
    <Stack spacing={1} mt={0.5}>
      <RABox display="flex" justifyContent="flex-end">
        <RAButton
          variant="text"
          color="secondary"
          size="small"
          startIcon={<TranslateIcon />}
          onClick={onToggleTranslations}
          sx={{ p: 0, minHeight: 0 }}
        >
          {areTranslationsShown
            ? t("configurations.questions.hideTranslations")
            : t("configurations.questions.manageTranslations", {
                count: languages.translationCount,
              })}
        </RAButton>
      </RABox>

      <LocalizedTextField
        item={question}
        field="explanation"
        label={t("configurations.questions.explanation")}
        languages={languages}
        multiline
        disabled={isReadOnly}
        onChange={onChange}
      />

      <RABox>
        <OptionsEditor
          options={question.options || []}
          languages={languages}
          isMissingTextMarked={isMissingTextMarked}
          isReadOnly={isReadOnly}
          onChange={(options) => onChange({ ...question, options })}
        />
      </RABox>
    </Stack>
  );
}

QuestionDetails.propTypes = {
  question: PropTypes.object.isRequired,
  languages: PropTypes.object.isRequired,
  areTranslationsShown: PropTypes.bool.isRequired,
  isMissingTextMarked: PropTypes.bool,
  isReadOnly: PropTypes.bool,
  onToggleTranslations: PropTypes.func.isRequired,
  onChange: PropTypes.func.isRequired,
};

QuestionDetails.defaultProps = {
  isMissingTextMarked: false,
  isReadOnly: false,
};
