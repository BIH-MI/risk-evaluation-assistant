package org.bihealth.mi.risk_assessment_api.model;

import java.util.Collection;
import java.util.Set;

/**
 * A record that belongs to one user and can be shared with others.
 */
public interface Shareable {

    String getCreatorUsername();

    Set<String> getSharedUsernames();

    /**
     * Replaces the users this record is shared with.
     *
     * @param usernames new users; null keeps the current ones
     */
    default void shareWith(Collection<String> usernames) {
        if (usernames != null) {
            getSharedUsernames().clear();
            getSharedUsernames().addAll(usernames);
        }
    }
}
