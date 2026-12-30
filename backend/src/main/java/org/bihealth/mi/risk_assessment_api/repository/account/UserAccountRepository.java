package org.bihealth.mi.risk_assessment_api.repository.account;

import org.bihealth.mi.risk_assessment_api.model.account.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface UserAccountRepository extends JpaRepository<UserAccount, String> {

    boolean existsByUsername(String username);

    Optional<UserAccount> findByUsername(String username);

    List<UserAccount> findByUsernameIn(Collection<String> usernames);

    /**
     * Links a name to an account. Nothing happens if one of them already has a link. This
     * also covers the first requests of a new account, which can arrive at the same time.
     */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO user_accounts (account_id, username) VALUES (:accountId, :username)
            ON CONFLICT DO NOTHING
            """)
    void linkIfAbsent(@Param("accountId") String accountId, @Param("username") String username);

    /**
     * Lists the names of owners, other users and reviewers in the records that are not
     * linked to an account. Such records come from versions of REA without these links.
     */
    @Query(nativeQuery = true, value = """
            SELECT username FROM (
                SELECT creator_username AS username FROM datasets
                UNION SELECT creator_username FROM recipients
                UNION SELECT creator_username FROM base_assessment
                UNION SELECT creator_username FROM data_sharing_activities
                UNION SELECT username FROM dataset_shared_users
                UNION SELECT username FROM recipient_shared_users
                UNION SELECT username FROM sharing_activity_shared_users
                UNION SELECT username FROM activity_review_entries
            ) AS used_names
            WHERE username NOT IN (SELECT username FROM user_accounts)
            """)
    Set<String> findUnlinkedUsernames();
}
