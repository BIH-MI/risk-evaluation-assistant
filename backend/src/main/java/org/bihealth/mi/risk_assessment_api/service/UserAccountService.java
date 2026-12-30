package org.bihealth.mi.risk_assessment_api.service;

import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.exception.RefusedActionException;
import org.bihealth.mi.risk_assessment_api.model.Shareable;
import org.bihealth.mi.risk_assessment_api.model.account.UserAccount;
import org.bihealth.mi.risk_assessment_api.repository.account.UserAccountRepository;
import org.keycloak.representations.idm.UserRepresentation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Decides which Keycloak account a user name in the records of REA belongs to.
 *
 * <p>A name is linked to the first account that uses it, either by signing in or because a
 * record is shared with it. No other account can use the name from then on. The link can
 * only be changed in the database, because REA cannot find out whether two accounts belong
 * to the same person.</p>
 */
@Service
@Transactional
@RequiredArgsConstructor
public class UserAccountService {
    private static final Logger log = LoggerFactory.getLogger(UserAccountService.class);

    private final UserAccountRepository userAccountRepository;
    private final KeycloakUserService keycloakUserService;

    /**
     * Returns the name that REA uses for an account. The first call links both.
     *
     * @param accountId    permanent ID of the Keycloak account
     * @param keycloakName current name of the account in Keycloak
     * @throws RefusedActionException if the name belongs to another account, or if records
     *                                use it and nobody has confirmed whose name it is
     */
    public String getUsername(String accountId, String keycloakName) {
        return userAccountRepository.findById(accountId)
                .map(UserAccount::getUsername)
                .orElseGet(() -> link(accountId, keycloakName));
    }

    private String link(String accountId, String keycloakName) {
        if (!userAccountRepository.findUnlinkedUsernames().contains(keycloakName)) {
            userAccountRepository.linkIfAbsent(accountId, keycloakName);
        }
        return userAccountRepository.findById(accountId)
                .map(UserAccount::getUsername)
                .orElseThrow(() -> {
                    log.warn("The user name '{}' is already in use, but not linked to the account {}.",
                            keycloakName, accountId);
                    return new RefusedActionException("ACCOUNT_NAME_IN_USE",
                            "The user name '" + keycloakName + "' is already in use, but not linked to this account.");
                });
    }

    /**
     * Returns the permanent ID of the Keycloak account that a name in the records belongs to.
     */
    @Transactional(readOnly = true)
    public String getAccountId(String username) {
        return userAccountRepository.findByUsername(username)
                .map(UserAccount::getAccountId)
                .orElseThrow(() -> new IllegalStateException(
                        "The user name '" + username + "' is not linked to an account."));
    }

    /**
     * Shares a record with the given users. Users who are new for this record must have an
     * account; the existing ones are kept in any case.
     *
     * @param usernames all users of the record; null keeps the current ones
     */
    public void share(Shareable record, Collection<String> usernames) {
        if (usernames == null) {
            return;
        }
        Set<String> currentUsernames = Set.copyOf(record.getSharedUsernames());
        record.shareWith(usernames.stream()
                .map(username -> currentUsernames.contains(username) ? username : requireUser(username))
                .toList());
    }

    private String requireUser(String username) {
        if (userAccountRepository.existsByUsername(username)) {
            return username;
        }
        UserRepresentation account = keycloakUserService.getUserByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException(
                        "There is no user with the name '" + username + "'."));
        return getUsername(account.getId(), username);
    }

    /**
     * Searches users by name or e-mail address.
     *
     * @return the accounts by their REA name. Accounts whose name is used by somebody else
     *         are left out, because sharing a record with this name would reach that person.
     */
    @Transactional(readOnly = true)
    public Map<String, UserRepresentation> searchUsers(String search) {
        List<UserRepresentation> accounts = keycloakUserService.findUsersByName(search);

        Map<String, String> usernamesById = new HashMap<>();
        userAccountRepository.findAllById(accounts.stream().map(UserRepresentation::getId).toList())
                .forEach(account -> usernamesById.put(account.getAccountId(), account.getUsername()));
        Set<String> usedNames = new HashSet<>(userAccountRepository.findUnlinkedUsernames());
        userAccountRepository.findByUsernameIn(accounts.stream().map(UserRepresentation::getUsername).toList())
                .forEach(account -> usedNames.add(account.getUsername()));

        Map<String, UserRepresentation> users = new LinkedHashMap<>();
        for (UserRepresentation account : accounts) {
            String username = usernamesById.get(account.getId());
            if (username != null) {
                users.put(username, account);
            } else if (!usedNames.contains(account.getUsername())) {
                users.put(account.getUsername(), account);
            }
        }
        return users;
    }

    /**
     * Returns the accounts that the given names are linked to. Names without a link and
     * accounts that were deleted in Keycloak are left out.
     */
    @Transactional(readOnly = true)
    public Map<String, UserRepresentation> findUsers(Collection<String> usernames) {
        Map<String, UserRepresentation> users = new LinkedHashMap<>();
        for (UserAccount link : userAccountRepository.findByUsernameIn(usernames)) {
            keycloakUserService.getUserById(link.getAccountId())
                    .ifPresent(account -> users.put(link.getUsername(), account));
        }
        return users;
    }
}
