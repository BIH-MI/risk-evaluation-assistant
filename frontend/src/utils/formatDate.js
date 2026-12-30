const isValidDate = (date) => !Number.isNaN(date.getTime());

/** Formats a calendar date such as "2026-05-31"; returns "" without a valid date. */
export function formatDate(value, language) {
  if (!value) return "";
  // Without a time, browsers read the date as UTC and may show the previous day.
  const date = new Date(
    String(value).includes("T") ? value : `${value}T00:00:00`
  );
  return isValidDate(date) ? date.toLocaleDateString(language) : "";
}

/**
 * Formats a timestamp in local time; returns "" without a valid timestamp.
 *
 * Timestamps of older records have no time zone. They are shown as they were recorded.
 */
export function formatDateTime(value, language, dateStyle = "medium") {
  if (!value) return "";
  const date = new Date(value);
  return isValidDate(date)
    ? date.toLocaleString(language, { dateStyle, timeStyle: "short" })
    : "";
}
