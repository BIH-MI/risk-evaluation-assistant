import React, { memo } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { IconButton } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

import RATypography from "components/display/RATypography";
import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";
import RABox from "components/layout/RABox";
import {
  deleteQuestion,
  updateQuestion,
} from "store/configurations/configurationSlice";

import LocalizedTextField from "./LocalizedTextField";
import MaximumContribution from "./MaximumContribution";
import QuestionDetails from "./QuestionDetails";
import { getOtherLanguages, getQuestionKey, readText } from "./questionTexts";
import { QUESTION_VIEW } from "./useQuestionViews";

/**
 * One question with its text and weight. All other fields are mounted only while the
 * question is open, because together they can be several hundred per category.
 */
function QuestionRow({
  question,
  number,
  view,
  editingLanguage,
  sourceLanguage,
  isMissingTextMarked,
  isReadOnly,
  onOpen,
  onViewChange,
}) {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const isOpen = Boolean(view);
  const areTranslationsShown = view === QUESTION_VIEW.DETAILS_AND_TRANSLATIONS;
  // Without a translation, the source text shows which question it is.
  const text =
    readText(question, "text", editingLanguage, sourceLanguage) ||
    question.text;
  const textLabel = t("configurations.questions.questionText");

  const otherLanguages = getOtherLanguages(
    question,
    editingLanguage,
    sourceLanguage
  );
  const languages = {
    source: sourceLanguage,
    displayed: [
      editingLanguage,
      ...(areTranslationsShown ? otherLanguages.available : []),
    ],
    translationCount: otherLanguages.used.length,
  };

  const handleChange = (changedQuestion) =>
    dispatch(updateQuestion(changedQuestion));

  return (
    <RABox
      mb={1}
      px={2}
      py={1.5}
      borderRadius="lg"
      sx={{
        border: 1,
        borderColor: ({ palette }) => palette.light?.main || palette.divider,
        bgcolor: ({ palette }) =>
          palette.background.card || palette.background.default,
      }}
    >
      <RABox
        display="flex"
        flexWrap="wrap"
        alignItems={isOpen ? "flex-start" : "center"}
        gap={2}
      >
        <RABox flex="1 1 280px" minWidth={0}>
          {isOpen ? (
            <LocalizedTextField
              item={question}
              field="text"
              label={`${number}. ${textLabel}`}
              languages={languages}
              isMissingTextMarked={isMissingTextMarked}
              multiline
              disabled={isReadOnly}
              onChange={handleChange}
            />
          ) : (
            <RATypography
              variant="button"
              fontWeight="regular"
              component="p"
              sx={{ overflowWrap: "anywhere" }}
            >
              {`${number}. ${text}`}
            </RATypography>
          )}
        </RABox>

        <RABox display="flex" alignItems="center" gap={1}>
          <OnBlurRAInput
            size="small"
            type="number"
            label={t("configurations.questions.weight", "Weight")}
            value={question.weight ?? 1.0}
            onCommit={(weight) =>
              handleChange({ ...question, weight: Number(weight) })
            }
            sx={{ width: 100, "& .MuiInputBase-root": { height: "40px" } }}
            disabled={isReadOnly}
          />
          <MaximumContribution questionKey={getQuestionKey(question)} />
          <IconButton
            aria-expanded={isOpen}
            aria-label={text || textLabel}
            onClick={() =>
              isOpen ? onViewChange(question, undefined) : onOpen([question])
            }
          >
            {isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
          {!isReadOnly && (
            <IconButton
              color="error"
              aria-label={t("configurations.dialogs.delete")}
              onClick={() => dispatch(deleteQuestion(getQuestionKey(question)))}
            >
              <DeleteIcon />
            </IconButton>
          )}
        </RABox>
      </RABox>

      {isOpen && (
        <QuestionDetails
          question={question}
          languages={languages}
          areTranslationsShown={areTranslationsShown}
          isMissingTextMarked={isMissingTextMarked}
          isReadOnly={isReadOnly}
          onToggleTranslations={() =>
            onViewChange(
              question,
              areTranslationsShown
                ? QUESTION_VIEW.DETAILS
                : QUESTION_VIEW.DETAILS_AND_TRANSLATIONS
            )
          }
          onChange={handleChange}
        />
      )}
    </RABox>
  );
}

QuestionRow.propTypes = {
  question: PropTypes.object.isRequired,
  number: PropTypes.number.isRequired,
  view: PropTypes.oneOf(Object.values(QUESTION_VIEW)),
  editingLanguage: PropTypes.string.isRequired,
  sourceLanguage: PropTypes.string.isRequired,
  isMissingTextMarked: PropTypes.bool,
  isReadOnly: PropTypes.bool,
  onOpen: PropTypes.func.isRequired,
  onViewChange: PropTypes.func.isRequired,
};

QuestionRow.defaultProps = {
  view: undefined,
  isMissingTextMarked: false,
  isReadOnly: false,
};

export default memo(QuestionRow);
