import i18n from "i18n";
import { hasUserRole } from "utils/auth";

const LANGUAGES = ["en", "de"];

/**
 * Switches to the language of the user's Keycloak profile. Users without a preferred
 * language keep the detected one.
 */
export function applyPreferredLanguage(user) {
  const language = user?.profile?.locale;
  if (LANGUAGES.includes(language)) i18n.changeLanguage(language);
}

/**
 * Saves the language in the user's Keycloak profile, which decides at the next sign-in.
 *
 * Keycloak allows this to all registered users, but not to imported ones without the
 * default roles. Their language is only kept in the browser, as it is if saving fails.
 */
export async function savePreferredLanguage(language, user) {
  if (!hasUserRole(user, "manage-account", "account")) return;

  const url = `${process.env.REACT_APP_OIDC_AUTHORITY}/account`;
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${user.access_token}`,
    "Content-Type": "application/json",
  };

  try {
    const response = await fetch(`${url}?userProfileMetadata=false`, {
      headers,
    });
    if (!response.ok) return;

    // Keycloak replaces the complete profile, so the other details are sent back, too.
    const profile = await response.json();
    await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        ...profile,
        attributes: { ...profile.attributes, locale: [language] },
      }),
    });
  } catch {
    // REA has already changed its language.
  }
}
