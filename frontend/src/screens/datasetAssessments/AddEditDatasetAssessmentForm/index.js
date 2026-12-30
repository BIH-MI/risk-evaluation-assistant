import React from "react";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import AssessmentQuestionnaire from "components/input/RAQuestionnaire/AssessmentQuestionnaire";
import RAButton from "components/input/RAButton";
import { FieldSourcesProvider } from "components/feedback/FieldHighlight";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import UnsavedChangesGuard from "components/feedback/UnsavedChangesGuard";
import VersionConflictDialog from "components/feedback/VersionConflictDialog";
import { getCategoryName } from "utils/questionnaire";
import AssessmentSetupSection from "./components/AssessmentSetupSection";
import AttributeRiskAssessmentSection from "./components/AttributeRiskAssessmentSection";
import useDatasetAssessmentForm from "./useDatasetAssessmentForm";

/** Create form, edit form and read-only view of a dataset assessment. */
export default function AddEditDatasetAssessmentForm({ isViewMode = false }) {
  const { t } = useTranslation();
  const {
    isLoaded,
    loadError,
    values,
    datasets,
    configurations,
    scoringSystems,
    dataset,
    scoringSystem,
    questionnaire,
    categoriesWithMissingAnswers,
    unratedAttributes,
    previousAssessments,
    language,
    activeCategoryCode,
    isEditMode,
    isReadOnly,
    isSubmitting,
    isSubmitDisabled,
    alerts,
    fieldSources,
    conflictDialog,
    hasUnsavedChanges,
    changeValues,
    changeTables,
    setActiveCategoryCode,
    handleDatasetChange,
    handleConfigurationChange,
    handleScoringSystemChange,
    handleAnswerChange,
    handleSubmit,
  } = useDatasetAssessmentForm({ isViewMode });

  if (!isLoaded) return <FormLoading error={loadError} />;

  return (
    <FieldSourcesProvider value={fieldSources}>
      <RABox
        component="form"
        onSubmit={handleSubmit}
        display="flex"
        flexDirection="column"
        maxWidth="1200px"
        width="100%"
        mx="auto"
        gap={3}
        p={3}
      >
        <RATypography variant="h4" fontWeight="bold" align="center">
          {isViewMode
            ? t("datasetAssessments.form.viewTitle")
            : isEditMode
            ? t("datasetAssessments.form.editTitle")
            : t("datasetAssessments.form.newTitle")}
        </RATypography>

        <AssessmentSetupSection
          datasets={datasets}
          configurations={configurations}
          scoringSystems={scoringSystems}
          values={values}
          onDatasetChange={handleDatasetChange}
          onConfigurationChange={handleConfigurationChange}
          onScoringSystemChange={handleScoringSystemChange}
          onNameChange={(name) => changeValues({ name })}
          onDescriptionChange={(description) => changeValues({ description })}
          isEditMode={isEditMode}
          isReadOnly={isReadOnly}
        />

        <AssessmentQuestionnaire
          questionnaire={questionnaire}
          activeCategoryCode={activeCategoryCode}
          onCategoryChange={setActiveCategoryCode}
          answers={values.answers}
          onAnswerChange={handleAnswerChange}
          language={language}
          emptyText={
            values.configurationId
              ? t("datasetAssessments.form.noQuestionsForPhase")
              : t("datasetAssessments.form.selectConfigPrompt")
          }
          isReadOnly={isReadOnly}
        />

        <AttributeRiskAssessmentSection
          dataset={dataset}
          previousAssessments={previousAssessments}
          tables={values.tables}
          setTables={changeTables}
          scoringSystem={scoringSystem}
          isReadOnly={isReadOnly}
        />

        {!isViewMode && (
          <RABox
            display="flex"
            flexDirection="column"
            alignItems="center"
            mt={3}
          >
            <RAButton
              type="submit"
              variant="contained"
              color="primary"
              sx={{ minWidth: 200 }}
              disabled={isSubmitDisabled}
            >
              {isSubmitting
                ? t("common.saving")
                : isEditMode
                ? t("datasetAssessments.form.updateButton")
                : t("datasetAssessments.form.createButton")}
            </RAButton>
            {categoriesWithMissingAnswers.length > 0 && (
              <RATypography variant="caption" color="error" mt={1}>
                {t("common.requiredAnswersMissing", {
                  categories: categoriesWithMissingAnswers
                    .map((category) => getCategoryName(category, t))
                    .join(", "),
                })}
              </RATypography>
            )}
            {unratedAttributes.length > 0 && (
              <RATypography variant="caption" color="error" mt={1}>
                {t("datasetAssessments.form.ratingsMissing", {
                  attributes: unratedAttributes.join(", "),
                })}
              </RATypography>
            )}
          </RABox>
        )}
      </RABox>

      <VersionConflictDialog
        recordType="datasetAssessment"
        {...conflictDialog}
      />
      <UnsavedChangesGuard hasUnsavedChanges={hasUnsavedChanges} />

      <RAFloatingAlertStack alerts={alerts} />
    </FieldSourcesProvider>
  );
}
