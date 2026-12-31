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
 * REST endpoints for finding the users with whom records can be shared.
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserAccountService userAccountService;

    public UserController(UserAccountService userAccountService) {
        this.userAccountService = userAccountService;
    }

    /**
     * Searches users by name or e-mail address.
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getUsers(
            @RequestParam(value = "search", required = false, defaultValue = "") String search
    ) {
        return ResponseEntity.ok(toResponse(userAccountService.searchUsers(search)));
    }

    /**
     * Returns the accounts of the given user names.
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
     * Returns only the fields that the client needs. The account "admin" is left out, because
     * records are not shared with it.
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
