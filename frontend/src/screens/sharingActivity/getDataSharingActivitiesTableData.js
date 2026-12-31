import React from "react";
import { useTranslation } from "react-i18next";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";
import {
  EditIconButton,
  CancelIconButton,
  ReportIconButton,
} from "components/input/RAButton/FixStyledButtons";
import LabeledAvatar from "components/display/Tables/DataTable/CustomDataTableComponents/LabeledAvatar";
import DateTimeDisplay from "components/display/Tables/DataTable/CustomDataTableComponents/DateTimeDisplay";
import SharedUsersList from "components/display/Tables/DataTable/CustomDataTableComponents/SharedUsersList";
import RecordLink from "components/display/Tables/DataTable/CustomDataTableComponents/RecordLink";
import CopyRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/CopyRecordButton";
import ViewRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/ViewRecordButton";
import IconLabel from "components/display/IconLabel";
import ReviewStatusBadge from "components/display/ReviewStatusBadge";
import UnavailableRecord from "components/display/UnavailableRecord";
import {
  RELEASE_MODEL_ICONS,
  getReleaseModelDescription,
  getReleaseModelLabel,
} from "utils/releaseModel";
import Tooltip from "@mui/material/Tooltip";

/**
 * Name of a linked assessment, shortened to the width of the column. An assessment
 * that the user may not view is not the same as one that was never selected.
 */
function AssessmentCell({ name, variant, isAvailable }) {
  const { t } = useTranslation();

  if (!isAvailable) return <UnavailableRecord />;
  if (!name) {
    return (
      <RATypography variant="caption" color="text">
        {t("dataSharingActivities.table.notSpecified")}
      </RATypography>
    );
  }

  return (
    <Tooltip title={name || ""} placement="top-start" arrow>
      <RABox
        sx={{
          // Leaves more space for the activity name on smaller screens.
          maxWidth: { xs: 130, xxl: 160 },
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
        <LabeledAvatar value={name} variant={variant} shape="square" />
      </RABox>
    </Tooltip>
  );
}

export default function getDataSharingActivitiesTableData(
  activities,
  onEdit,
  onCopy,
  onDelete,
  onViewReport,
  t
) {
  const columns = [
    {
      Header: t("dataSharingActivities.table.name"),
      accessor: "name",
      width: "20%",
      align: "left",
      Cell: ({ value, row }) => (
        <RecordLink to={`/data-sharing-activities/${row.original.id}/view`}>
          <RATypography variant="button" fontWeight="medium">
            {value || "—"}
          </RATypography>
        </RecordLink>
      ),
    },
    // The next two columns are sorted by the text that the user sees.
    {
      Header: t("dataSharingActivities.table.status"),
      id: "reviewStatus",
      accessor: ({ reviewStatus }) =>
        reviewStatus
          ? t(`dataSharingActivities.reviewStatus.${reviewStatus}`)
          : "",
      width: "8%",
      align: "left",
      Cell: ({ row }) => (
        <ReviewStatusBadge status={row.original.reviewStatus} />
      ),
    },
    {
      Header: t("dataSharingActivities.table.releaseModel"),
      id: "releaseModel",
      accessor: ({ releaseModel }) => getReleaseModelLabel(releaseModel, t),
      width: "10%",
      align: "left",
      Cell: ({ value, row }) => (
        <Tooltip
          title={getReleaseModelDescription(row.original.releaseModel, t)}
          arrow
        >
          <RABox width="fit-content">
            <IconLabel icon={RELEASE_MODEL_ICONS[row.original.releaseModel]}>
              <RATypography
                variant="caption"
                fontWeight="medium"
                color="text"
                noWrap
              >
                {value}
              </RATypography>
            </IconLabel>
          </RABox>
        </Tooltip>
      ),
    },
    {
      Header: t("dataSharingActivities.table.datasetAssessment"),
      accessor: "datasetAssessmentName",
      width: "14%",
      align: "left",
      Cell: ({ value, row }) => (
        <AssessmentCell
          name={value}
          variant="datasetAssessment"
          isAvailable={row.original.isDatasetAvailable}
        />
      ),
    },
    {
      Header: t("dataSharingActivities.table.recipientAssessment"),
      accessor: "recipientAssessmentName",
      width: "14%",
      align: "left",
      Cell: ({ value, row }) => (
        <AssessmentCell
          name={value}
          variant="recipientAssessment"
          isAvailable={row.original.isRecipientAvailable}
        />
      ),
    },
    {
      Header: t("dataSharingActivities.table.lastChange"),
      accessor: "lastModifiedDate",
      width: "10%",
      align: "center",
      Cell: ({ row }) => {
        const dateValue =
          row.original.lastModifiedDate || row.original.creationDate;
        return <DateTimeDisplay value={dateValue} />;
      },
    },
    {
      Header: t("dataSharingActivities.table.createdBy"),
      accessor: "creatorUsername",
      width: "10%",
      align: "center",
      Cell: ({ value }) => <LabeledAvatar value={value} variant="user" />,
    },
    {
      Header: t("dataSharingActivities.table.sharedWith"),
      accessor: "sharedUsernames",
      width: "7%",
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
      Header: t("dataSharingActivities.table.actions"),
      accessor: "actions",
      width: "7%",
      align: "center",
      Cell: ({ row }) => {
        const { id, permissions } = row.original;

        return (
          <RABox
            display="flex"
            justifyContent="center"
            alignItems="center"
            gap={1}
          >
            <ViewRecordButton
              to={`/data-sharing-activities/${id}/view`}
              title={t(
                "dataSharingActivities.table.viewActivityTooltip",
                "View Activity"
              )}
            />

            {permissions.canEdit && (
              <Tooltip
                title={t(
                  "dataSharingActivities.table.editActivityTooltip",
                  "Edit Activity"
                )}
                arrow
              >
                <span>
                  <EditIconButton size="small" onClick={() => onEdit(id)} />
                </span>
              </Tooltip>
            )}

            {permissions.canEdit && (
              <CopyRecordButton onClick={() => onCopy(row.original)} />
            )}

            <Tooltip
              title={t(
                "dataSharingActivities.table.viewReportTooltip",
                "View Report"
              )}
              arrow
            >
              <span>
                <ReportIconButton
                  size="small"
                  onClick={() => onViewReport(id)}
                />
              </span>
            </Tooltip>

            {permissions.canDelete && (
              <Tooltip
                title={t(
                  "dataSharingActivities.table.deleteActivityTooltip",
                  "Delete Activity"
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

  const rows = activities.map((a) => ({
    id: a.id,
    version: a.version,
    permissions: a.permissions,
    name: a.name,
    datasetAssessmentName: a.datasetAssessmentName,
    isDatasetAvailable: a.datasetAvailable || a.datasetAssessmentId == null,
    recipientAssessmentName: a.recipientAssessmentName,
    isRecipientAvailable:
      a.recipientAvailable || a.recipientAssessmentId == null,
    releaseModel: a.releaseModel,
    reviewStatus: a.reviewStatus,
    creationDate: a.creationDate,
    lastModifiedDate: a.lastModifiedDate,
    creatorUsername: a.creatorUsername || "—",
    sharedUsernames: Array.isArray(a.sharedUsernames) ? a.sharedUsernames : [],
  }));

  return { columns, rows };
}
