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

// The percentages are shown with one decimal place, so 100.0 % are 1000 tenths.
const TENTHS_PER_CATEGORY = 1000;

/**
 * Shares of the questions of one category, rounded to tenths of a percent.
 *
 * They are rounded together, because percentages that are rounded one by one can add up to
 * 99.7 %, for example. All shares are first rounded down. The missing tenths then go to the
 * largest remainders, and to the first questions if remainders are equal (largest remainder
 * method).
 */
function getRoundedShares(maximumScores) {
  const categoryScore = maximumScores.reduce((sum, score) => sum + score, 0);
  if (!(categoryScore > 0)) return maximumScores.map(() => null);

  const parts = maximumScores.map((score) => {
    const exactTenths = (score * TENTHS_PER_CATEGORY) / categoryScore;
    const tenths = Math.floor(exactTenths);
    // Rounded, because the last binary digits of equal remainders can differ.
    const remainder = Math.round((exactTenths - tenths) * 1e6);
    return { tenths, remainder };
  });
  const allocatedTenths = parts.reduce((sum, { tenths }) => sum + tenths, 0);

  // Sorting keeps the order of questions with equal remainders.
  [...parts]
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, TENTHS_PER_CATEGORY - allocatedTenths)
    .forEach((part) => {
      part.tenths += 1;
    });

  return parts.map(({ tenths }) => tenths / TENTHS_PER_CATEGORY);
}

/**
 * Share of the normalized category score that each question can contribute at most, as a
 * map from question keys to fractions. In a category with the maximum weighted scores
 * 30, 15 and 5, for example, the first question can contribute 30 / 50 = 0.6.
 *
 * The shares are rounded for the display only. The risk calculation does not use them.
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
    const contributions = new Map();
    const categoryCodes = new Set(
      questions.map(({ categoryCode }) => categoryCode)
    );

    categoryCodes.forEach((code) => {
      const categoryQuestions = questions.filter(
        ({ categoryCode }) => categoryCode === code
      );
      const shares = getRoundedShares(categoryQuestions.map(getMaximumScore));

      categoryQuestions.forEach((question, index) =>
        contributions.set(getQuestionKey(question), shares[index])
      );
    });

    return contributions;
  }
);
