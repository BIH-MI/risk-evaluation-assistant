import { useMemo } from "react";
import PropTypes from "prop-types";
import Checkbox from "@mui/material/Checkbox";
import { Trans, useTranslation } from "react-i18next";

import DataTable from "components/display/Tables/DataTable";
import { MemoScaleCell } from "components/display/Tables/DataTable/CustomDataTableComponents/RowComponents";
import RABox from "components/layout/RABox";
import RAInput from "components/input/RAInput";
import RATypography from "components/display/RATypography";
import { ATTRIBUTE_SCALE_FIELDS } from "utils/AttributeScale";
import {
  buildAttributeTables,
  formatScaleRanges,
  getTemporaryThresholdNote,
} from "../attributeClassification";

// All columns have to fit on the page and into the PDF without scrolling.
const attributeTableContainerSx = {
  "& thead th, & tbody td": { px: 1 },
  "& tbody td:first-of-type": { overflowWrap: "anywhere" },
};

function createScaleColumn({ field, label, scoringSystem }) {
  return {
    Header: label,
    accessor: field,
    width: "12%",
    align: "center",
    Cell: ({ value }) => (
      <MemoScaleCell
        field={field}
        scoringSystem={scoringSystem}
        initialValue={value}
        onCommit={() => {}}
        disabled
      />
    ),
  };
}

/** Shows a dash if the classification is unknown, because the attribute is not rated. */
function ClassificationCell({ value }) {
  return value === null ? (
    <RATypography variant="caption" color="secondary">
      -
    </RATypography>
  ) : (
    <Checkbox checked={Boolean(value)} disabled />
  );
}

ClassificationCell.propTypes = {
  value: PropTypes.bool,
};

ClassificationCell.defaultProps = {
  value: null,
};

/** Ratings and resulting classification of every attribute. */
export default function AttributeLevelAssessment({
  effectiveTables,
  identifiabilityThreshold,
  sensitivityThreshold,
  savedAttributeThresholds,
  scoringSystem,
}) {
  const { t } = useTranslation();
  const temporaryThresholdNote = getTemporaryThresholdNote(
    {
      identifiabilityThreshold,
      sensitivityThreshold,
      savedAttributeThresholds,
    },
    t
  );
  const scaleLabelsByField = useMemo(
    () =>
      Object.fromEntries(
        ATTRIBUTE_SCALE_FIELDS.map((field) => [
          field,
          t(`report.attributes.${field}`),
        ])
      ),
    [t]
  );
  const columns = useMemo(
    () => [
      {
        Header: t("report.attributes.name", "Name"),
        accessor: "name",
        width: "22%",
        align: "left",
        Cell: ({ value, row }) => (
          <RABox>
            <RATypography variant="subtitle">{value}</RATypography>
            {row.original.isExcluded && (
              <RATypography variant="caption" component="div" color="text">
                {t("report.attributes.excluded")}
              </RATypography>
            )}
            {row.original.isUnrated && (
              <RATypography variant="caption" component="div" color="error">
                {t("datasetAssessments.attributesTable.notRated")}
              </RATypography>
            )}
          </RABox>
        ),
      },
      ...ATTRIBUTE_SCALE_FIELDS.map((field) =>
        createScaleColumn({
          field,
          label: scaleLabelsByField[field],
          scoringSystem,
        })
      ),
      {
        Header: t("report.attributes.directIdentifier", "Direct Identifier"),
        accessor: "directIdentifier",
        width: "10%",
        align: "center",
        Cell: ({ value }) => <Checkbox checked={Boolean(value)} disabled />,
      },
      {
        Header: t("report.attributes.quasiIdentifier", "Quasi Identifier"),
        accessor: "quasiIdentifier",
        width: "10%",
        align: "center",
        Cell: ClassificationCell,
      },
      {
        Header: t(
          "report.attributes.sensitiveAttribute",
          "Sensitive Attribute"
        ),
        accessor: "sensitiveAttribute",
        width: "10%",
        align: "center",
        Cell: ClassificationCell,
      },
    ],
    [scaleLabelsByField, scoringSystem, t]
  );
  const tableData = useMemo(
    () =>
      buildAttributeTables(effectiveTables, {
        identifiabilityThreshold,
        sensitivityThreshold,
      }),
    [effectiveTables, identifiabilityThreshold, sensitivityThreshold]
  );

  return (
    <RABox mt={3} mb={3}>
      <RATypography variant="body2" paragraph mb={4}>
        <Trans
          i18nKey="report.attributes.explanation"
          values={{
            // An empty threshold counts as zero.
            identThreshold: Number(identifiabilityThreshold),
            sensThreshold: Number(sensitivityThreshold),
            scaleRange: formatScaleRanges(scoringSystem, scaleLabelsByField),
          }}
          components={{ strong: <strong /> }}
          defaults="Each table's attributes are scored with the configured Attribute Scoring System ({{scaleRange}}). An attribute is automatically marked as a Quasi-Identifier if the sum of its Replicability, Availability, and Distinguishability scores is greater than <strong>{{identThreshold}}</strong>. It is marked as a Sensitive Attribute if its Sensitivity score is greater than <strong>{{sensThreshold}}</strong>."
        />
        {temporaryThresholdNote && <strong> {temporaryThresholdNote}</strong>}
      </RATypography>

      {tableData.length === 0 ? (
        <RATypography variant="body2">
          {t("report.attributes.noTables", "No table assessments available.")}
        </RATypography>
      ) : (
        tableData.map((tableSection) => (
          <RABox key={tableSection.id} mb={4}>
            <RABox mb={2}>
              <RAInput
                label={t("report.attributes.tableName", "Table Name")}
                value={tableSection.tableName}
                disabled
                variant="standard"
                mb={1}
                sx={{ maxWidth: 300 }}
              />
            </RABox>

            <DataTable
              table={{ columns, rows: tableSection.rows }}
              canSearch={false}
              canAdd={false}
              isSorted={false}
              showAllEntries
              tableContainerSx={attributeTableContainerSx}
            />
          </RABox>
        ))
      )}
    </RABox>
  );
}

AttributeLevelAssessment.propTypes = {
  effectiveTables: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      tableName: PropTypes.string.isRequired,
      attributes: PropTypes.arrayOf(PropTypes.object).isRequired,
    })
  ).isRequired,
  identifiabilityThreshold: PropTypes.string.isRequired,
  sensitivityThreshold: PropTypes.string.isRequired,
  savedAttributeThresholds: PropTypes.object,
  scoringSystem: PropTypes.object.isRequired,
};

AttributeLevelAssessment.defaultProps = {
  savedAttributeThresholds: null,
};
