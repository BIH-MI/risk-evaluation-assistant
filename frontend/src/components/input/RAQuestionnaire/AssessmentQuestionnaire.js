import React from "react";
import PropTypes from "prop-types";
import { Card } from "@mui/material";
import { useTranslation } from "react-i18next";

import RATypography from "components/display/RATypography";
import RABox from "components/layout/RABox";
import { getCategoryName, localizeQuestion } from "utils/questionnaire";
import CategoryTabs from "./CategoryTabs";
import Questionnaire from "./Questionnaire";

const cardSx = {
  border: 1,
  borderColor: ({ palette }) => palette.light?.main || palette.divider,
  boxShadow: 1,
  borderRadius: 2,
  mb: 4,
  p: 3,
  bgcolor: ({ palette }) =>
    palette.background.card || palette.background.default,
};

/**
 * Questions of an assessment, one risk category at a time. The user switches between
 * several categories with tabs. A single category has a heading instead.
 *
 * @param {Object} questionnaire - See getQuestionnaire.
 * @param {string} activeCategoryCode - Empty until the user has selected a category;
 *   the first one is shown then.
 * @param {string} emptyText - Shown if there is no questionnaire.
 */
export default function AssessmentQuestionnaire({
  questionnaire,
  activeCategoryCode,
  onCategoryChange,
  answers,
  onAnswerChange,
  language,
  emptyText,
  isReadOnly,
}) {
  const { t } = useTranslation();
  const { categories, questionsByCategory } = questionnaire;

  const activeCategory =
    categories.find(({ code }) => code === activeCategoryCode) || categories[0];

  if (!activeCategory) {
    return (
      <Card sx={cardSx}>
        <RABox
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight={400}
        >
          <RATypography variant="body1" align="center" color="text">
            {emptyText}
          </RATypography>
        </RABox>
      </Card>
    );
  }

  const questions = questionsByCategory[activeCategory.code];

  return (
    <Card sx={cardSx}>
      <RABox mb={2}>
        {categories.length > 1 ? (
          <CategoryTabs
            categories={categories}
            activeCode={activeCategory.code}
            onChange={onCategoryChange}
          />
        ) : (
          <RATypography variant="h5" fontWeight="bold" align="center">
            {getCategoryName(activeCategory, t)}
          </RATypography>
        )}
      </RABox>

      {questions.length > 0 ? (
        <Questionnaire
          questions={questions.map((question) =>
            localizeQuestion(question, language)
          )}
          values={answers}
          onChange={onAnswerChange}
          showRowNumbers
          isReadOnly={isReadOnly}
        />
      ) : (
        <RATypography variant="body1" align="center" color="text">
          {t("common.noQuestionsForCategory", {
            name: getCategoryName(activeCategory, t),
          })}
        </RATypography>
      )}
    </Card>
  );
}

AssessmentQuestionnaire.propTypes = {
  questionnaire: PropTypes.shape({
    categories: PropTypes.arrayOf(
      PropTypes.shape({
        code: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
      })
    ).isRequired,
    questionsByCategory: PropTypes.objectOf(PropTypes.array).isRequired,
  }).isRequired,
  activeCategoryCode: PropTypes.string.isRequired,
  onCategoryChange: PropTypes.func.isRequired,
  answers: PropTypes.objectOf(PropTypes.number).isRequired,
  onAnswerChange: PropTypes.func.isRequired,
  language: PropTypes.string.isRequired,
  emptyText: PropTypes.string.isRequired,
  isReadOnly: PropTypes.bool.isRequired,
};
