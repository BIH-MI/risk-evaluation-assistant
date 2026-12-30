package org.bihealth.mi.risk_assessment_api.config.demo.shared;

import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.repository.account.UserAccountRepository;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Links the user names of the demo records to the demo accounts.
 *
 * <p>The IDs are those of the accounts in keycloak/realm-config-local.json. The accounts do
 * not exist in other realms. There, the links prevent that somebody registers one of the
 * names and becomes the owner of the demo records.</p>
 */
@Component
@RequiredArgsConstructor
public class DemoAccountSeeder {

    private static final Map<String, String> ACCOUNT_IDS_BY_USERNAME = Map.of(
            "user", "33c38b19-b86d-4253-a27a-16994820885c",
            "anna.mueller", "2c4027bc-223e-48ee-9387-3a717a52a3d4",
            "max.mustermann", "1f819788-f5f3-4bbc-bd89-948152cd6bda",
            "sophie.becker", "c1c69e18-1f5d-4dc6-a617-009bd83b6981"
    );

    private final UserAccountRepository userAccountRepository;

    public void ensureLinks() {
        ACCOUNT_IDS_BY_USERNAME.forEach((username, accountId) ->
                userAccountRepository.linkIfAbsent(accountId, username));
    }
}
