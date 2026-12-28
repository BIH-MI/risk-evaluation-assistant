package org.bihealth.mi.risk_assessment_api.exception;

import lombok.Getter;

/**
 * Thrown if a rule of REA does not allow an action in the current state of a record.
 *
 * <p>The frontend recognizes the code and explains the reason in the language of the
 * user. Other clients can use the message.</p>
 */
@Getter
public class RefusedActionException extends RuntimeException {

    private final String code;

    public RefusedActionException(String code, String message) {
        super(message);
        this.code = code;
    }
}
