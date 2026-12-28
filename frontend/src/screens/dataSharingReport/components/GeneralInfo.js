import PropTypes from "prop-types";
import { Grid } from "@mui/material";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import UnavailableRecord from "components/display/UnavailableRecord";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import { formatDate } from "utils/formatDate";
import {
  formatConfigurationLabel,
  formatScoringSystemLabel,
  isRecipientDocumentationOnly,
  isRecipientMissingByDesign,
  isRecipientUnassessed,
} from "../reportDataUtils";

/**
 * The label names the version that was used and the framework it is based on,
 * while the link opens the current version.
 */
function buildConfigurationItem({ configuration, t }) {
  const { frameworkName, frameworkEdition, origin } =
    configuration?.provenance || {};

  return {
    key: "configuration",
    label: t("report.general.configuration", "Configuration"),
    value: formatConfigurationLabel(configuration, t),
    linkTo: configuration ? `/configuration/${configuration.id}/view` : "",
    description: [
      frameworkName,
      frameworkEdition,
      origin && t(`configurations.provenance.origins.${origin}`),
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

function buildDatasetInfoItems({
  datasetAssessment,
  datasetConfiguration,
  attributeScoringSystem,
  t,
  language,
}) {
  return [
    {
      key: "dataset-name",
      label: t("report.general.name", "Name"),
      value: datasetAssessment?.datasetName,
    },
    {
      key: "dataset-description",
      label: t("report.general.description", "Description"),
      value: datasetAssessment?.description,
    },
    {
      key: "dataset-assessment-date",
      label: t("report.general.assessmentDate"),
      value: formatDate(datasetAssessment?.creationDate, language),
    },
    buildConfigurationItem({ configuration: datasetConfiguration, t }),
    {
      key: "attribute-scoring-system",
      label: t("report.general.attributeScoringSystem", "Scoring System"),
      value: formatScoringSystemLabel(attributeScoringSystem),
    },
  ];
}

function buildRecipientInfoItems({
  activity,
  recipientAssessment,
  recipientConfiguration,
  t,
  language,
}) {
  const nameItem = {
    key: "recipient-name",
    label: t("report.general.name", "Name"),
    value: activity.recipientName,
    description: isRecipientDocumentationOnly(activity)
      ? t("report.general.recipientNotUsed")
      : "",
  };

  if (isRecipientUnassessed(activity)) {
    return [
      nameItem,
      {
        key: "recipient-assessment",
        label: t("dataSharingActivities.form.recipientAssessmentLabel"),
        value: t("dataSharingActivities.table.notSpecified"),
      },
    ];
  }

  return [
    nameItem,
    {
      key: "recipient-description",
      label: t("report.general.description", "Description"),
      value: recipientAssessment?.description,
    },
    {
      key: "recipient-assessment-date",
      label: t("report.general.assessmentDate"),
      value: formatDate(recipientAssessment?.creationDate, language),
    },
    buildConfigurationItem({ configuration: recipientConfiguration, t }),
  ];
}

/** Takes the place of the details of a record that the user may not view. */
const buildUnavailableItems = (t) => [
  {
    key: "unavailable",
    label: t("report.general.name", "Name"),
    value: <UnavailableRecord />,
    description: t("common.unavailableRecord.explanation"),
  },
];

/** Shown if no recipient is selected; public and semi-public releases do not need one. */
const buildMissingRecipientItems = (t) => [
  {
    key: "recipient-not-required",
    label: t("report.general.name", "Name"),
    value: t("report.general.recipientNotRequired"),
  },
];

function InfoItem({ label, value, linkTo, description }) {
  return (
    <RABox>
      <RATypography variant="subtitle2" fontWeight="bold">
        {label}
      </RATypography>
      <RATypography
        variant="body2"
        component="div"
        sx={{ display: "flex", alignItems: "center" }}
      >
        {linkTo ? (
          <Link
            to={linkTo}
            style={{ textDecoration: "underline", color: "inherit" }}
          >
            {value}
          </Link>
        ) : (
          value || "—"
        )}
      </RATypography>
      {description && (
        <RATypography variant="caption" component="div" color="text">
          {description}
        </RATypography>
      )}
    </RABox>
  );
}

InfoItem.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.node,
  linkTo: PropTypes.string,
  description: PropTypes.string,
};

InfoItem.defaultProps = {
  value: "",
  linkTo: "",
  description: "",
};

function InfoCard({ title, items }) {
  return (
    <RABox
      elevation={0}
      sx={{
        p: 3,
        height: "100%",
        border: ({ palette }) => `1px solid ${palette.light.main}`,
        borderRadius: 2,
        bgcolor: ({ palette }) =>
          palette.background.card || palette.background.default,
      }}
    >
      <RATypography variant="h5" fontWeight="bold" textAlign="center" mb={2}>
        {title}
      </RATypography>
      <RABox display="flex" flexDirection="column" gap={1.5}>
        {items.map(({ key, ...item }) => (
          <InfoItem key={key} {...item} />
        ))}
      </RABox>
    </RABox>
  );
}

InfoCard.propTypes = {
  title: PropTypes.string.isRequired,
  items: PropTypes.arrayOf(PropTypes.object).isRequired,
};

/** Report section with the dataset and the recipient of an activity. */
export default function GeneralInfo({
  activity,
  datasetAssessment,
  recipientAssessment,
  datasetConfiguration,
  recipientConfiguration,
  attributeScoringSystem,
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  const getDatasetItems = () => {
    if (activity.datasetAssessmentId && !activity.datasetAvailable) {
      return buildUnavailableItems(t);
    }
    return buildDatasetInfoItems({
      datasetAssessment,
      datasetConfiguration,
      attributeScoringSystem,
      t,
      language,
    });
  };

  const getRecipientItems = () => {
    if (activity.recipientId && !activity.recipientAvailable) {
      return buildUnavailableItems(t);
    }
    if (isRecipientMissingByDesign(activity)) {
      return buildMissingRecipientItems(t);
    }
    return buildRecipientInfoItems({
      activity,
      recipientAssessment,
      recipientConfiguration,
      t,
      language,
    });
  };

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <InfoCard
          title={t("report.general.datasetInfo", "Dataset Information")}
          items={getDatasetItems()}
        />
      </Grid>
      <Grid item xs={12} md={6}>
        <InfoCard
          title={t("report.general.recipientInfo", "Recipient Information")}
          items={getRecipientItems()}
        />
      </Grid>
    </Grid>
  );
}

GeneralInfo.propTypes = {
  activity: PropTypes.shape({
    releaseModel: PropTypes.string,
    datasetAssessmentId: PropTypes.number,
    datasetAvailable: PropTypes.bool,
    recipientId: PropTypes.number,
    recipientName: PropTypes.string,
    recipientAssessmentId: PropTypes.number,
    recipientAvailable: PropTypes.bool,
  }).isRequired,
  datasetAssessment: PropTypes.object,
  recipientAssessment: PropTypes.object,
  datasetConfiguration: PropTypes.object,
  recipientConfiguration: PropTypes.object,
  attributeScoringSystem: PropTypes.object.isRequired,
};

GeneralInfo.defaultProps = {
  datasetAssessment: null,
  recipientAssessment: null,
  datasetConfiguration: null,
  recipientConfiguration: null,
};
