import colors from "assets/theme/base/colors";

/**
 * Returns the color for the name of a risk class.
 *
 * @param {string} label - Name of the class, for example "HIGH".
 * @param {Object} [options]
 * @param {boolean} [options.isProtection=false] - For protective categories, high classes
 *                  are green and low classes are red.
 * @returns {string} Hexadecimal color.
 */
export const getRiskColor = (label, options = {}) => {
  const { isProtection = false } = options;
  const l = String(label || "").toUpperCase();

  // Neutral values
  if (
    l.includes("ZERO") ||
    l.includes("INFORMATIONAL") ||
    l.includes("N/A")
    // "NONE" is not neutral: without any protection, the color is red (see below).
  ) {
    return "#9e9e9e"; // Grey
  }

  // Question weights
  if (l.includes("WEIGHT")) {
    if (isProtection) {
      if (l.includes("CRITICAL") || l.includes("SEVERE") || l.includes("10"))
        return "#2e7d32"; // Dark Green
      if (l.includes("SIGNIFICANT") || l.includes("HIGH") || l.includes("5"))
        return "#4caf50"; // Green
      if (l.includes("MODERATE") || l.includes("DOUBLE") || l.includes("3"))
        return "#81c784"; // Light Green
      if (l.includes("MINIMAL") || l.includes("STANDARD") || l.includes("1"))
        return "#c8e6c9"; // Very Light Green
    } else {
      if (l.includes("CRITICAL") || l.includes("SEVERE") || l.includes("10"))
        return "#c62828"; // Dark Red
      if (l.includes("SIGNIFICANT") || l.includes("HIGH") || l.includes("5"))
        return "#f44336"; // Red
      if (l.includes("MODERATE") || l.includes("DOUBLE") || l.includes("3"))
        return "#ff9800"; // Orange
      if (l.includes("MINIMAL") || l.includes("STANDARD") || l.includes("1"))
        return "#ffeb3b"; // Yellow
    }
  }

  // Risk classes
  if (isProtection) {
    if (
      l.includes("MAX") ||
      l.includes("HIGH") ||
      l.includes("CRITICAL") ||
      l.includes("SEVERE") ||
      l.includes("SIGNIFICANT")
    ) {
      return colors.success?.main || "#4caf50"; // Green
    }
    if (
      l.includes("MEDIUM") ||
      l.includes("MODERATE") ||
      l.includes("DOUBLE") ||
      l.includes("ATTENTION")
    ) {
      return colors.warning?.main || "#ff9800"; // Orange
    }
    if (
      l.includes("LOW") ||
      l.includes("MINIMAL") ||
      l.includes("NONE") ||
      l.includes("STANDARD") ||
      l.includes("SLIGHT")
    ) {
      return colors.error?.main || "#f44336"; // Red
    }
  } else {
    if (
      l.includes("COMPLIANT") ||
      l.includes("SAFE") ||
      l.includes("ACCEPTABLE") ||
      l.includes("NO RISK") ||
      l.includes("NO_RISK") ||
      l.includes("STABLE")
    ) {
      return "#dddddd"; // Light Grey
    }
    if (
      l.includes("LOW") ||
      l.includes("SLIGHT") ||
      l.includes("MINIMAL") ||
      l.includes("STANDARD")
    ) {
      return colors.success?.main || "#4caf50"; // Green
    }
    if (
      l.includes("MODERATE") ||
      l.includes("MEDIUM") ||
      l.includes("REVIEW") ||
      l.includes("WARNING") ||
      l.includes("NEEDS") ||
      l.includes("ATTENTION") ||
      l.includes("DOUBLE")
    ) {
      return colors.warning?.main || "#ff9800"; // Orange
    }
    if (
      l.includes("HIGH") ||
      l.includes("RISK") ||
      l.includes("CRITICAL") ||
      l.includes("UNACCEPTABLE") ||
      l.includes("SEVERE") ||
      l.includes("SIGNIFICANT") ||
      l.includes("MAX")
    ) {
      return colors.error?.main || "#f44336"; // Red
    }
  }

  return "#dddddd";
};
