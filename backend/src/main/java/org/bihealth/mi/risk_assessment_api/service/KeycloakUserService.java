package org.bihealth.mi.risk_assessment_api.service;


import jakarta.ws.rs.NotFoundException;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.UsersResource;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

/**
 * Reads user accounts from Keycloak, e.g. to find users for sharing. It does not handle the
 * sign-in.
 */
@Service
public class KeycloakUserService {

    private final Keycloak keycloak;

    @Value("${keycloak.realm}")
    private String realm;

    public KeycloakUserService(Keycloak keycloak) {
        this.keycloak = keycloak;
    }

    /**
     * Returns a part of all users in the realm.
     *
     * @param first position of the first user
     * @param max   maximum number of users
     */
    public List<UserRepresentation> listUsers(int first, int max) {
        return keycloak
                .realm(realm)
                .users()
                .list(first, max);
    }

    /**
     * Searches users by user name, first name, last name, or e-mail address.
     */
    public List<UserRepresentation> findUsersByName(String search) {
        UsersResource usersResource = keycloak.realm(realm).users();
        return usersResource.search(search, 0, 100);
    }

    /**
     * Returns the user with exactly this name, if there is one.
     */
    public Optional<UserRepresentation> getUserByUsername(String username) {
        // The name is compared again, because Keycloak ignores the case and empty names.
        return keycloak
                .realm(realm)
                .users()
                .searchByUsername(username, true)
                .stream()
                .filter(user -> user.getUsername().equals(username))
                .findFirst();
    }

    /**
     * Returns the user with this permanent account ID, if the account still exists.
     */
    public Optional<UserRepresentation> getUserById(String accountId) {
        try {
            return Optional.of(keycloak.realm(realm).users().get(accountId).toRepresentation());
        } catch (NotFoundException e) {
            return Optional.empty();
        }
    }
}
