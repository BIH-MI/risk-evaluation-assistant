package org.bihealth.mi.risk_assessment_api.model.assessment;

import java.util.Arrays;
import java.util.List;

/**
 * Rating of one column: the one of a dataset assessment, or the one of an activity, which
 * can deviate from it.
 */
public interface AttributeRating {

    boolean isDirectIdentifier();

    Double getSensitivity();

    Double getReplicability();

    Double getAvailability();

    Double getDistinguishability();

    default boolean hasAllScores() {
        return getSensitivity() != null && getReplicability() != null
                && getAvailability() != null && getDistinguishability() != null;
    }

    /**
     * Lists the values of the rating, so that two ratings can be compared.
     */
    default List<Object> ratingValues() {
        return Arrays.asList(isDirectIdentifier(), getSensitivity(),
                getReplicability(), getAvailability(), getDistinguishability());
    }
}
