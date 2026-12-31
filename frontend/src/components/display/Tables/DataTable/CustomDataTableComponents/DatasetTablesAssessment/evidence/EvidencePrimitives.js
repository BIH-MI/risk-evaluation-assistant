import React from "react";
import { alpha } from "@mui/material/styles";
import RABox from "components/layout/RABox";
import RATypography from "components/display/RATypography";

/** Dark surface in both themes, like a tooltip. */
export const evidencePaperProps = {
  sx: ({ palette, shadows }) => ({
    "--evidence-muted": alpha(palette.white.main, 0.88),
    "--evidence-heading": palette.white.main,
    "--evidence-value": "#F8FAFC",
    maxWidth: "min(380px, 80vw)",
    bgcolor: palette.grey[900],
    color: palette.white.main,
    border: `1px solid ${alpha(palette.white.main, 0.18)}`,
    borderRadius: "10px",
    p: "10px 12px",
    boxShadow: shadows[8],
    textAlign: "left",
  }),
};

export function EvidenceTooltipContainer({ children }) {
  return (
    <RABox
      sx={{
        width: 300,
        maxWidth: "min(380px, 80vw)",
        display: "flex",
        flexDirection: "column",
        gap: 1.25,
        textAlign: "left",
        alignItems: "stretch",
        minWidth: 0,
      }}
    >
      {children}
    </RABox>
  );
}

export function EvidenceSection({ title, children }) {
  return (
    <RABox
      component="section"
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 0.75,
        minWidth: 0,
      }}
    >
      <RATypography
        variant="caption"
        color="inherit"
        fontWeight="bold"
        display="block"
        sx={{
          fontSize: "0.875rem",
          fontWeight: 700,
          lineHeight: 1.3,
          letterSpacing: "0.01em",
          color: "var(--evidence-heading, inherit)",
          overflowWrap: "anywhere",
        }}
      >
        {title}
      </RATypography>
      <RABox
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
          minWidth: 0,
        }}
      >
        {children}
      </RABox>
    </RABox>
  );
}

export function EvidenceMetricRow({ label, value }) {
  return (
    <RABox
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 2,
        width: "100%",
        minWidth: 0,
      }}
    >
      <RATypography
        variant="caption"
        color="inherit"
        display="block"
        sx={{
          flex: "1 1 auto",
          minWidth: 0,
          fontSize: "0.8125rem",
          lineHeight: 1.4,
          color: "var(--evidence-muted, inherit)",
          overflowWrap: "anywhere",
        }}
      >
        {label}
      </RATypography>
      <RATypography
        variant="caption"
        color="inherit"
        fontWeight="medium"
        display="block"
        sx={{
          flex: "0 1 auto",
          minWidth: 0,
          fontSize: "0.8125rem",
          fontWeight: 600,
          lineHeight: 1.4,
          textAlign: "right",
          // Otherwise, RABox would use the dark text color of the theme.
          color: "var(--evidence-value, #F8FAFC)",
          // Aligned digits make values easy to compare across rows.
          fontVariantNumeric: "tabular-nums",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </RATypography>
    </RABox>
  );
}
