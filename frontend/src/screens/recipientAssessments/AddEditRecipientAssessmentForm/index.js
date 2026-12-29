import React from "react";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RAButton from "components/input/RAButton";
import RATypography from "components/display/RATypography";
import AssessmentQuestionnaire from "components/input/RAQuestionnaire/AssessmentQuestionnaire";
import { FieldSourcesProvider } from "components/feedback/FieldHighlight";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import UnsavedChangesGuard from "components/feedback/UnsavedChangesGuard";
import VersionConflictDialog from "components/feedback/VersionConflictDialog";
import { getCategoryName } from "utils/questionnaire";
import AssessmentDetailsSection from "./components/AssessmentDetailsSection";
import useRecipientAssessmentForm from "./useRecipientAssessmentForm";

/** Create form, edit form and read-only view of a recipient assessment. */
export default function AddEditRecipientAssessmentForm({ isViewMode = false }) {
  const { t } = useTranslation();
  const {
    isLoaded,
    loadError,
    values,
    recipients,
    configurations,
    questionnaire,
    categoriesWithMissingAnswers,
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
    setActiveCategoryCode,
    handleRecipientChange,
    handleConfigurationChange,
    handleAnswerChange,
    handleSubmit,
  } = useRecipientAssessmentForm({ isViewMode });

  if (!isLoaded) return <FormLoading error={loadError} />;

  return (
    <FieldSourcesProvider value={fieldSources}>
      <RABox
        component="form"
        onSubmit={handleSubmit}
        display="flex"
        flexDirection="column"
        gap={3}
        p={3}
        maxWidth="1200px"
        width="100%"
        mx="auto"
      >
        <RATypography variant="h4" fontWeight="bold" align="center">
          {isViewMode
            ? t("recipientAssessments.form.viewTitle")
            : isEditMode
            ? t("recipientAssessments.form.editTitle")
            : t("recipientAssessments.form.newTitle")}
        </RATypography>

        <AssessmentDetailsSection
          recipientId={values.recipientId}
          configurationId={values.configurationId}
          name={values.name}
          description={values.description}
          recipients={recipients}
          configurationOptions={configurations}
          isEditMode={isEditMode}
          isReadOnly={isReadOnly}
          onRecipientChange={handleRecipientChange}
          onConfigurationChange={handleConfigurationChange}
          onNameChange={(name) => changeValues({ name })}
          onDescriptionChange={(description) => changeValues({ description })}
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
              ? t("recipientAssessments.form.noQuestionsForPhase")
              : t("recipientAssessments.form.selectConfigPrompt")
          }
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
                ? t("recipientAssessments.form.updateButton")
                : t("recipientAssessments.form.createButton")}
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
          </RABox>
        )}
      </RABox>

      <VersionConflictDialog
        recordType="recipientAssessment"
        {...conflictDialog}
      />
      <UnsavedChangesGuard hasUnsavedChanges={hasUnsavedChanges} />

      <RAFloatingAlertStack alerts={alerts} />
    </FieldSourcesProvider>
  );
}
