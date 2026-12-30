package org.bihealth.mi.risk_assessment_api.controller;

import org.bihealth.mi.risk_assessment_api.service.UserAccountService;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * REST controller for fetching user information from the Keycloak identity provider.
 *
 * <p>The endpoints expose only the small user shape needed by sharing controls
 * in the UI. Authentication and user lookup remain delegated to Keycloak;
 * {@link UserAccountService} adds the names that REA uses for the accounts.</p>
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserAccountService userAccountService;

    /**
     * Creates the controller with the Keycloak-backed lookup service.
     */
    public UserController(UserAccountService userAccountService) {
        this.userAccountService = userAccountService;
    }

    /**
     * Retrieves a list of users from Keycloak, optionally filtered by a search string.
     *
     * @param search An optional string to filter users by username, first name, or last name.
     * @return A ResponseEntity containing a list of users with a limited set of fields.
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getUsers(
            @RequestParam(value = "search", required = false, defaultValue = "") String search
    ) {
        return ResponseEntity.ok(toResponse(userAccountService.searchUsers(search)));
    }

    /**
     * Retrieves user details for a given list of usernames in a single batch request.
     *
     * @param usernames A list of usernames to fetch from Keycloak.
     * @return A ResponseEntity containing a list of user details.
     */
    @PostMapping(
            path = "/batch",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    public ResponseEntity<List<Map<String, Object>>> getUsersByUsernames(
            @RequestBody List<String> usernames
    ) {
        return ResponseEntity.ok(toResponse(userAccountService.findUsers(usernames)));
    }

    /**
     * Returns only fields the UI needs for display/search. The admin account is hidden
     * because it is a setup/system identity, not a share target.
     */
    private List<Map<String, Object>> toResponse(Map<String, UserRepresentation> accountsByUsername) {
        List<Map<String, Object>> users = new ArrayList<>();
        accountsByUsername.forEach((username, account) -> {
            if ("admin".equalsIgnoreCase(username)) {
                return;
            }
            Map<String, Object> user = new HashMap<>();
            user.put("username", username);
            user.put("firstName", account.getFirstName());
            user.put("lastName", account.getLastName());
            users.add(user);
        });
        return users;
    }
}
