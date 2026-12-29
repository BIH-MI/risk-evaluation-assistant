/**
 All of the routes are added here
 You can add a new route, customize the routes and delete the routes here.

 Once you add a new route on this file it will be visible automatically on
 the Sidenav.

 For adding a new route you can follow the existing routes in the routes array.
 1. The `type` key with the `collapse` value is used for a route.
 2. The `type` key with the `title` value is used for a title inside the Sidenav.
 3. The `type` key with the `divider` value is used for a divider between Sidenav items.
 4. The `name` key is used for the name of the route on the Sidenav and for the page title in the
 navigation bar. It is a translation key.
 5. The `key` key is used for the key of the route (It will help you with the key prop inside a loop).
 6. The `icon` key is used for the icon of the route on the Sidenav, you have to add a node.
 7. The `route` key is used to store the route location which is used for the react router.
 8. The `href` key is used to store the external links location.
 9. The `title` key is only for the item with the type of `title` and its used for the title text on the Sidenav.
 10. The `component` key is used to store the component of its route.
 11. The `adminOnly` key is used for pages that only administrators can open.
 12. The `isRecordForm` key is used for forms that load their record only once, and for the report. They start
 again for every address, for example that of another record. The configuration editor switches to another
 record by itself.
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
