import React from "react";
import PropTypes from "prop-types";
import { useAuth } from "react-oidc-context";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Divider } from "@mui/material";

import {
  fetchAttributeScoringSystemApi,
  fetchAttributeScoringSystemsApi,
} from "api/attributeScoringSystems";
import FormLoading from "components/feedback/FormLoading";
import RABox from "components/layout/RABox";
import RAButton from "components/input/RAButton";
import RATypography from "components/display/RATypography";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import SaveAsNewDialog from "components/feedback/SaveAsNewDialog";
import UnsavedChangesGuard from "components/feedback/UnsavedChangesGuard";
import { useInitialData } from "hooks/editing/useInitialData";

import { ATTRIBUTE_DIMENSIONS } from "./attributeScoringSystemConstants";
import ScoreOptionsSection from "./components/ScoreOptionsSection";
import ScoringSystemDetailsSection from "./components/ScoringSystemDetailsSection";
import ThresholdsSection from "./components/ThresholdsSection";
import useAttributeScoringSystemForm from "./useAttributeScoringSystemForm";

function AttributeScoringSystemForm({ scoringSystem, systems }) {
  const { t } = useTranslation();
  const formController = useAttributeScoringSystemForm({
    scoringSystem,
    systems,
  });

  return (
    <RABox
      component="form"
      onSubmit={formController.handleSubmit}
      onKeyDown={formController.handleFormKeyDown}
      display="flex"
      flexDirection="column"
      maxWidth="800px"
      width="100%"
      mx="auto"
      gap={2}
      p={2}
    >
      <RATypography variant="h4" fontWeight="bold" align="center">
        {scoringSystem
          ? t("attributeScoringSystems.form.editTitle")
          : t("attributeScoringSystems.form.createTitle")}
      </RATypography>

      <RABox display="flex" flexDirection="column" gap={2}>
        <ScoringSystemDetailsSection
          form={formController.form}
          errors={formController.validationErrors.fields}
          showErrors={formController.showErrors}
          onChange={formController.updateField}
        />

        <Divider />

        <ThresholdsSection
          form={formController.form}
          errors={formController.validationErrors.thresholds}
          showErrors={formController.showErrors}
          ranges={formController.ranges}
          onChange={formController.updateField}
        />

        <Divider />

        <ScoreOptionsSection
          dimensions={ATTRIBUTE_DIMENSIONS}
          scoreOptions={formController.form.scoreOptions}
          dimensionRanges={formController.dimensionRanges}
          validationErrors={formController.validationErrors.options}
          showErrors={formController.showErrors}
          onAdd={formController.addScoreOption}
          onUpdate={formController.updateScoreOption}
          onUpdateValue={formController.updateScoreOptionValue}
          onRemove={formController.removeScoreOption}
          dimensionErrors={formController.validationErrors.dimensionErrors}
        />
      </RABox>

      <RABox display="flex" justifyContent="center" mt={2}>
        <RAButton
          type="submit"
          variant="contained"
          color="primary"
          disabled={formController.saving}
          sx={{ minWidth: 200 }}
        >
          {formController.saving
            ? t("common.saving")
            : scoringSystem
            ? t("attributeScoringSystems.form.updateButton")
            : t("attributeScoringSystems.form.createButton")}
        </RAButton>
      </RABox>

      {formController.conflict && (
        <SaveAsNewDialog
          recordType="scoringSystem"
          conflict={formController.conflict}
          name={formController.form.name}
          isSaving={formController.saving}
          onSave={formController.saveAsNew}
          onClose={formController.clearConflict}
        />
      )}
      <UnsavedChangesGuard
        hasUnsavedChanges={formController.hasUnsavedChanges}
      />

      <RAFloatingAlertStack
        alerts={[
          {
            id: "errorMessage",
            color: "error",
            message: formController.errorMessage,
            onClose: formController.clearError,
          },
        ]}
      />
    </RABox>
  );
}

AttributeScoringSystemForm.propTypes = {
  /** Saved scoring system, or null for a new one. */
  scoringSystem: PropTypes.object,
  systems: PropTypes.arrayOf(PropTypes.object).isRequired,
};

AttributeScoringSystemForm.defaultProps = {
  scoringSystem: null,
};

export default function AddEditAttributeScoringSystem() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data, error } = useInitialData(async (token) => {
    const [systems, scoringSystem] = await Promise.all([
      fetchAttributeScoringSystemsApi(token),
      id ? fetchAttributeScoringSystemApi(id, token) : null,
    ]);
    return { systems, scoringSystem };
  }, user?.access_token);

  if (!data) return <FormLoading error={error} />;

  return (
    <AttributeScoringSystemForm
      scoringSystem={data.scoringSystem}
      systems={data.systems}
    />
  );
}
