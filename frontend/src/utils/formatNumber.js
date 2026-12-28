import i18n from "i18n";

const isFiniteNumber = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

/** Formats a number in the current language with up to two decimals. */
export const formatNumber = (value) =>
  isFiniteNumber(value)
    ? new Intl.NumberFormat(i18n.language, {
        maximumFractionDigits: 2,
      }).format(Number(value))
    : "—";

const SMALLEST_SHOWN_FRACTION = 0.0001;

/**
 * Formats a fraction as a percentage with up to two decimals, e.g. 0.075 as
 * "7.5%" in English and "7,5 %" in German. Only a real zero is shown as "0%".
 */
export const formatPercentage = (value) => {
  if (!isFiniteNumber(value)) return "—";

  const { format } = new Intl.NumberFormat(i18n.language, {
    style: "percent",
    maximumFractionDigits: 2,
  });
  const fraction = Number(value);
  return fraction > 0 && fraction < SMALLEST_SHOWN_FRACTION / 2
    ? `< ${format(SMALLEST_SHOWN_FRACTION)}`
    : format(fraction);
};

/**
 * Formats a fraction as a percentage with exactly one decimal, e.g. 0.0877 as "8.8%" in
 * English and "8,8 %" in German.
 */
export const formatShare = (value) =>
  isFiniteNumber(value)
    ? new Intl.NumberFormat(i18n.language, {
        style: "percent",
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(Number(value))
    : "—";
