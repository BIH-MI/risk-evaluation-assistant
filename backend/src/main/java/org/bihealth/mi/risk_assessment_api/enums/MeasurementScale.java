package org.bihealth.mi.risk_assessment_api.enums;

/**
 * Statistical level of measurement of a dataset attribute.
 *
 * <p>The scale is independent of the technical {@link DataType}: a numeric
 * patient identifier is nominal, and an integer education level is ordinal.</p>
 */
public enum MeasurementScale {
    NOMINAL,
    ORDINAL,
    INTERVAL,
    RATIO,
    // The scale could not be inferred reliably and was not set by a user.
    UNKNOWN;

    /**
     * Tells whether the scale has a meaning for attributes of a data type.
     *
     * <p>True and false have no order, texts have no distances, and dates have no
     * natural zero. Numbers can have every scale, because they can also be codes of
     * categories. Geospatial attributes are not restricted: they can hold geometries,
     * pairs of coordinates, or single coordinates.</p>
     *
     * <p>The forms use the same rules, see MeasurementScale.js in the frontend.</p>
     */
    public boolean isCompatibleWith(DataType dataType) {
        if (this == UNKNOWN) {
            return true;
        }
        return switch (dataType) {
            case BOOLEAN -> this == NOMINAL;
            case STRING -> this == NOMINAL || this == ORDINAL;
            case DATE, DATETIME -> this == INTERVAL;
            case INTEGER, DECIMAL, GEOSPATIAL -> true;
        };
    }
}
