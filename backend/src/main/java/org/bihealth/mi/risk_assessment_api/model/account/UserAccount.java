package org.bihealth.mi.risk_assessment_api.model.account;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

/**
 * Links a user name of REA to exactly one Keycloak account.
 *
 * <p>Records name their owner and the users they are shared with. A name alone does not
 * identify a person, because it can be registered again after an account was deleted. The
 * ID of an account never changes and is never used again.</p>
 *
 * <p>Rows are written by UserAccountRepository only, see there.</p>
 */
@Getter
@Entity
@Table(name = "user_accounts")
public class UserAccount {

    // ID of the Keycloak account, which its access tokens contain as "sub".
    @Id
    @Column(name = "account_id")
    private String accountId;

    // Stays the same if the account is renamed in Keycloak, like the names in the records.
    @Column(name = "username", nullable = false, unique = true)
    private String username;
}
