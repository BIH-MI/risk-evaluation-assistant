// src/utils/MeasurementScale.js
import intervalIcon from "assets/images/icons/measurement-scales/interval.png";
import nominalIcon from "assets/images/icons/measurement-scales/nominal.png";
import ordinalIcon from "assets/images/icons/measurement-scales/ordinal.png";
import ratioIcon from "assets/images/icons/measurement-scales/ratio.png";
import unknownIcon from "assets/images/icons/measurement-scales/unknown.png";
import { DataType } from "./DataType";
import { CATEGORY_KIND } from "./detectMeasurement";

/** Statistical level of measurement; independent of the technical data type. */
export const MeasurementScale = {
  NOMINAL: "NOMINAL",
  ORDINAL: "ORDINAL",
  INTERVAL: "INTERVAL",
  RATIO: "RATIO",
  UNKNOWN: "UNKNOWN",
};

export const MeasurementScaleOptions = Object.values(MeasurementScale);

export const MEASUREMENT_SCALE_ICONS = Object.freeze({
  NOMINAL: nominalIcon,
  ORDINAL: ordinalIcon,
  INTERVAL: intervalIcon,
  RATIO: ratioIcon,
  UNKNOWN: unknownIcon,
});

const { NOMINAL, ORDINAL, INTERVAL, UNKNOWN } = MeasurementScale;

/**
 * Scales that have a meaning for a data type. True and false have no order, texts have
 * no distances, and dates have no natural zero.
 *
 * Types without an entry can have every scale: numbers can also be codes of categories,
 * and geospatial values can be geometries, pairs of coordinates, or single coordinates.
 * The backend checks the same rules, see MeasurementScale.java.
 */
const SCALES_BY_DATA_TYPE = Object.freeze({
  BOOLEAN: [NOMINAL, UNKNOWN],
  STRING: [NOMINAL, ORDINAL, UNKNOWN],
  DATE: [INTERVAL, UNKNOWN], // Only in datasets that were saved earlier.
  DATETIME: [INTERVAL, UNKNOWN],
});

/** An attribute without a scale is compatible, because nothing was stated yet. */
export function isCompatibleScale(dataType, measurementScale) {
  const compatibleScales = SCALES_BY_DATA_TYPE[dataType];
  return (
    !measurementScale ||
    !compatibleScales ||
    compatibleScales.includes(measurementScale)
  );
}

// Patterns for names as written by normalizeName. IDENTIFIER_NAME, UNIT_NAME, RATE_NAME, and
// GROUP_NAME match the end of a name, YEAR_NAME a part of it, the others the complete name.

// patient_id, Insurance.number
const IDENTIFIER_NAME =
  /\b(?:id|identifier|(?:insurance|security|passport|patient|record|phone) (?:number|no|nr))$/;

// Sex, patient_gender, sex_at_birth
const SEX_NAME = /^(?:\w+ )?(?:sex|gender)(?: at birth)?$/;

// age, therapy_duration; followed by a unit, a reference point, or the code of a
// visit: age_years, Age.at.diagnosis, age_v2
const AGE_OR_DURATION_NAME =
  /^(?:\w+ )*(?:age|duration)(?: (?:years|months|weeks|days|hours|minutes|[a-z]{1,2}\d|(?:at|in|of) .+))?$/;

// length_of_stay, time_to_event, days_since_admission
const TIME_SPAN_NAME =
  /^(?:length of stay|(?:time|years|months|weeks|days|hours|minutes) (?:since|until|to|from) .+)$/;

// number_of_children
const COUNT_NAME = /^number of .+$/;

// A unit states that the numbers are measurements: height_cm, follow_up_time_years,
// systolic_pressure_mmHg, glucose_mg_dL. A unit after a number does not describe the values:
// pain_score_90_days, tumor_over_2_cm. Temperatures are left out, because the zero of °C and
// °F is a convention.
const UNIT_NAME =
  /\b[a-z]\w* (?:mm|cm|km|mg|kg|m ?l|(?:[mun]?g|[mun]?mol) d? ?l|mm ?hg|kcal|percent|years|months|weeks|days|hours|minutes)$/;

// activity_hours_per_week, cholesterol_mmol_per_l, kg_per_m2, but not per_protocol or
// over_20_per_day
const RATE_NAME =
  /\b[a-z]\w* per (?:year|month|week|day|hour|minute|min|d ?l|[a-z]{1,2}\d?)$/;

const QUANTITY_NAMES = [
  AGE_OR_DURATION_NAME,
  TIME_SPAN_NAME,
  COUNT_NAME,
  UNIT_NAME,
  RATE_NAME,
];

// year_of_birth, diagnosis_year
const YEAR_NAME = /\byear\b/;

// Numbers that stand for groups although the name describes a quantity, e.g.
// age_at_diagnosis_group
const GROUP_NAME = /\b(?:groups?|category|categories|class|range|code)$/;

/**
 * Writes Age.at.diagnosis, age_at_diagnosis and ageAtDiagnosis as "age at diagnosis". This
 * also separates the letters of a unit: mmHg becomes "mm hg".
 */
const normalizeName = (name) =>
  String(name ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[\W_]+/g, " ")
    .trim()
    .toLowerCase();

/**
 * Suggests a measurement scale if data type, attribute name, or values identify it.
 *
 * Without such evidence, a number can be an identifier (nominal), a category code
 * (ordinal), or a quantity (interval or ratio), and text can hold ordered or unordered
 * categories. The scale then stays unknown until a user selects it.
 *
 * @param {Object} attribute
 * @param {string} attribute.dataType
 * @param {string} [attribute.name]
 * @param {string|null} [attribute.categoryKind] - See detectCategoryKind.
 */
export function suggestMeasurementScale({ dataType, name, categoryKind }) {
  if (dataType === DataType.BOOLEAN) return MeasurementScale.NOMINAL;
  if (dataType === DataType.DATETIME) return MeasurementScale.INTERVAL;

  const words = normalizeName(name);
  if (IDENTIFIER_NAME.test(words) || SEX_NAME.test(words)) {
    return MeasurementScale.NOMINAL;
  }

  const isNumeric =
    dataType === DataType.INTEGER || dataType === DataType.DECIMAL;
  // Numbers can also be codes, whatever else the name says: groups, or 0 for no and 1 for yes.
  const isCode =
    GROUP_NAME.test(words) || categoryKind === CATEGORY_KIND.YES_NO;
  if (isNumeric && !isCode) {
    if (QUANTITY_NAMES.some((pattern) => pattern.test(words))) {
      return MeasurementScale.RATIO;
    }
    // The calendar has no natural zero. The values are checked as well, because the numbers
    // of a study_year can also be 1, 2, and 3.
    if (YEAR_NAME.test(words) && categoryKind === CATEGORY_KIND.CALENDAR_YEAR) {
      return MeasurementScale.INTERVAL;
    }
  }

  if (dataType === DataType.STRING) {
    if (categoryKind === CATEGORY_KIND.YES_NO) return MeasurementScale.NOMINAL;
    if (categoryKind === CATEGORY_KIND.ORDERED) return MeasurementScale.ORDINAL;
  }
  return MeasurementScale.UNKNOWN;
}
