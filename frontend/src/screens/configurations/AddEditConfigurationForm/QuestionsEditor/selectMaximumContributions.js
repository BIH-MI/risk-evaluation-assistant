import { createSelector } from "@reduxjs/toolkit";

import { getQuestionKey } from "./questionTexts";

/**
 * Highest weighted score of a question: weight × highest answer score.
 *
 * Its sum over all answered questions is the denominator with which the backend
 * normalizes a category score (RiskComputationService.calculateMaxPossibleScore). As
 * there, answers with a negative score do not lower it.
 */
const getMaximumScore = ({ weight, options }) =>
  (weight ?? 1) *
  Math.max(0, ...(options || []).map(({ score }) => score ?? 0));

/**
 * Share of the normalized category score that each question can contribute at most, as a
 * map from question keys to fractions. In a category with the maximum weighted scores
 * 30, 15 and 5, for example, the first question can contribute 30 / 50 = 0.6.
 *
 * The shares apply if all questions of the category are answered. High-risk triggers are
 * not part of them, because they replace the classification regardless of the score.
 *
 * A question without a positive score has the share 0. As long as this is true for the
 * whole category, there is no score to contribute to, and the shares are null.
 *
 * All questions read their share from here, so it is calculated only once per change.
 */
export const selectMaximumContributions = createSelector(
  (state) => state.configurations.configDetails?.questions,
  (questions = []) => {
    const categoryScores = new Map();
    questions.forEach((question) => {
      const { categoryCode } = question;
      const previousScore = categoryScores.get(categoryCode) ?? 0;
      categoryScores.set(
        categoryCode,
        previousScore + getMaximumScore(question)
      );
    });

    return new Map(
      questions.map((question) => {
        const categoryScore = categoryScores.get(question.categoryCode);
        const share =
          categoryScore > 0 ? getMaximumScore(question) / categoryScore : null;
        return [getQuestionKey(question), share];
      })
    );
  }
);
