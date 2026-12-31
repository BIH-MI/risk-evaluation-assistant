import React from "react";
import RABox from "components/layout/RABox";
import {
  EditIconButton,
  CancelIconButton,
} from "components/input/RAButton/FixStyledButtons";
import DateTimeDisplay from "components/display/Tables/DataTable/CustomDataTableComponents/DateTimeDisplay";
import LabeledAvatar from "components/display/Tables/DataTable/CustomDataTableComponents/LabeledAvatar";
import RecordLink from "components/display/Tables/DataTable/CustomDataTableComponents/RecordLink";
import CopyRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/CopyRecordButton";
import ViewRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/ViewRecordButton";
import Tooltip from "@mui/material/Tooltip";

/**
 * Columns and rows of the table of recipient assessments. The action buttons depend on
 * what the user may do with an assessment.
 */
export default function getRecipientAssessmentsTableData(
  assessments,
  onEdit,
  onCopy,
  onDelete,
  t
) {
  const columns = [
    {
      Header: t("recipientAssessments.table.recipientName"),
      accessor: "organization",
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
            <RecordLink to={`/recipients/${row.original.recipientId}/view`}>
              <LabeledAvatar
                value={value}
                variant="organization"
                shape="square"
              />
            </RecordLink>
          </RABox>
        </Tooltip>
      ),
    },
    {
      Header: t("recipientAssessments.table.assessmentName"),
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
              to={`/recipients/${row.original.recipientId}/assessments/${row.original.id}/view`}
            >
              <LabeledAvatar
                value={value}
                variant="recipientAssessment"
                shape="square"
              />
            </RecordLink>
          </RABox>
        </Tooltip>
      ),
    },
    {
      Header: t("recipientAssessments.table.configuration"),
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
      Header: t("recipientAssessments.table.lastChange"),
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
      Header: t("recipientAssessments.table.createdBy"),
      accessor: "creatorUsername",
      width: "15%",
      align: "center",
      Cell: ({ value }) => <LabeledAvatar value={value} variant="user" />,
    },
    {
      Header: t("recipientAssessments.table.actions"),
      accessor: "actions",
      width: "15%",
      align: "center",
      Cell: ({ row }) => {
        const { id, recipientId, permissions } = row.original;

        return (
          <RABox
            display="flex"
            justifyContent="center"
            alignItems="center"
            gap={1}
          >
            <ViewRecordButton
              to={`/recipients/${recipientId}/assessments/${id}/view`}
              title={t(
                "recipientAssessments.table.viewAssessmentTooltip",
                "View Assessment"
              )}
            />

            {permissions.canEdit && (
              <Tooltip
                title={t(
                  "recipientAssessments.table.editAssessmentTooltip",
                  "Edit Assessment"
                )}
                arrow
              >
                <span>
                  <EditIconButton
                    size="small"
                    onClick={() => onEdit(recipientId, id)}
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
                  "recipientAssessments.table.deleteAssessmentTooltip",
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
    recipientId: a.recipientId,
    assessmentName: a.assessmentName,
    organization: a.organization,
    name: a.name,
    configurationName: a.configurationName,
    creationDate: a.creationDate,
    lastModifiedDate: a.lastModifiedDate,
    creatorUsername: a.creatorUsername,
  }));

  return { columns, rows };
}
