/**
 * Questions and answers of the assessment forms.
 *
 * The answers of a form are the IDs of the selected options by question ID.
 */

/**
 * Returns the part of a configuration that one kind of assessment answers.
 *
 * The recipient forms show the controls first. The order of the other categories and
 * of all questions comes from the configuration, which itself is not changed.
 *
 * @param {?Object} configuration
 * @param {string} phase - "DATASET_ASSESSMENT" or "RECIPIENT_ASSESSMENT".
 * @returns {{categories: Object[], questions: Object[], questionsByCategory: Object}}
 */
export function getQuestionnaire(configuration, phase) {
  const phaseCategories = (configuration?.categories || []).filter(
    ({ assessmentPhase }) => assessmentPhase === phase
  );
  const isControls = ({ code }) => code === "CONTROLS";
  const categories = [
    ...phaseCategories.filter(isControls),
    ...phaseCategories.filter((category) => !isControls(category)),
  ];
  const questionsByCategory = Object.fromEntries(
    categories.map(({ code }) => [
      code,
      configuration.questions
        .filter(({ categoryCode }) => categoryCode === code)
        .map((question) => ({
          ...question,
          // As in the risk calculation, conditional questions may be unanswered.
          isRequired:
            (question.isRequired ?? question.required ?? true) &&
            !question.dependsOnOptionCode?.trim(),
        })),
    ])
  );

  return {
    categories,
    questions: Object.values(questionsByCategory).flat(),
    questionsByCategory,
  };
}

/** The name in a configuration has no translations, so it is translated by its code. */
export const getCategoryName = ({ code, name }, t) =>
  t(`configurations.categories.${code.toLowerCase()}`, name);

export function localizeQuestion(question, language) {
  return {
    ...question,
    text: question.textTranslations?.[language] || question.text,
    explanation:
      question.explanationTranslations?.[language] || question.explanation,
    options: question.options.map((option) => ({
      ...option,
      text: option.textTranslations?.[language] || option.text,
    })),
  };
}

/** Returns the categories that still have unanswered required questions. */
export function getCategoriesWithMissingAnswers(questionnaire, answers) {
  const { categories, questionsByCategory } = questionnaire;
  return categories.filter(({ code }) =>
    questionsByCategory[code].some(
      ({ id, isRequired }) => isRequired && !answers[id]
    )
  );
}

/** Keep only selections that still belong to the same question in this version. */
export function getSavedAnswers({ answers, configuration }) {
  const questionByOption = new Map(
    configuration.questions.flatMap(({ id, options }) =>
      options.map((option) => [option.id, id])
    )
  );
  return Object.fromEntries(
    answers
      .filter(
        ({ questionId, selectedOptionId }) =>
          questionByOption.get(selectedOptionId) === questionId
      )
      .map(({ questionId, selectedOptionId }) => [questionId, selectedOptionId])
  );
}

export function buildAnswerPayload(answers) {
  return Object.entries(answers).map(([questionId, selectedOptionId]) => ({
    questionId: Number(questionId),
    selectedOptionId,
  }));
}

export const answerKey = (questionId) => `answer:${questionId}`;

/** Lists the answers for the comparison with a newer version, see compareVersions. */
export function describeAnswers(answers, questions, language) {
  return questions
    .map((question) => localizeQuestion(question, language))
    .map(({ id, text, options }) => ({
      key: answerKey(id),
      type: "question",
      label: text,
      value: answers[id],
      text: options.find((option) => option.id === answers[id])?.text || "",
    }));
}

export function mergeAnswers(savedAnswers, ownAnswers, keepOwn) {
  const ownEntries = Object.entries(ownAnswers).filter(([questionId]) =>
    keepOwn.has(answerKey(questionId))
  );
  return { ...savedAnswers, ...Object.fromEntries(ownEntries) };
}
