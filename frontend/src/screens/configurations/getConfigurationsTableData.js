import React from "react";
import { Chip, Tooltip } from "@mui/material";

import DateTimeDisplay from "components/display/Tables/DataTable/CustomDataTableComponents/DateTimeDisplay";
import LabeledAvatar from "components/display/Tables/DataTable/CustomDataTableComponents/LabeledAvatar";
import ViewRecordButton from "components/display/Tables/DataTable/CustomDataTableComponents/ViewRecordButton";
import RABox from "components/layout/RABox";
import {
  ArchiveIconButton,
  DefaultIconButton,
  EditIconButton,
  ForkIconButton,
} from "components/input/RAButton/FixStyledButtons";

import ConfigurationStatusChips from "./ConfigurationStatusChips";

export default function getConfigurationsTableData(
  configurations,
  onEdit,
  onFork,
  onSetDefault,
  onArchive,
  isAdmin,
  t
) {
  const columns = [
    {
      Header: t("configurations.table.displayName"),
      accessor: "displayName",
      width: "35%",
      align: "left",
      Cell: ({ value }) => (
        <LabeledAvatar value={value} variant="configuration" shape="square" />
      ),
    },
    {
      Header: t("configurations.table.status"),
      accessor: "status",
      width: "22%",
      align: "center",
      Cell: ({ row }) => (
        <RABox
          display="flex"
          flexWrap="wrap"
          justifyContent="center"
          gap={0.75}
        >
          <ConfigurationStatusChips
            status={row.original.status}
            version={row.original.config.version}
            draftVersion={row.original.config.draftVersion}
          />
          {row.original.defaultConfiguration && (
            <Chip
              size="small"
              label={t("configurations.table.default")}
              color="primary"
            />
          )}
        </RABox>
      ),
    },
    {
      Header: t("configurations.table.lastUpdated"),
      accessor: "lastModifiedDate",
      width: "22%",
      align: "center",
      Cell: ({ row }) => (
        <DateTimeDisplay
          value={row.original.lastModifiedDate || row.original.creationDate}
        />
      ),
    },
  ];

  if (isAdmin) {
    columns.push({
      Header: t("configurations.table.actions"),
      accessor: "actions",
      width: "21%",
      align: "center",
      disableSortBy: true,
      Cell: ({ row }) => {
        const config = row.original.config;
        const isArchived = config.status === "ARCHIVED";

        return (
          <RABox display="flex" justifyContent="center" gap={1}>
            {isArchived ? (
              <ViewRecordButton
                to={`/configuration/${config.id}/view`}
                title={t("configurations.editor.viewTitle")}
              />
            ) : (
              <Tooltip title={t("configurations.table.editDraft")} arrow>
                <span>
                  <EditIconButton
                    size="small"
                    aria-label={t("configurations.table.editDraft")}
                    onClick={() => onEdit(config)}
                  />
                </span>
              </Tooltip>
            )}
            <Tooltip title={t("configurations.dialogs.forkTitle")} arrow>
              <span>
                <ForkIconButton
                  size="small"
                  aria-label={t("configurations.dialogs.forkTitle")}
                  onClick={() => onFork(config)}
                />
              </span>
            </Tooltip>
            <Tooltip title={t("configurations.table.setDefault")} arrow>
              <span>
                <DefaultIconButton
                  size="small"
                  aria-label={t("configurations.table.setDefault")}
                  disabled={config.status !== "PUBLISHED" || config.isDefault}
                  onClick={() => onSetDefault(config)}
                />
              </span>
            </Tooltip>
            <Tooltip title={t("configurations.dialogs.archiveTitle")} arrow>
              <span>
                <ArchiveIconButton
                  size="small"
                  aria-label={t("configurations.dialogs.archiveTitle")}
                  disabled={isArchived}
                  onClick={() => onArchive(config)}
                />
              </span>
            </Tooltip>
          </RABox>
        );
      },
    });
  }

  const rows = configurations.map((config) => ({
    id: config.id,
    displayName: config.name,
    status: config.status,
    defaultConfiguration: Boolean(config.isDefault),
    creationDate: config.creationDate,
    lastModifiedDate: config.lastModifiedDate,
    config: {
      ...config,
      isDefault: Boolean(config.isDefault),
    },
  }));

  return { columns, rows };
}
