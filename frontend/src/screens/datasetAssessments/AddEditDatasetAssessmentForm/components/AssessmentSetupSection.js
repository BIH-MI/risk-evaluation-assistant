import React from "react";
import { MenuItem } from "@mui/material";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { HighlightedField } from "components/feedback/FieldHighlight";
import RAInput from "components/input/RAInput";
import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";

function AssessmentSetupSection({
  datasets,
  configurations,
  scoringSystems,
  values,
  onDatasetChange,
  onConfigurationChange,
  onScoringSystemChange,
  onNameChange,
  onDescriptionChange,
  isEditMode,
  isReadOnly,
}) {
  const { t } = useTranslation();

  return (
    <RABox display="flex" flexDirection="column" gap={2}>
      <RAInput
        select
        label={t("datasetAssessments.form.datasetLabel")}
        value={values.datasetId}
        onChange={(event) => onDatasetChange(event.target.value)}
        fullWidth
        required
        disabled={isReadOnly || isEditMode}
      >
        {datasets.map((dataset) => (
          <MenuItem key={dataset.id} value={dataset.id}>
            {dataset.name}
          </MenuItem>
        ))}
      </RAInput>

      <RAInput
        select
        label={t("datasetAssessments.form.configurationLabel")}
        value={values.configurationId}
        onChange={(event) => onConfigurationChange(event.target.value)}
        fullWidth
        required
        disabled={isReadOnly || isEditMode}
      >
        {configurations.map((configuration) => (
          <MenuItem key={configuration.id} value={configuration.id}>
            <RABox display="flex" flexDirection="column">
              <RATypography variant="button" fontWeight="medium">
                {configuration.name} v
                {configuration.version || configuration.currentVersion || 1}
              </RATypography>
              {configuration.description && (
                <RATypography variant="caption" color="secondary">
                  {configuration.description}
                </RATypography>
              )}
            </RABox>
          </MenuItem>
        ))}
      </RAInput>

      <RAInput
        select
        label={t("datasetAssessments.form.attributeScoringSystemLabel")}
        value={values.scoringSystemId}
        onChange={(event) => onScoringSystemChange(event.target.value)}
        fullWidth
        required
        disabled={isReadOnly || isEditMode}
      >
        {scoringSystems.map((system) => (
          <MenuItem key={system.id} value={system.id}>
            <RABox display="flex" flexDirection="column">
              <RATypography variant="button" fontWeight="medium">
                {system.name} v{system.versionNumber || system.currentVersion || 1}
              </RATypography>
              {system.description && (
                <RATypography variant="caption" color="secondary">
                  {system.description}
                </RATypography>
              )}
            </RABox>
          </MenuItem>
        ))}
      </RAInput>

      <HighlightedField fieldKey="name">
        <OnBlurRAInput
          label={t("datasetAssessments.form.assessmentNameLabel")}
          value={values.name}
          onCommit={onNameChange}
          fullWidth
          required
          disabled={isReadOnly}
        />
      </HighlightedField>
      <HighlightedField fieldKey="description">
        <OnBlurRAInput
          label={t("datasetAssessments.form.descriptionLabel")}
          value={values.description}
          onCommit={onDescriptionChange}
          fullWidth
          multiline
          minRows={3}
          disabled={isReadOnly}
        />
      </HighlightedField>
    </RABox>
  );
}

export default AssessmentSetupSection;
