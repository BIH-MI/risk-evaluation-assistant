import React, { useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import {
  CircularProgress,
  Stack,
  Card,
  MenuItem,
  Box,
  Divider,
  Grid,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import RABox from "../../../components/layout/RABox";
import RATypography from "../../../components/display/RATypography";
import RAButton from "../../../components/input/RAButton";
import FormLoading from "../../../components/feedback/FormLoading";
import RAFloatingAlertStack from "../../../components/feedback/RAFloatingAlertStack";
import SaveAsNewDialog from "../../../components/feedback/SaveAsNewDialog";
import UnsavedChangesGuard from "../../../components/feedback/UnsavedChangesGuard";
import RAInput from "../../../components/input/RAInput";
import { updateConfigurationField } from "../../../store/configurations/configurationSlice";

import RiskBandsEditor from "./RiskBandsEditor";
import QuestionsEditor from "./QuestionsEditor";
import RiskMatrixEditor from "./RiskMatrixEditor";
import ReidentificationEditor from "./ReidentificationEditor";
import MinimumClassSizeField, {
  isMinimumClassSizeValid,
} from "./MinimumClassSizeField";
import OutcomePreview from "./OutcomePreview";
import { hasMissingText } from "./QuestionsEditor/questionTexts";
import useQuestionViews from "./QuestionsEditor/useQuestionViews";
import { SUPPORTED_LANGUAGES } from "./languages";
import useConfigurationEditor from "./useConfigurationEditor";

const WIZARD_STEPS = [
  { code: "IMPACT", label: "Impact", name: "Impact" },
  { code: "CONTROLS", label: "Controls", name: "Controls" },
  { code: "LIKELIHOOD", label: "Likelihood", name: "Likelihood" },
];

export default function AddEditConfigurationForm() {
  const { id: paramId } = useParams();
  const location = useLocation();
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();

  // 1. Safely extract the ID from EITHER the URL param or the location state
  const rawId = paramId || location.state?.configId;
  const configId = rawId ? Number(rawId) : null;

  // 2. Mode Detection
  const isViewRoute = Boolean(
    location.pathname.endsWith("/view") || location.state?.readOnly
  );

  const [currentStep, setCurrentStep] = useState(0);
  // The preferred language of the user is the language of the application.
  const [editingLanguage, setEditingLanguage] = useState(i18n.resolvedLanguage);
  const {
    configuration,
    isLoaded,
    loadError,
    isSaving,
    savingAction,
    conflict,
    clearConflict,
    alert,
    showError,
    clearAlert,
    hasUnsavedChanges,
    saveDraft,
    publish,
    saveAsNew,
  } = useConfigurationEditor(configId, isViewRoute);
  const sourceLanguage = configuration?.defaultLanguage;
  const { questionViews, setQuestionView, openQuestions } = useQuestionViews({
    editingLanguage,
    sourceLanguage,
  });
  const [areMissingTextsMarked, setAreMissingTextsMarked] = useState(false);

  if (!isLoaded) return <FormLoading error={loadError} />;

  // Archived configurations are only kept for the assessments that use them.
  const isViewMode = isViewRoute || configuration.status === "ARCHIVED";
  const isReadOnly = isViewMode || isSaving;

  const hasName = Boolean(configuration.name.trim());
  const classSize = configuration.minimumEquivalenceClassSize;
  const canPublish = hasName && isMinimumClassSizeValid(classSize);
  // A draft can still lack the class size, but it cannot contain an invalid one.
  const canSaveDraft =
    canPublish || (hasName && ["", null].includes(classSize));

  const handleLanguageChange = (language) => {
    setEditingLanguage(language);
    // Texts that were already entered must stay assigned to their language.
    if (!configId && configuration.questions.length === 0) {
      dispatch(
        updateConfigurationField({ field: "defaultLanguage", value: language })
      );
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isReadOnly) saveDraft();
  };

  const handlePublish = (e) => {
    // The browser checks number fields by itself only for the submit button.
    if (!e.currentTarget.form.reportValidity()) return;

    // Missing texts prevent the publication, so their fields must not stay hidden.
    const incompleteQuestions = configuration.questions.filter((question) =>
      hasMissingText(question, sourceLanguage, sourceLanguage)
    );
    const incompleteStep = WIZARD_STEPS.findIndex(({ code }) =>
      incompleteQuestions.some(({ categoryCode }) => categoryCode === code)
    );
    setAreMissingTextsMarked(incompleteStep !== -1);
    if (incompleteStep !== -1) {
      openQuestions(incompleteQuestions);
      setCurrentStep(incompleteStep);
    }
    publish();
  };

  const activeWizardStep = WIZARD_STEPS[currentStep];

  return (
    <RABox
      component="form"
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (
          e.key === "Enter" &&
          e.target.tagName !== "TEXTAREA" &&
          e.target.tagName !== "BUTTON"
        ) {
          e.preventDefault();
        }
      }}
      display="flex"
      flexDirection="column"
      maxWidth="1200px"
      width="100%"
      mx="auto"
      gap={2}
      p={2}
    >
      {/* Dynamic Page Title */}
      <RATypography variant="h4" fontWeight="bold" align="center">
        {isViewMode
          ? t("configurations.editor.viewTitle", "View Configuration")
          : configId
          ? t("configurations.editor.editTitle", "Edit Configuration")
          : t("configurations.editor.createTitle", "Add New Configuration")}
      </RATypography>

      {/* Configuration Core Details */}
      <Grid container spacing={2}>
        <Grid item xs={12} md={8}>
          <RAInput
            label={t("configurations.editor.configName", "Name")}
            fullWidth
            disabled={isReadOnly}
            value={configuration.name || ""}
            onChange={(e) =>
              dispatch(
                updateConfigurationField({
                  field: "name",
                  value: e.target.value,
                })
              )
            }
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RAInput
            select
            label={t("configurations.editor.language")}
            fullWidth
            disabled={isReadOnly}
            value={editingLanguage}
            onChange={(e) => handleLanguageChange(e.target.value)}
            SelectProps={{
              renderValue: (selected) => {
                const l = SUPPORTED_LANGUAGES.find(
                  (lang) => lang.code === selected
                );
                return l ? (
                  <Box display="flex" alignItems="center">
                    <l.Icon
                      style={{
                        width: "20px",
                        marginRight: "8px",
                        borderRadius: "2px",
                      }}
                    />
                    {l.label}
                  </Box>
                ) : (
                  selected
                );
              },
            }}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <MenuItem key={lang.code} value={lang.code}>
                <Box display="flex" alignItems="center">
                  <lang.Icon
                    title={lang.label}
                    style={{
                      width: "20px",
                      marginRight: "8px",
                      borderRadius: "2px",
                    }}
                  />
                  {lang.label} ({lang.code})
                </Box>
              </MenuItem>
            ))}
          </RAInput>
        </Grid>
        <Grid item xs={12}>
          <RAInput
            label={t("configurations.editor.description", "Description")}
            fullWidth
            multiline
            minRows={2}
            disabled={isReadOnly}
            value={configuration.description || ""}
            onChange={(e) =>
              dispatch(
                updateConfigurationField({
                  field: "description",
                  value: e.target.value,
                })
              )
            }
          />
        </Grid>
        <Grid item xs={12}>
          <MinimumClassSizeField
            value={configuration.minimumEquivalenceClassSize}
            isReadOnly={isReadOnly}
            onChange={(value) =>
              dispatch(
                updateConfigurationField({
                  field: "minimumEquivalenceClassSize",
                  value,
                })
              )
            }
          />
        </Grid>
      </Grid>

      {/* Step Wizard Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        justifyContent="center"
        mt={1}
      >
        {WIZARD_STEPS.map((step, idx) => (
          <RAButton
            key={step.code}
            variant={currentStep === idx ? "contained" : "outlined"}
            color={currentStep === idx ? "primary" : "secondary"}
            onClick={() => setCurrentStep(idx)}
            sx={{
              flex: 1,
              fontWeight: currentStep === idx ? "bold" : "normal",
            }}
          >
            {t(
              `configurations.categories.${step.code.toLowerCase()}`,
              step.label
            )}
          </RAButton>
        ))}
      </Stack>

      {/* Active Editor Step Content */}
      <Card
        sx={{
          minHeight: 400,
          border: 1,
          borderColor: ({ palette }) => palette.light?.main || palette.divider,
          boxShadow: 1,
          borderRadius: 2,
          p: 2,
        }}
      >
        {isSaving ? (
          <RABox
            display="flex"
            justifyContent="center"
            alignItems="center"
            minHeight={300}
          >
            {/* Fixed Spinner inside card */}
            <CircularProgress
              size={50}
              thickness={4}
              color="primary"
              disableShrink
            />
          </RABox>
        ) : (
          <RABox>
            <Box display="flex" justifyContent="space-between" mb={2}>
              <RAButton
                variant="outlined"
                color="secondary"
                disabled={currentStep === 0}
                onClick={() => setCurrentStep((p) => p - 1)}
                startIcon={<ArrowBackIcon />}
              >
                {t("common.previous", "Previous")}
              </RAButton>
              <RAButton
                variant="outlined"
                color="primary"
                disabled={currentStep === WIZARD_STEPS.length - 1}
                onClick={() => setCurrentStep((p) => p + 1)}
                endIcon={<ArrowForwardIcon />}
              >
                {t("common.next", "Next")}
              </RAButton>
            </Box>

            <RABox mb={2}>
              <RATypography
                variant="h6"
                fontWeight="bold"
                align="center"
                mb={1}
              >
                {t("configurations.categories.riskBandsFor", {
                  name: t(
                    `configurations.categories.${activeWizardStep.code.toLowerCase()}`,
                    activeWizardStep.name
                  ),
                })}
              </RATypography>
              <RiskBandsEditor
                categoryCode={activeWizardStep.code}
                isReadOnly={isViewMode}
                onError={showError}
              />
            </RABox>

            <Divider sx={{ my: 2 }} />

            <RABox mb={2}>
              <RATypography
                variant="h6"
                fontWeight="bold"
                align="center"
                mb={1}
              >
                {t("configurations.categories.questionsFor", {
                  name: t(
                    `configurations.categories.${activeWizardStep.code.toLowerCase()}`,
                    activeWizardStep.name
                  ),
                })}
              </RATypography>
              <QuestionsEditor
                categoryCode={activeWizardStep.code}
                editingLanguage={editingLanguage}
                questionViews={questionViews}
                areMissingTextsMarked={areMissingTextsMarked}
                isReadOnly={isViewMode}
                onViewChange={setQuestionView}
                onOpenQuestions={openQuestions}
              />
            </RABox>

            {/* Step 1: Re-identification Thresholds */}
            {activeWizardStep.code === "IMPACT" && (
              <>
                <Divider sx={{ my: 2 }} />
                <RABox
                  mt={2}
                  p={2}
                  sx={{ bgcolor: ({ palette }) => palette.background.default }}
                >
                  <RATypography
                    variant="h6"
                    fontWeight="bold"
                    align="center"
                    mb={1}
                  >
                    {t(
                      "configurations.reidThresholds.title",
                      "Re-identification Risk Thresholds"
                    )}
                  </RATypography>
                  <ReidentificationEditor isReadOnly={isViewMode} />
                </RABox>
              </>
            )}

            {/* Step 3: Context Risk Matrix */}
            {activeWizardStep.code === "LIKELIHOOD" && (
              <>
                <Divider sx={{ my: 2 }} />
                <RABox
                  mt={2}
                  p={2}
                  sx={{ bgcolor: ({ palette }) => palette.background.default }}
                >
                  <RATypography
                    variant="h6"
                    fontWeight="bold"
                    align="center"
                    mb={1}
                  >
                    {t(
                      "configurations.riskMatrix.title",
                      "Context Risk Matrix"
                    )}
                  </RATypography>
                  <RiskMatrixEditor isReadOnly={isViewMode} />
                </RABox>
              </>
            )}
          </RABox>
        )}
      </Card>

      <OutcomePreview isReadOnly={isViewMode} />

      {/* Form Action Buttons */}
      {!isViewMode && (
        <RABox display="flex" justifyContent="center" flexWrap="wrap" gap={2}>
          <RAButton
            type="submit"
            variant="contained"
            color="primary"
            sx={{ minWidth: 200 }}
            disabled={isSaving || !canSaveDraft}
          >
            {savingAction === "draft"
              ? t("common.saving")
              : t("configurations.editor.saveDraft")}
          </RAButton>
          {configuration.status === "DRAFT" && (
            <RAButton
              variant="contained"
              color="success"
              sx={{ minWidth: 200, color: "white" }}
              disabled={isSaving || !canPublish}
              onClick={handlePublish}
            >
              {savingAction === "publish"
                ? t("common.saving")
                : t("configurations.editor.publish")}
            </RAButton>
          )}
        </RABox>
      )}

      {conflict && (
        <SaveAsNewDialog
          recordType="configuration"
          conflict={conflict}
          name={configuration.name}
          isSaving={isSaving}
          onSave={saveAsNew}
          onClose={clearConflict}
        />
      )}
      <UnsavedChangesGuard hasUnsavedChanges={hasUnsavedChanges} />

      <RAFloatingAlertStack
        alerts={[{ id: alert.color, ...alert, onClose: clearAlert }]}
      />
    </RABox>
  );
}
