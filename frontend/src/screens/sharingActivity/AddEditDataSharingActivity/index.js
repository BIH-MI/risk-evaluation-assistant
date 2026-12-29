import React from "react";
import { Checkbox, FormControlLabel } from "@mui/material";
import { useTranslation } from "react-i18next";

import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import DatasetTablesAssessment from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment";
import LabeledAvatar from "components/display/Tables/DataTable/CustomDataTableComponents/LabeledAvatar";
import UnavailableRecord from "components/display/UnavailableRecord";
import {
  FieldSourcesProvider,
  HighlightedField,
} from "components/feedback/FieldHighlight";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import UnsavedChangesGuard from "components/feedback/UnsavedChangesGuard";
import VersionConflictDialog from "components/feedback/VersionConflictDialog";
import RAButton from "components/input/RAButton";
import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";
import RASelect from "components/input/RASelect";
import RAUserAutocomplete from "components/input/RAUserAutocomplete";
import ReviewHistory from "screens/sharingActivity/ReviewHistory";
import {
  RELEASE_MODEL_ICONS,
  getReleaseModelDescription,
  getReleaseModelLabel,
} from "utils/releaseModel";
import { findById } from "./dataSharingActivityFormUtils";
import ReviewStatusField from "./ReviewStatusField";
import { useDataSharingActivityForm } from "./useDataSharingActivityForm";

const selectSx = {
  "& .MuiOutlinedInput-root": { height: 56 },
  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    height: "100%",
  },
};

/** A selected record that the user may not view is listed without its name. */
function buildRecordOptions(records, variant, selectedId) {
  const options = records.map(({ id, name }) => ({
    value: id,
    label: <LabeledAvatar value={name} variant={variant} />,
  }));
  const isUnavailable = selectedId && !findById(records, selectedId);

  return isUnavailable
    ? [...options, { value: selectedId, label: <UnavailableRecord /> }]
    : options;
}

/**
 * Create form, edit form and read-only view of a data sharing activity. The view has the
 * same fields as the edit form. Its values keep their normal colors, so the fields are
 * read-only instead of disabled.
 *
 * An activity combines a release model, a dataset assessment, and a recipient
 * assessment, which is optional for public and semi-public releases. It can override
 * the attribute scores of the dataset assessment.
 */
export default function AddEditDataSharingActivity({ isViewMode = false }) {
  const { t } = useTranslation();
  const {
    isLoaded,
    loadError,
    activity,
    values,
    sharedUsers,
    sources,
    datasetAssessment,
    attributeEvidenceById,
    originalScores,
    isRecipientRequired,
    isRecipientAssessmentRequired,
    hasConfigurationMismatch,
    acceptanceProblem,
    isEditMode,
    isReadOnly,
    isSubmitting,
    isSubmitDisabled,
    alerts,
    fieldSources,
    conflictDialog,
    hasUnsavedChanges,
    changeValues,
    handleSharedUsersChange,
    handleRecipientChange,
    handleDatasetChange,
    handleDatasetAssessmentChange,
    handleOverrideChange,
    changeTables,
    handleSubmit,
  } = useDataSharingActivityForm({ isViewMode });

  if (!isLoaded) return <FormLoading error={loadError} />;

  const recipientOptions = buildRecordOptions(
    sources.recipients,
    "recipient",
    values.recipientId
  );
  if (values.releaseModel && !isRecipientRequired) {
    recipientOptions.unshift({
      value: "",
      label: t("dataSharingActivities.form.noRecipient"),
    });
  }

  const recipientAssessmentOptions = buildRecordOptions(
    sources.recipientAssessments.filter(
      ({ recipientId }) => recipientId === values.recipientId
    ),
    "recipientAssessment",
    values.recipientAssessmentId
  );
  if (!isRecipientAssessmentRequired) {
    recipientAssessmentOptions.unshift({
      value: "",
      label: t("dataSharingActivities.form.noRecipientAssessment"),
    });
  }

  const unavailableText = isViewMode
    ? t("common.unavailableRecord.explanation")
    : `${t("common.unavailableRecord.explanation")} ${t(
        "dataSharingActivities.form.replaceUnavailable"
      )}`;
  const isDatasetAvailable = Boolean(
    findById(sources.datasets, values.datasetId)
  );
  const isRecipientAvailable = Boolean(
    findById(sources.recipients, values.recipientId)
  );

  return (
    <FieldSourcesProvider value={fieldSources}>
      <RABox
        py={8}
        component="form"
        onSubmit={handleSubmit}
        sx={{
          width: "100%",
          maxWidth: "80%",
          mx: "auto",
          gap: 3,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <RATypography variant="h5" textAlign="center">
          {isViewMode
            ? t("dataSharingActivities.form.viewTitle")
            : isEditMode
            ? t("dataSharingActivities.form.editTitle")
            : t("dataSharingActivities.form.createTitle")}
        </RATypography>

        <HighlightedField fieldKey="name">
          <OnBlurRAInput
            label={t("dataSharingActivities.form.activityNameLabel")}
            value={values.name}
            onCommit={(name) => changeValues({ name })}
            fullWidth
            required
            disabled={isReadOnly}
          />
        </HighlightedField>

        {activity && (
          <HighlightedField fieldKey="reviewStatus">
            <ReviewStatusField
              activity={activity}
              value={values.reviewStatus}
              acceptanceProblem={acceptanceProblem}
              onChange={(reviewStatus) => changeValues({ reviewStatus })}
              readOnly={isReadOnly}
            />
          </HighlightedField>
        )}

        <HighlightedField fieldKey="description">
          <OnBlurRAInput
            label={t("dataSharingActivities.form.descriptionLabel")}
            value={values.description}
            onCommit={(description) => changeValues({ description })}
            fullWidth
            multiline
            rows={3}
            disabled={isReadOnly}
          />
        </HighlightedField>

        <RAUserAutocomplete
          label={t("dataSharingActivities.form.sharedUsersLabel")}
          value={sharedUsers}
          onChange={handleSharedUsersChange}
          placeholder={t("dataSharingActivities.form.searchUsersPlaceholder")}
          readOnly={isReadOnly}
        />

        <HighlightedField fieldKey="releaseModel">
          <RASelect
            label={t("dataSharingActivities.form.releaseModelLabel")}
            value={values.releaseModel}
            onChange={(event) =>
              changeValues({ releaseModel: event.target.value })
            }
            options={Object.entries(RELEASE_MODEL_ICONS).map(
              ([value, src]) => ({
                value,
                label: (
                  <LabeledAvatar
                    value={getReleaseModelLabel(value, t)}
                    src={src}
                    shape="square"
                  />
                ),
              })
            )}
            helperText={getReleaseModelDescription(values.releaseModel, t)}
            required
            fullWidth
            sx={selectSx}
            readOnly={isReadOnly}
          />
        </HighlightedField>

        <HighlightedField fieldKey="recipient">
          <RASelect
            label={t("dataSharingActivities.form.recipientLabel")}
            value={values.recipientId}
            onChange={(event) => handleRecipientChange(event.target.value)}
            options={recipientOptions}
            helperText={
              values.recipientId && !isRecipientAvailable ? unavailableText : ""
            }
            required={isRecipientRequired}
            fullWidth
            sx={selectSx}
            readOnly={isReadOnly}
          />
        </HighlightedField>

        <HighlightedField fieldKey="recipientAssessment">
          <RASelect
            label={t("dataSharingActivities.form.recipientAssessmentLabel")}
            value={values.recipientAssessmentId}
            onChange={(event) =>
              changeValues({ recipientAssessmentId: event.target.value })
            }
            options={recipientAssessmentOptions}
            error={hasConfigurationMismatch}
            helperText={
              hasConfigurationMismatch
                ? t("dataSharingActivities.form.configurationMismatch")
                : ""
            }
            required={isRecipientAssessmentRequired}
            fullWidth
            readOnly={isReadOnly}
            disabled={!isViewMode && !isRecipientAvailable}
            sx={selectSx}
          />
        </HighlightedField>

        <HighlightedField fieldKey="dataset">
          <RASelect
            label={t("dataSharingActivities.form.datasetLabel")}
            value={values.datasetId}
            onChange={(event) => handleDatasetChange(event.target.value)}
            options={buildRecordOptions(
              sources.datasets,
              "dataset",
              values.datasetId
            )}
            helperText={
              values.datasetId && !isDatasetAvailable ? unavailableText : ""
            }
            required
            fullWidth
            sx={selectSx}
            readOnly={isReadOnly}
          />
        </HighlightedField>

        <HighlightedField fieldKey="datasetAssessment">
          <RASelect
            label={t("dataSharingActivities.form.datasetAssessmentLabel")}
            value={values.datasetAssessmentId}
            onChange={(event) =>
              handleDatasetAssessmentChange(event.target.value)
            }
            options={buildRecordOptions(
              sources.datasetAssessments.filter(
                ({ datasetId }) => datasetId === values.datasetId
              ),
              "datasetAssessment",
              values.datasetAssessmentId
            )}
            required
            fullWidth
            readOnly={isReadOnly}
            disabled={!isViewMode && !isDatasetAvailable}
            sx={selectSx}
          />
        </HighlightedField>

        {datasetAssessment && (
          <HighlightedField fieldKey="overriddenScores" sx={{ my: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={Boolean(values.tables)}
                  onChange={(event) =>
                    handleOverrideChange(event.target.checked)
                  }
                  disabled={isReadOnly}
                />
              }
              label={t("dataSharingActivities.form.overrideTablesLabel")}
            />
          </HighlightedField>
        )}

        {values.tables && (
          <RABox>
            <RATypography variant="h6" align="center" mt={2}>
              {t("dataSharingActivities.form.datasetTablesAssessment")}
            </RATypography>

            <DatasetTablesAssessment
              tables={values.tables}
              setTables={changeTables}
              isReadOnly={isReadOnly}
              scoringSystem={datasetAssessment.attributeScoringSystem}
              attributeEvidenceById={attributeEvidenceById}
              originalAssessmentValuesByAttributeId={originalScores}
            />
          </RABox>
        )}

        {isViewMode ? (
          <ReviewHistory
            activityId={activity.id}
            entries={activity.reviewHistory}
          />
        ) : (
          <RAButton
            type="submit"
            sx={{ alignSelf: "center", mt: 2 }}
            disabled={isSubmitDisabled}
          >
            {isSubmitting
              ? t("common.saving")
              : isEditMode
              ? t("dataSharingActivities.form.updateButton")
              : t("dataSharingActivities.form.createButton")}
          </RAButton>
        )}
      </RABox>

      <VersionConflictDialog recordType="activity" {...conflictDialog} />
      <UnsavedChangesGuard hasUnsavedChanges={hasUnsavedChanges} />

      <RAFloatingAlertStack alerts={alerts} />
    </FieldSourcesProvider>
  );
}
