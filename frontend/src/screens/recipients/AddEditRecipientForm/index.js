import React from "react";
import { useTranslation } from "react-i18next";

import OnBlurRAInput from "components/input/RAInput/OnBlurRAInput";
import RAUserAutocomplete from "components/input/RAUserAutocomplete";
import RAButton from "components/input/RAButton";
import RATypography from "components/display/RATypography";
import RABox from "components/layout/RABox";
import {
  FieldSourcesProvider,
  HighlightedField,
} from "components/feedback/FieldHighlight";
import FormLoading from "components/feedback/FormLoading";
import RAFloatingAlertStack from "components/feedback/RAFloatingAlertStack";
import UnsavedChangesGuard from "components/feedback/UnsavedChangesGuard";
import VersionConflictDialog from "components/feedback/VersionConflictDialog";
import useRecipientForm from "./useRecipientForm";

/** Create form, edit form and read-only view of a recipient. */
export default function AddEditRecipientForm({ isViewMode = false }) {
  const { t } = useTranslation();
  const {
    values,
    sharedUsers,
    isLoaded,
    loadError,
    isEditMode,
    isReadOnly,
    isSubmitting,
    alerts,
    fieldSources,
    conflictDialog,
    hasUnsavedChanges,
    handleFieldChange,
    handleSharedUsersChange,
    handleSubmit,
  } = useRecipientForm({ isViewMode });

  if (!isLoaded) return <FormLoading error={loadError} />;

  return (
    <FieldSourcesProvider value={fieldSources}>
      <RABox py={8}>
        <RABox
          component="form"
          onSubmit={handleSubmit}
          sx={{
            maxWidth: 600,
            mx: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <RATypography variant="h5" textAlign="center">
            {isViewMode
              ? t("recipients.form.viewTitle")
              : isEditMode
              ? t("recipients.form.editTitle")
              : t("recipients.form.addTitle")}
          </RATypography>

          <HighlightedField fieldKey="name">
            <OnBlurRAInput
              label={t("recipients.form.organizationLabel")}
              value={values.name}
              onCommit={(value) => handleFieldChange("name", value)}
              required
              fullWidth
              disabled={isReadOnly}
            />
          </HighlightedField>

          <HighlightedField fieldKey="description">
            <OnBlurRAInput
              label={t("recipients.form.descriptionLabel")}
              value={values.description}
              onCommit={(value) => handleFieldChange("description", value)}
              fullWidth
              multiline
              rows={3}
              disabled={isReadOnly}
            />
          </HighlightedField>

          <HighlightedField fieldKey="organizationLink">
            <OnBlurRAInput
              label={t("recipients.form.organizationLinkLabel")}
              value={values.organizationLink}
              onCommit={(value) => handleFieldChange("organizationLink", value)}
              fullWidth
              disabled={isReadOnly}
            />
          </HighlightedField>

          <RAUserAutocomplete
            label={t("recipients.form.sharedWithLabel")}
            value={sharedUsers}
            onChange={handleSharedUsersChange}
            placeholder={t("recipients.form.searchUsersPlaceholder")}
            readOnly={isReadOnly}
          />

          {!isViewMode && (
            <RAButton
              type="submit"
              sx={{ alignSelf: "center", mt: 2 }}
              disabled={isReadOnly}
            >
              {isSubmitting
                ? t("recipients.form.saving")
                : isEditMode
                ? t("recipients.form.saveChanges")
                : t("recipients.form.createRecipient")}
            </RAButton>
          )}
        </RABox>
      </RABox>

      <VersionConflictDialog recordType="recipient" {...conflictDialog} />
      <UnsavedChangesGuard hasUnsavedChanges={hasUnsavedChanges} />

      <RAFloatingAlertStack alerts={alerts} />
    </FieldSourcesProvider>
  );
}
