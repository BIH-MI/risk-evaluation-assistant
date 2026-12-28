import { SUPPORTED_LANGUAGES } from "../languages";

// A text has its own field for the source language of the configuration and a map with
// all other languages.
const TRANSLATION_FIELDS = {
  text: "textTranslations",
  explanation: "explanationTranslations",
};

const withOptions = (question) => [question, ...(question.options || [])];

/** Questions that have not been saved yet have no ID. */
export const getQuestionKey = (question) => question.id || question._tempId;

/** Text of a question or option in one language, or "" if there is none. */
export const readText = (item, field, language, sourceLanguage) =>
  item[TRANSLATION_FIELDS[field]]?.[language] ||
  (language === sourceLanguage && item[field]) ||
  "";

/** Copy of a question or option with a changed text in one language. */
export const writeText = (item, field, language, sourceLanguage, text) => {
  const translationField = TRANSLATION_FIELDS[field];
  const { [language]: previousText, ...translations } =
    item[translationField] || {};

  if (language === sourceLanguage) {
    return { ...item, [field]: text, [translationField]: translations };
  }
  if (text.trim()) translations[language] = text;
  return { ...item, [translationField]: translations };
};

/** Whether a question or one of its options has no text in a language. */
export const hasMissingText = (question, language, sourceLanguage) =>
  withOptions(question).some(
    (item) => !readText(item, "text", language, sourceLanguage).trim()
  );

/**
 * Languages besides the edited one: those that can be entered and those that already
 * have a text, which can include languages that the editor does not offer.
 */
export const getOtherLanguages = (
  question,
  editingLanguage,
  sourceLanguage
) => {
  const translatedLanguages = withOptions(question)
    .flatMap((item) =>
      Object.values(TRANSLATION_FIELDS).flatMap((field) =>
        Object.entries(item[field] || {})
      )
    )
    .filter(([, text]) => text)
    .map(([language]) => language);

  const toOtherLanguages = (languages) =>
    [...new Set(languages)].filter((language) => language !== editingLanguage);

  return {
    available: toOtherLanguages([
      sourceLanguage,
      ...SUPPORTED_LANGUAGES.map(({ code }) => code),
      ...translatedLanguages,
    ]),
    used: toOtherLanguages([sourceLanguage, ...translatedLanguages]),
  };
};
