import { useCallback, useState } from "react";

import { getQuestionKey, hasMissingText } from "./questionTexts";

/** What an open question shows; a closed one has no view. */
export const QUESTION_VIEW = {
  DETAILS: "DETAILS",
  DETAILS_AND_TRANSLATIONS: "DETAILS_AND_TRANSLATIONS",
};

/**
 * If texts are missing in the edited or the source language, both are shown: the source
 * text is mandatory and the only one that explains an untranslated question.
 */
const getOpenView = (question, editingLanguage, sourceLanguage) =>
  editingLanguage !== sourceLanguage &&
  [editingLanguage, sourceLanguage].some((language) =>
    hasMissingText(question, language, sourceLanguage)
  )
    ? QUESTION_VIEW.DETAILS_AND_TRANSLATIONS
    : QUESTION_VIEW.DETAILS;

/**
 * Remembers which questions are open. The form keeps this state, because the question
 * editor is not mounted while saving: after a failed save, the same questions are open
 * again. A successful save creates new question IDs and closes all questions.
 */
export default function useQuestionViews({ editingLanguage, sourceLanguage }) {
  const [questionViews, setQuestionViews] = useState({});

  const setQuestionView = useCallback(
    (question, view) =>
      setQuestionViews((views) => ({
        ...views,
        [getQuestionKey(question)]: view,
      })),
    []
  );

  const openQuestions = useCallback(
    (questions) =>
      questions.forEach((question) =>
        setQuestionView(
          question,
          getOpenView(question, editingLanguage, sourceLanguage)
        )
      ),
    [editingLanguage, setQuestionView, sourceLanguage]
  );

  return { questionViews, setQuestionView, openQuestions };
}
