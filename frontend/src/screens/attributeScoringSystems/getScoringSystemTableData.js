import React from "react";
import { Chip, Tooltip } from "@mui/material";

import DateTimeDisplay from "components/display/Tables/DataTable/CustomDataTableComponents/DateTimeDisplay";
import LabeledAvatar from "components/display/Tables/DataTable/CustomDataTableComponents/LabeledAvatar";
import RABox from "components/layout/RABox";
import {
  ArchiveIconButton,
  DefaultIconButton,
  EditIconButton,
  ForkIconButton,
} from "components/input/RAButton/FixStyledButtons";

export default function getScoringSystemTableData(
  scoringSystems,
  copyingIds,
  onEdit,
  onDuplicate,
  onSetDefault,
  onArchive,
  isAdmin,
  t
) {
  const columns = [
    {
      Header: t("attributeScoringSystems.table.displayName"),
      accessor: "displayName",
      width: "35%",
      align: "left",
      Cell: ({ value }) => (
        <LabeledAvatar value={value} variant="configuration" shape="square" />
      ),
    },
    {
      Header: t("attributeScoringSystems.table.status"),
      accessor: "active",
      width: "22%",
      align: "center",
      Cell: ({ row }) => (
        <RABox display="flex" justifyContent="center" gap={0.75}>
          <Chip
            size="small"
            label={
              row.original.active
                ? t("attributeScoringSystems.status.active")
                : t("attributeScoringSystems.status.archived")
            }
            color={row.original.active ? "success" : "default"}
            variant={row.original.active ? "filled" : "outlined"}
          />
          {row.original.defaultSystem && (
            <Chip
              size="small"
              label={t("attributeScoringSystems.status.default")}
              color="primary"
            />
          )}
        </RABox>
      ),
    },
    {
      Header: t("attributeScoringSystems.table.lastUpdated"),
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
      Header: t("attributeScoringSystems.table.actions"),
      accessor: "actions",
      width: "21%",
      align: "center",
      disableSortBy: true,
      Cell: ({ row }) => {
        const system = row.original.system;

        return (
          <RABox display="flex" justifyContent="center" gap={1}>
            <Tooltip title={t("attributeScoringSystems.form.editTitle")} arrow>
              <span>
                <EditIconButton
                  size="small"
                  aria-label={t("attributeScoringSystems.form.editTitle")}
                  onClick={() => onEdit(system)}
                />
              </span>
            </Tooltip>
            <Tooltip title={t("attributeScoringSystems.table.duplicate")} arrow>
              <span>
                <ForkIconButton
                  size="small"
                  aria-label={t("attributeScoringSystems.table.duplicate")}
                  disabled={copyingIds.includes(system.id)}
                  onClick={() => onDuplicate(system)}
                />
              </span>
            </Tooltip>
            <Tooltip
              title={t("attributeScoringSystems.table.setDefault")}
              arrow
            >
              <span>
                <DefaultIconButton
                  size="small"
                  aria-label={t("attributeScoringSystems.table.setDefault")}
                  disabled={!system.active || system.defaultSystem}
                  onClick={() => onSetDefault(system)}
                />
              </span>
            </Tooltip>
            <Tooltip
              title={t("attributeScoringSystems.dialogs.archiveTitle")}
              arrow
            >
              <span>
                <ArchiveIconButton
                  size="small"
                  aria-label={t("attributeScoringSystems.dialogs.archiveTitle")}
                  disabled={!system.active}
                  onClick={() => onArchive(system)}
                />
              </span>
            </Tooltip>
          </RABox>
        );
      },
    });
  }

  const rows = scoringSystems.map((system) => ({
    id: system.id,
    displayName: system.name,
    active: Boolean(system.active),
    defaultSystem: Boolean(system.defaultSystem),
    creationDate: system.creationDate,
    lastModifiedDate: system.lastModifiedDate,
    system: {
      ...system,
      active: Boolean(system.active),
      defaultSystem: Boolean(system.defaultSystem),
    },
  }));

  return { columns, rows };
}
