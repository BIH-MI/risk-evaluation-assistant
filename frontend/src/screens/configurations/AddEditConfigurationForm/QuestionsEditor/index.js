import React, { memo, useMemo } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import AddCircleIcon from "@mui/icons-material/AddCircle";

import RATypography from "components/display/RATypography";
import RAButton from "components/input/RAButton";
import RABox from "components/layout/RABox";
import { addQuestion } from "store/configurations/configurationSlice";

import QuestionRow from "./QuestionRow";
import { getQuestionKey } from "./questionTexts";

/** Questions of one category in the order of the questionnaire. */
function QuestionsEditor({
  categoryCode,
  editingLanguage,
  questionViews,
  areMissingTextsMarked,
  isReadOnly,
  onViewChange,
  onOpenQuestions,
}) {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const allQuestions = useSelector(
    (state) => state.configurations.configDetails?.questions
  );
  const sourceLanguage = useSelector(
    (state) => state.configurations.configDetails?.defaultLanguage || "en"
  );

  const questions = useMemo(
    () =>
      (allQuestions || []).filter(
        (question) => question.categoryCode === categoryCode
      ),
    [allQuestions, categoryCode]
  );

  const handleAddQuestion = () => {
    const question = {
      text: "",
      textTranslations: {},
      explanation: "",
      weight: 1.0,
      isRequired: true,
      options: [],
      categoryCode,
      _tempId: Date.now(),
    };
    dispatch(addQuestion(question));
    onOpenQuestions([question]);
  };

  return (
    <RABox>
      {questions.map((question, index) => {
        const questionKey = getQuestionKey(question);

        return (
          <QuestionRow
            key={questionKey}
            question={question}
            number={index + 1}
            view={questionViews[questionKey]}
            editingLanguage={editingLanguage}
            sourceLanguage={sourceLanguage}
            isMissingTextMarked={areMissingTextsMarked}
            isReadOnly={isReadOnly}
            onOpen={onOpenQuestions}
            onViewChange={onViewChange}
          />
        );
      })}

      {questions.length === 0 && (
        <RABox
          display="flex"
          justifyContent="center"
          width="100%"
          mt={2}
          mb={3}
        >
          <RATypography variant="button" color="text" align="center">
            {t(
              "configurations.questions.noQuestions",
              "No questions found for this category."
            )}
          </RATypography>
        </RABox>
      )}

      {!isReadOnly && (
        <RABox display="flex" justifyContent="center" mt={2}>
          <RAButton
            variant="outlined"
            color="primary"
            startIcon={<AddCircleIcon />}
            onClick={handleAddQuestion}
          >
            {t("configurations.questions.addQuestion", "Add Question")}
          </RAButton>
        </RABox>
      )}
    </RABox>
  );
}

QuestionsEditor.propTypes = {
  categoryCode: PropTypes.string.isRequired,
  editingLanguage: PropTypes.string.isRequired,
  questionViews: PropTypes.objectOf(PropTypes.string).isRequired,
  areMissingTextsMarked: PropTypes.bool,
  isReadOnly: PropTypes.bool,
  onViewChange: PropTypes.func.isRequired,
  onOpenQuestions: PropTypes.func.isRequired,
};

QuestionsEditor.defaultProps = {
  areMissingTextsMarked: false,
  isReadOnly: false,
};

export default memo(QuestionsEditor);
