package org.bihealth.mi.risk_assessment_api.exception;

/**
 * Thrown if a request is based on an outdated version of a record.
 */
public class StaleVersionException extends RuntimeException {

    public static final String MESSAGE = "This record was changed in the meantime.";

    public StaleVersionException() {
        super(MESSAGE);
    }
}
