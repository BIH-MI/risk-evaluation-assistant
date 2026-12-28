import React from "react";
import PropTypes from "prop-types";
import { Chip } from "@mui/material";
import { useTranslation } from "react-i18next";

const STATUS_COLORS = {
  DRAFT: "warning",
  PUBLISHED: "success",
  ARCHIVED: "default",
};

/**
 * Lifecycle status of a configuration.
 *
 * A published configuration can have an unpublished draft at the same time. Both are
 * then shown with their version numbers, so that administrators can tell them apart.
 *
 * Without a known status, for example from a backend that is older than this page, the
 * chip says so. It must not suggest that such a configuration is published.
 */
export default function ConfigurationStatusChips({
  status,
  version,
  draftVersion,
}) {
  const { t } = useTranslation();
  const getLabel = (key) => t(`configurations.status.${key}`);

  if (!STATUS_COLORS[status]) {
    return (
      <Chip
        size="small"
        variant="outlined"
        label={t("common.unavailableRecord.label")}
      />
    );
  }

  if (status !== "PUBLISHED" || !draftVersion) {
    return (
      <Chip
        size="small"
        color={STATUS_COLORS[status]}
        label={getLabel(status)}
      />
    );
  }

  return (
    <>
      <Chip
        size="small"
        color={STATUS_COLORS.PUBLISHED}
        label={`${getLabel("PUBLISHED")} v${version}`}
      />
      <Chip
        size="small"
        color={STATUS_COLORS.DRAFT}
        label={`${getLabel("DRAFT")} v${draftVersion}`}
      />
    </>
  );
}

ConfigurationStatusChips.propTypes = {
  status: PropTypes.oneOf(Object.keys(STATUS_COLORS)),
  /** Number of the published version. */
  version: PropTypes.number.isRequired,
  /** Number of the unpublished draft; only administrators receive it. */
  draftVersion: PropTypes.number,
};

ConfigurationStatusChips.defaultProps = { status: null, draftVersion: null };
