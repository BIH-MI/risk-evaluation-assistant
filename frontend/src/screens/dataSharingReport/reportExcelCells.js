import { isBlankValue } from "./reportDataUtils";

/**
 * Light tints of the theme and chart colors of the report, so that dark text on them
 * stays readable.
 */
export const EXCEL_COLORS = Object.freeze({
  header: "D0E5E4",
  section: "F0F2F5",
  positive: "DBEFDC",
  neutral: "ECECEC",
  negative: "FDD9D7",
});

export const PERCENTAGE_FORMAT = "0.00%";

export const textCell = (text, style) => ({ t: "s", v: text, style });

/**
 * Excel shows the number in the given format but keeps the exact value. Without a format,
 * it shows the number as it is.
 */
export const numberCell = (value, format, style) =>
  isBlankValue(value) || !Number.isFinite(Number(value))
    ? null
    : { t: "n", v: Number(value), z: format, style };

/** A number in a list of labels and values stays next to its label. */
export const numberValueCell = (value, format) =>
  numberCell(value, format, { align: "left" });

export const percentageValueCell = (fraction) =>
  numberValueCell(fraction, PERCENTAGE_FORMAT);

export const headerCell = (text = "") =>
  textCell(text, { bold: true, fill: EXCEL_COLORS.header });

export const sectionCell = (text = "") =>
  textCell(text, { bold: true, fill: EXCEL_COLORS.section });
