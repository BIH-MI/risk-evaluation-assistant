import React from "react";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import {
  EditIconButton,
  CancelIconButton,
} from "components/input/RAButton/FixStyledButtons";
import { isUnratedAttribute } from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/assessmentTableUtils";
import DateTimeDisplay from "components/display/Tables/DataTable/CustomDataTableComponents/DateTimeDisplay";
import LabeledAvatar from "../../components/display/Tables/DataTable/CustomDataTableComponents/LabeledAvatar";
import RecordLink from "components/display/Tables/DataTable/CustomDataTableComponents/RecordLink";
import CopyRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/CopyRecordButton";
import ViewRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/ViewRecordButton";
import Tooltip from "@mui/material/Tooltip";

/**
 * Columns and rows of the table of dataset assessments. The action buttons depend on what
 * the user may do with an assessment.
 */
export default function getDatasetAssessmentsTableData(
  assessments,
  onEdit,
  onCopy,
  onDelete,
  t
) {
  const columns = [
    {
      Header: t("datasetAssessments.table.datasetName"),
      accessor: "datasetName",
      width: "15%",
      align: "left",
      Cell: ({ value, row }) => (
        <Tooltip title={value || ""} placement="top-start" arrow>
          <RABox
            sx={{
              maxWidth: 160,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              "& .MuiTypography-root": {
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              },
            }}
          >
            <RecordLink to={`/datasets/${row.original.datasetId}/view`}>
              <LabeledAvatar value={value} variant="dataset" shape="square" />
            </RecordLink>
          </RABox>
        </Tooltip>
      ),
    },
    {
      Header: t("datasetAssessments.table.assessmentName"),
      accessor: "name",
      width: "20%",
      align: "left",
      Cell: ({ value, row }) => (
        <Tooltip title={value || ""} placement="top-start" arrow>
          <RABox
            sx={{
              maxWidth: 160,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              "& .MuiTypography-root": {
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              },
            }}
          >
            <RecordLink
              to={`/datasets/${row.original.datasetId}/assessments/${row.original.id}/view`}
            >
              <LabeledAvatar
                value={value}
                variant="datasetAssessment"
                shape="square"
              />
            </RecordLink>
            {row.original.hasUnratedAttributes && (
              <RATypography variant="caption" color="error" component="div">
                {t("datasetAssessments.table.ratingsMissing")}
              </RATypography>
            )}
          </RABox>
        </Tooltip>
      ),
    },
    {
      Header: t("datasetAssessments.table.configuration"),
      accessor: "configurationName",
      width: "20%",
      align: "left",
      Cell: ({ value }) => (
        <Tooltip title={value || ""} placement="top-start" arrow>
          <RABox
            sx={{
              maxWidth: 200,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              "& .MuiTypography-root": {
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              },
            }}
          >
            <LabeledAvatar
              value={value}
              variant="configuration"
              shape="square"
            />
          </RABox>
        </Tooltip>
      ),
    },
    {
      Header: t("datasetAssessments.table.lastChange"),
      accessor: "lastModifiedDate",
      width: "15%",
      align: "center",
      Cell: ({ row }) => {
        const dateValue =
          row.original.lastModifiedDate || row.original.creationDate;
        return <DateTimeDisplay value={dateValue} />;
      },
    },
    {
      Header: t("datasetAssessments.table.createdBy"),
      accessor: "creatorUsername",
      width: "15%",
      align: "center",
      Cell: ({ value }) => <LabeledAvatar value={value} variant="user" />,
    },
    {
      Header: t("datasetAssessments.table.actions"),
      accessor: "actions",
      width: "15%",
      align: "center",
      Cell: ({ row }) => {
        const { id, datasetId, permissions } = row.original;

        return (
          <RABox display="flex" justifyContent="center" gap={1}>
            <ViewRecordButton
              to={`/datasets/${datasetId}/assessments/${id}/view`}
              title={t(
                "datasetAssessments.table.viewAssessmentTooltip",
                "View Assessment"
              )}
            />

            {permissions.canEdit && (
              <Tooltip
                title={t(
                  "datasetAssessments.table.editAssessmentTooltip",
                  "Edit Assessment"
                )}
                arrow
              >
                <span>
                  <EditIconButton
                    size="small"
                    onClick={() => onEdit(datasetId, id)}
                  />
                </span>
              </Tooltip>
            )}

            {permissions.canEdit && (
              <CopyRecordButton onClick={() => onCopy(row.original)} />
            )}

            {permissions.canDelete && (
              <Tooltip
                title={t(
                  "datasetAssessments.table.deleteAssessmentTooltip",
                  "Delete Assessment"
                )}
                arrow
              >
                <span>
                  <CancelIconButton
                    size="small"
                    onClick={() => onDelete(row.original)}
                  />
                </span>
              </Tooltip>
            )}
          </RABox>
        );
      },
    },
  ];

  const rows = assessments.map((a) => ({
    id: a.id,
    version: a.version,
    permissions: a.permissions,
    datasetId: a.datasetId,
    datasetName: a.datasetName,
    name: a.name,
    configurationName: a.configurationName,
    creationDate: a.creationDate,
    lastModifiedDate: a.lastModifiedDate,
    creatorUsername: a.creatorUsername,
    hasUnratedAttributes: a.tableAssessments.some(({ attributes }) =>
      attributes.some(isUnratedAttribute)
    ),
  }));

  return { columns, rows };
}
