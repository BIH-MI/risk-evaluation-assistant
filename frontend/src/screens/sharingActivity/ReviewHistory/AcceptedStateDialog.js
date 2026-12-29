import React, { useState } from "react";
import PropTypes from "prop-types";
import TableViewIcon from "@mui/icons-material/TableView";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";

import { fetchAcceptedStateApi } from "api/dataSharingActivities";
import RATypography from "components/display/RATypography";
import UnavailableRecord from "components/display/UnavailableRecord";
import FormLoading from "components/feedback/FormLoading";
import RADialog from "components/feedback/RADialog";
import RAButton from "components/input/RAButton";
import RABox from "components/layout/RABox";
import { useInitialData } from "hooks/editing/useInitialData";
import { buildAcceptedStateReport } from "screens/dataSharingReport/acceptedStateReport";
import { getCategoryDisplayName } from "screens/dataSharingReport/reportDataUtils";
import { exportReportToExcel } from "screens/dataSharingReport/reportExportUtils";
import {
  formatRequirementValue,
  getRequirementRows,
} from "screens/dataSharingReport/reportRequirements";
import { ATTRIBUTE_SCALE_FIELDS } from "utils/AttributeScale";
import { getErrorMessage } from "utils/errors";
import { formatNumber, formatPercentage } from "utils/formatNumber";
import { getReleaseModelLabel } from "utils/releaseModel";

function getRatingText(attribute, t) {
  if (attribute.excluded) return t("report.attributes.excluded");
  if (attribute.directIdentifier) {
    return t("report.attributes.directIdentifier");
  }
  return ATTRIBUTE_SCALE_FIELDS.map(
    (field) =>
      `${t(`report.attributes.${field}`)}: ${formatNumber(attribute[field])}`
  ).join(", ");
}

function getResultRows(result, t) {
  return [
    ...Object.entries(result.categoryBreakdown).map(([code, category]) => ({
      label: getCategoryDisplayName(code, t),
      value: category.categoricalValue,
    })),
    {
      label: t("report.summary.selectedThreshold"),
      value: formatPercentage(result.threshold),
    },
    {
      label: t("report.summary.attackProbability"),
      value: formatPercentage(result.contextRisk?.numericValue),
    },
    ...getRequirementRows(result, t).map((row) => ({
      label: row.label,
      value: formatRequirementValue(row),
    })),
    ...result.incompleteReasons.map((reason) => ({
      label: t("report.incomplete.title"),
      value: t(`report.incomplete.reasons.${reason}`),
    })),
  ];
}

function getAssessmentRows(assessment, t) {
  return [
    { label: t("report.general.name"), value: assessment.assessedRecordName },
    {
      label: t("dataSharingActivities.review.assessment"),
      value: assessment.name,
    },
    {
      label: t("report.general.configuration"),
      value: t("report.general.configurationVersion", {
        name: assessment.configurationName,
        version: assessment.configurationVersion,
      }),
    },
    ...assessment.answers.map(({ question, answer }) => ({
      label: question,
      value: answer,
    })),
    // Only dataset assessments rate attributes.
    ...(assessment.attributes || []).map((attribute) => ({
      label: `${attribute.table} / ${attribute.name}`,
      value: getRatingText(attribute, t),
    })),
  ];
}

function getRecipientRows(
  { recipientAssessment, recipientWithoutAssessment },
  t
) {
  if (recipientAssessment) return getAssessmentRows(recipientAssessment, t);
  if (!recipientWithoutAssessment) return null;

  return [
    { label: t("report.general.name"), value: recipientWithoutAssessment.name },
    {
      label: t("dataSharingActivities.review.assessment"),
      value: t("dataSharingActivities.table.notSpecified"),
    },
  ];
}

/** Section of the recorded state. Without rows, the user may not view the record. */
function StateSection({ title, rows }) {
  return (
    <RABox component="section">
      <RATypography variant="subtitle2" fontWeight="bold">
        {title}
      </RATypography>
      {rows ? (
        rows.map(({ label, value }) => (
          <RATypography
            key={`${label}: ${value}`}
            variant="body2"
            sx={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}
          >
            {label}: <strong>{value || "—"}</strong>
          </RATypography>
        ))
      ) : (
        <UnavailableRecord />
      )}
    </RABox>
  );
}

StateSection.propTypes = {
  title: PropTypes.string.isRequired,
  rows: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.string,
    })
  ),
};

StateSection.defaultProps = {
  rows: null,
};

/** The report page shows only the current state, so the recorded one is exported here. */
function AcceptedStateExport({ state }) {
  const { t, i18n } = useTranslation();
  const [hasFailed, setHasFailed] = useState(false);

  const handleExport = () => {
    try {
      exportReportToExcel({
        ...buildAcceptedStateReport(state),
        t,
        language: i18n.language,
      });
      setHasFailed(false);
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <RABox>
      <RAButton
        variant="outlined"
        size="small"
        startIcon={<TableViewIcon />}
        onClick={handleExport}
      >
        {t("report.downloadExcel")}
      </RAButton>
      {hasFailed && (
        <RATypography variant="body2" color="error" role="alert">
          {t("report.excelError")}
        </RATypography>
      )}
    </RABox>
  );
}

const statePropType = PropTypes.shape({
  name: PropTypes.string,
  description: PropTypes.string,
  releaseModel: PropTypes.string,
  datasetAssessment: PropTypes.object,
  recipientAssessment: PropTypes.object,
  recipientWithoutAssessment: PropTypes.shape({ name: PropTypes.string }),
  result: PropTypes.object.isRequired,
});

AcceptedStateExport.propTypes = {
  state: statePropType.isRequired,
};

function AcceptedState({ state }) {
  const { t } = useTranslation();
  const { datasetAssessment, recipientAssessment, recipientWithoutAssessment } =
    state;
  // A missing assessment is hidden from the user. Null means that there was none.
  const hadRecipient =
    recipientAssessment !== null || Boolean(recipientWithoutAssessment);

  return (
    <RABox display="flex" flexDirection="column" gap={2}>
      <RATypography variant="body2">
        {t("dataSharingActivities.review.acceptedStateInfo")}
      </RATypography>
      <AcceptedStateExport state={state} />
      <StateSection
        title={t("report.general.activityInfo")}
        rows={[
          { label: t("report.general.name"), value: state.name },
          { label: t("report.general.description"), value: state.description },
          {
            label: t("report.releaseModel"),
            value: getReleaseModelLabel(state.releaseModel, t),
          },
        ]}
      />
      <StateSection
        title={t("report.riskAnalysisSummary")}
        rows={getResultRows(state.result, t)}
      />
      <StateSection
        title={t("report.general.datasetInfo")}
        rows={datasetAssessment && getAssessmentRows(datasetAssessment, t)}
      />
      {hadRecipient && (
        <StateSection
          title={t("report.general.recipientInfo")}
          rows={getRecipientRows(state, t)}
        />
      )}
    </RABox>
  );
}

AcceptedState.propTypes = {
  state: statePropType.isRequired,
};

/** Shows what an acceptance was based on, even if the records changed later. */
export default function AcceptedStateDialog({
  activityId,
  reviewEntryId,
  onClose,
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: state, error } = useInitialData(
    (token) => fetchAcceptedStateApi(activityId, reviewEntryId, token),
    user?.access_token
  );

  return (
    <RADialog
      open
      maxWidth="md"
      title={t("dataSharingActivities.review.acceptedState")}
      onClose={onClose}
      onConfirm={onClose}
      cancelText={null}
      confirmText={t("common.close")}
    >
      {state ? (
        <AcceptedState state={state} />
      ) : error ? (
        <RATypography variant="body2" color="error">
          {getErrorMessage(error)}
        </RATypography>
      ) : (
        <FormLoading minHeight={150} />
      )}
    </RADialog>
  );
}

AcceptedStateDialog.propTypes = {
  activityId: PropTypes.number.isRequired,
  reviewEntryId: PropTypes.number.isRequired,
  onClose: PropTypes.func.isRequired,
};
