package org.bihealth.mi.risk_assessment_api.config.demo.shared;

import org.bihealth.mi.risk_assessment_api.enums.DataType;
import org.bihealth.mi.risk_assessment_api.enums.MeasurementScale;

/**
 * Column of a demo dataset. Its counts have the same meaning as those that dataset
 * registration calculates for a file.
 *
 * @param missingRecords   records without a value
 * @param distinctValues   different values, ignoring missing ones
 * @param singletonRecords records whose value occurs only once
 */
public record DemoColumn(
        String name,
        DataType type,
        MeasurementScale scale,
        long missingRecords,
        long distinctValues,
        long singletonRecords
) {}
