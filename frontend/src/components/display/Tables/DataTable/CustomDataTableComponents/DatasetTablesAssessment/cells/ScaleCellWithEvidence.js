import React, { useState } from "react";
import PropTypes from "prop-types";
import { IconButton, Popover } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import RABox from "components/layout/RABox";
import { MemoScaleCell } from "../../RowComponents";
import { StatisticalEvidence, evidencePaperProps } from "../evidence";
import { getColumnId, isScoredAttribute } from "../utils/assessmentTableUtils";
import OriginalValueIndicator from "./OriginalValueIndicator";

/** Opens the statistics of an attribute on click. */
function EvidenceInfoIcon({ attributeName, evidence, t }) {
  const [anchorElement, setAnchorElement] = useState(null);
  if (!evidence?.statistics) return null;

  return (
    <>
      <IconButton
        size="small"
        aria-haspopup="dialog"
        aria-label={t("attributeProfiling.showStatistics", {
          name: attributeName,
        })}
        onClick={(event) => setAnchorElement(event.currentTarget)}
        sx={{
          position: "absolute",
          top: -8,
          right: -8,
          zIndex: 2,
          width: 20,
          height: 20,
          p: 0,
          color: "info.main",
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          boxShadow: 1,
          "&:hover": {
            bgcolor: "background.paper",
          },
        }}
      >
        <InfoOutlinedIcon sx={{ fontSize: 16 }} />
      </IconButton>
      <Popover
        open={Boolean(anchorElement)}
        anchorEl={anchorElement}
        onClose={() => setAnchorElement(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        transformOrigin={{ vertical: "top", horizontal: "center" }}
        PaperProps={evidencePaperProps}
      >
        <StatisticalEvidence
          attributeName={attributeName}
          statistics={evidence.statistics}
        />
      </Popover>
    </>
  );
}

EvidenceInfoIcon.propTypes = {
  attributeName: PropTypes.string.isRequired,
  evidence: PropTypes.shape({ statistics: PropTypes.object }),
  t: PropTypes.func.isRequired,
};

EvidenceInfoIcon.defaultProps = { evidence: null };

/**
 * Score selector with the evidence for the field and, if an activity overrides
 * the score, the original value.
 */
function ScaleCellWithEvidence({
  tableId,
  row,
  field,
  scoringSystem,
  changeAttr,
  attributeEvidenceById,
  originalAssessmentValuesByAttributeId,
  isReadOnly,
  t,
}) {
  const attribute = row.original;
  const columnId = getColumnId(attribute);
  const evidence = attributeEvidenceById[columnId]?.[field];
  const originalValue =
    originalAssessmentValuesByAttributeId[columnId]?.[field] ?? null;
  const receivesScaleScore = isScoredAttribute(attribute);
  const showOriginalValue =
    receivesScaleScore &&
    originalValue !== null &&
    attribute[field] !== originalValue;

  return (
    <RABox
      display="flex"
      justifyContent="center"
      alignItems="center"
      sx={{ width: "100%" }}
    >
      <RABox
        display="flex"
        justifyContent="center"
        alignItems="center"
        sx={{
          position: "relative",
          width: "116px",
          minHeight: showOriginalValue ? 58 : 42,
          flexDirection: "column",
        }}
      >
        <MemoScaleCell
          field={field}
          scoringSystem={scoringSystem}
          disabled={isReadOnly || !receivesScaleScore}
          commitKey={`${tableId}:${attribute.attributeId}:${field}`}
          initialValue={receivesScaleScore ? attribute[field] : null}
          emptyText={
            receivesScaleScore
              ? t("datasetAssessments.attributesTable.notRated")
              : ""
          }
          onCommit={(val) => {
            if (!receivesScaleScore) return;
            changeAttr(tableId, attribute.attributeId, {
              [field]: val,
            });
          }}
        />
        <EvidenceInfoIcon
          attributeName={attribute.name}
          evidence={evidence}
          t={t}
        />
        {showOriginalValue && (
          <OriginalValueIndicator
            originalValue={originalValue}
            field={field}
            scoringSystem={scoringSystem}
            t={t}
          />
        )}
      </RABox>
    </RABox>
  );
}

export default ScaleCellWithEvidence;
