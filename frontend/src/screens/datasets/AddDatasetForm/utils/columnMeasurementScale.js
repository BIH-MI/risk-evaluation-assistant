import {
  MeasurementScale,
  isCompatibleScale,
  suggestMeasurementScale,
} from "utils/MeasurementScale";

/**
 * Returns the scale of a column after its data type was changed.
 *
 * A scale that still fits is kept, and so is every scale that the user has selected. If
 * the latter no longer fits, the form marks it, and the user has to correct it. Only a
 * suggestion is replaced without asking.
 */
export function getScaleAfterTypeChange(column, dataType) {
  const { measurementScale, isScaleSuggested, columnKey, categoryKind } =
    column;
  const isKept =
    !isScaleSuggested ||
    (measurementScale !== MeasurementScale.UNKNOWN &&
      isCompatibleScale(dataType, measurementScale));

  return isKept
    ? measurementScale
    : suggestMeasurementScale({
        dataType,
        // The original header, so renaming an attribute does not change its scale.
        name: columnKey,
        categoryKind,
      });
}
