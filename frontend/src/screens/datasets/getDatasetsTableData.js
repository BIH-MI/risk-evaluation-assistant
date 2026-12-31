import React from "react";
import RABox from "components/layout/RABox";
import {
  AssessmentIconButton,
  CancelIconButton,
  EditIconButton,
} from "components/input/RAButton/FixStyledButtons";
import DateTimeDisplay from "components/display/Tables/DataTable/CustomDataTableComponents/DateTimeDisplay";
import SharedUsersList from "components/display/Tables/DataTable/CustomDataTableComponents/SharedUsersList";
import LabeledAvatar from "components/display/Tables/DataTable/CustomDataTableComponents/LabeledAvatar";
import RecordLink from "components/display/Tables/DataTable/CustomDataTableComponents/RecordLink";
import CopyRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/CopyRecordButton";
import ViewRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/ViewRecordButton";
import Tooltip from "@mui/material/Tooltip";
import RAButton from "../../components/input/RAButton";

export default function getDatasetsTableData(
  datasets,
  onEdit,
  onCopy,
  onDelete,
  onViewAssessments,
  onAddAssessment,
  t
) {
  const columns = [
    {
      Header: t("datasets.table.datasetName"),
      accessor: "name",
      width: "25%",
      align: "left",
      Cell: ({ value, row }) => (
        <RecordLink to={`/datasets/${row.original.id}/view`}>
          <LabeledAvatar value={value} variant="dataset" shape="square" />
        </RecordLink>
      ),
    },
    {
      Header: t("datasets.table.lastChange"),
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
      Header: t("datasets.table.createdBy"),
      accessor: "creatorUsername",
      width: "15%",
      align: "center",
      Cell: ({ value }) => <LabeledAvatar value={value} variant="user" />,
    },
    {
      Header: t("datasets.table.sharedWith"),
      accessor: "sharedUsernames",
      width: "15%",
      align: "left",
      Cell: ({ value }) => (
        <SharedUsersList
          usernames={value}
          avatarVariant="shared"
          avatarShape="circular"
          avatarSize="xs"
        />
      ),
    },
    {
      Header: t("datasets.table.assessments"),
      accessor: "assessmentCount",
      width: "10%",
      align: "center",
      Cell: ({ row }) => {
        const datasetId = row.original.id;
        const count = row.original.assessmentCount;
        return (
          <RAButton
            size="small"
            onClick={() => onViewAssessments(datasetId)}
            disabled={count === 0}
            variant="text"
            color="secondary"
          >
            {count}
          </RAButton>
        );
      },
    },
    {
      Header: t("datasets.table.actions"),
      accessor: "actions",
      width: "20%",
      align: "center",
      Cell: ({ row }) => {
        const { id, permissions } = row.original;

        return (
          <RABox display="flex" justifyContent="center" gap={1}>
            <ViewRecordButton
              to={`/datasets/${id}/view`}
              title={t("datasets.table.viewDatasetTooltip", "View Dataset")}
            />

            {permissions.canEdit && (
              <>
                <Tooltip
                  title={t("datasets.table.editDatasetTooltip", "Edit Dataset")}
                  arrow
                >
                  <span>
                    <EditIconButton size="small" onClick={() => onEdit(id)} />
                  </span>
                </Tooltip>

                <CopyRecordButton onClick={() => onCopy(row.original)} />

                <Tooltip
                  title={t(
                    "datasets.table.createAssessmentTooltip",
                    "Create Assessment"
                  )}
                  arrow
                >
                  <span>
                    <AssessmentIconButton
                      size="small"
                      onClick={() => onAddAssessment(id)}
                      aria-label={t("datasets.table.addAssessment")}
                    />
                  </span>
                </Tooltip>
              </>
            )}

            {permissions.canDelete && (
              <Tooltip
                title={t(
                  "datasets.table.deleteDatasetTooltip",
                  "Delete Dataset"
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

  const rows = datasets.map((dataset) => {
    const numTables = Array.isArray(dataset.tables) ? dataset.tables.length : 0;
    const numAssessments = Array.isArray(dataset.assessmentIds)
      ? dataset.assessmentIds.length
      : 0;

    return {
      id: dataset.id,
      version: dataset.version,
      permissions: dataset.permissions,
      name: dataset.name,
      sharedUsernames: dataset.sharedUsernames || [],
      creationDate: dataset.creationDate,
      lastModifiedDate: dataset.lastModifiedDate,
      creatorUsername: dataset.creatorUsername,
      tableCount: numTables,
      assessmentCount: numAssessments,
    };
  });

  return { columns, rows };
}
