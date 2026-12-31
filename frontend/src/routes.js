/**
 * Pages of REA and entries of the sidebar.
 *
 * The `type` decides how the sidebar shows an entry: "collapse" as a link, "title" as a
 * heading, and "divider" as a line. Entries with another type or without one are pages
 * that do not appear in the sidebar.
 *
 * - `key`: unique name of the entry
 * - `name`: translation key of the link and of the page title in the navigation bar
 * - `title`: translation key of a heading
 * - `icon`: icon of the link
 * - `route`: address of the page
 * - `component`: content of the page
 * - `href`: address of an external page, instead of `route`
 * - `adminOnly`: true if only administrators can open the page
 * - `isRecordForm`: true if the page starts again for every address, for example that of
 *   another record. Forms load their record only once, so they and the report need it.
 *   The configuration editor changes to another record by itself.
 */

import Icon from "@mui/material/Icon";

import Datasets from "screens/datasets";
import AddDatasetForm from "screens/datasets/AddDatasetForm";
import EditDatasetForm from "screens/datasets/EditDatasetForm";
import DatasetAssessments from "screens/datasetAssessments";
import Documentation from "screens/documentation";
import Recipients from "./screens/recipients";
import AddEditRecipientForm from "./screens/recipients/AddEditRecipientForm";
import RecipientAssessments from "./screens/recipientAssessments";
import AddEditDataSharingActivity from "./screens/sharingActivity/AddEditDataSharingActivity";
import DataSharingActivities from "./screens/sharingActivity";
import DataSharingReport from "./screens/dataSharingReport";
import AddEditRecipientAssessmentForm from "./screens/recipientAssessments/AddEditRecipientAssessmentForm";
import AddEditDatasetAssessmentForm from "./screens/datasetAssessments/AddEditDatasetAssessmentForm";
import ConfigurationPage from "./screens/configurations";
import AddEditConfigurationForm from "./screens/configurations/AddEditConfigurationForm";
import AttributeScoringSystems from "./screens/attributeScoringSystems";
import AddEditAttributeScoringSystem from "./screens/attributeScoringSystems/AddEditAttributeScoringSystem";

const routes = [
  {
    type: "collapse",
    name: "navigation.datasets",
    key: "datasets",
    route: "/datasets",
    icon: <Icon fontSize="small">dataset</Icon>,
    component: <Datasets />,
  },
  {
    type: "route",
    name: "navigation.addDataset",
    key: "datasets-new",
    route: "/datasets/new",
    component: <AddDatasetForm />,
  },
  {
    type: "route",
    name: "navigation.editDataset",
    key: "datasets-edit",
    route: "/datasets/:datasetId/edit",
    component: <EditDatasetForm />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.viewDataset",
    key: "datasets-view",
    route: "/datasets/:datasetId/view",
    component: <EditDatasetForm isViewMode />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.datasetAssessments",
    key: "dataset-assessments-by-dataset",
    route: "/datasets/:datasetId/assessments",
    icon: <Icon fontSize="small">subdirectory_arrow_right</Icon>,
    component: <DatasetAssessments />,
  },
  {
    type: "collapse",
    name: "navigation.datasetAssessments",
    key: "datasets/assessments",
    route: "/datasets/assessments",
    icon: <Icon fontSize="small">subdirectory_arrow_right</Icon>,
    component: <DatasetAssessments />,
  },
  {
    type: "route",
    name: "navigation.addDatasetAssessment",
    key: "dataset-assessments-new",
    route: "/datasets/:datasetId/assessments/new",
    component: <AddEditDatasetAssessmentForm />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.editDatasetAssessment",
    key: "dataset-assessments-edit",
    route: "/datasets/:datasetId/assessments/:assessmentId/edit",
    component: <AddEditDatasetAssessmentForm />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.viewDatasetAssessment",
    key: "dataset-assessments-view",
    route: "/datasets/:datasetId/assessments/:assessmentId/view",
    component: <AddEditDatasetAssessmentForm isViewMode />,
    isRecordForm: true,
  },
  {
    type: "divider",
    key: "divider-dataset",
  },
  {
    type: "collapse",
    name: "navigation.recipients",
    key: "recipients",
    route: "/recipients",
    icon: <Icon fontSize="small">group</Icon>,
    component: <Recipients />,
  },
  {
    type: "route",
    name: "navigation.addRecipient",
    key: "recipients-new",
    route: "/recipients/new",
    component: <AddEditRecipientForm />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.editRecipient",
    key: "recipients-edit",
    route: "/recipients/:recipientId/edit",
    component: <AddEditRecipientForm />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.viewRecipient",
    key: "recipients-view",
    route: "/recipients/:recipientId/view",
    component: <AddEditRecipientForm isViewMode />,
    isRecordForm: true,
  },
  {
    type: "collapse",
    name: "navigation.recipientAssessments",
    key: "recipients/assessments",
    route: "/recipients/assessments",
    icon: <Icon fontSize="small">subdirectory_arrow_right</Icon>,
    component: <RecipientAssessments />,
  },
  {
    type: "route",
    name: "navigation.recipientAssessments",
    key: "recipient-assessments-by-recipient",
    route: "/recipients/:recipientId/assessments",
    icon: <Icon fontSize="small">subdirectory_arrow_right</Icon>,
    component: <RecipientAssessments />,
  },
  {
    type: "route",
    name: "navigation.addRecipientAssessment",
    key: "recipient-assessments-new",
    route: "/recipients/:recipientId/assessments/new",
    component: <AddEditRecipientAssessmentForm />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.editRecipientAssessment",
    key: "recipient-assessments-edit",
    route: "/recipients/:recipientId/assessments/:assessmentId/edit",
    component: <AddEditRecipientAssessmentForm />,
    isRecordForm: true,
  },
  {
    type: "route",
    name: "navigation.viewRecipientAssessment",
    key: "recipient-assessments-view",
    route: "/recipients/:recipientId/assessments/:assessmentId/view",
    component: <AddEditRecipientAssessmentForm isViewMode />,
    isRecordForm: true,
  },
  {
    type: "divider",
    key: "divider-recipient",
  },
  {
    type: "collapse",
    name: "navigation.dataSharingActivities",
    key: "data-sharing-activities",
    route: "/data-sharing-activities",
    icon: <Icon fontSize="small">assessment</Icon>,
    component: <DataSharingActivities />,
  },
  {
    name: "dataSharingActivities.form.createTitle",
    key: "data-sharing-activities-new",
    route: "/data-sharing-activities/new",
    component: <AddEditDataSharingActivity />,
    isRecordForm: true,
  },
  {
    name: "dataSharingActivities.form.editTitle",
    key: "data-sharing-activities-edit",
    route: "/data-sharing-activities/:id/edit",
    component: <AddEditDataSharingActivity />,
    isRecordForm: true,
  },
  {
    name: "dataSharingActivities.form.viewTitle",
    key: "data-sharing-activities-view",
    route: "/data-sharing-activities/:id/view",
    component: <AddEditDataSharingActivity isViewMode />,
    isRecordForm: true,
  },
  {
    name: "report.title",
    key: "data-sharing-activities-report",
    route: "/data-sharing-activities/:id/report",
    component: <DataSharingReport />,
    isRecordForm: true,
  },
  {
    type: "divider",
    key: "divider-config",
  },
  {
    type: "collapse",
    name: "navigation.configurations",
    key: "configuration",
    route: "/configuration",
    icon: <Icon fontSize="small">settings</Icon>,
    component: <ConfigurationPage />,
  },
  {
    type: "collapse",
    name: "navigation.attributeScoringSystems",
    key: "configuration/attribute-scoring-systems",
    route: "/configuration/attribute-scoring-systems",
    icon: <Icon fontSize="small">tune</Icon>,
    component: <AttributeScoringSystems />,
  },
  {
    name: "attributeScoringSystems.form.createTitle",
    key: "configuration-attribute-scoring-systems-new",
    route: "/configuration/attribute-scoring-systems/new",
    component: <AddEditAttributeScoringSystem />,
    isRecordForm: true,
    adminOnly: true,
  },
  {
    name: "attributeScoringSystems.form.editTitle",
    key: "configuration-attribute-scoring-systems-edit",
    route: "/configuration/attribute-scoring-systems/:id/edit",
    component: <AddEditAttributeScoringSystem />,
    isRecordForm: true,
    adminOnly: true,
  },
  {
    name: "configurations.editor.createTitle",
    key: "configuration-new",
    route: "/configuration/new",
    component: <AddEditConfigurationForm />,
    adminOnly: true,
  },
  {
    name: "configurations.editor.editTitle",
    key: "configuration-edit-id",
    route: "/configuration/:id/edit",
    component: <AddEditConfigurationForm />,
    adminOnly: true,
  },
  {
    name: "configurations.editor.viewTitle",
    key: "configuration-view-id",
    route: "/configuration/:id/view",
    component: <AddEditConfigurationForm />,
  },
  {
    name: "configurations.editor.editTitle",
    key: "configuration-edit",
    route: "/configuration/edit",
    component: <AddEditConfigurationForm />,
    adminOnly: true,
  },
  {
    type: "divider",
    key: "divide-last-config",
  },
  {
    type: "route",
    name: "navigation.documentation",
    key: "documentation",
    route: "/documentation",
    icon: <Icon fontSize="small">article</Icon>,
    component: <Documentation />,
  },
];

export default routes;
