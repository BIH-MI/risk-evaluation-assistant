import { apiUrl, handleApiError } from "api/httpClient";
import i18n from "i18n";

export async function fetchConfigurationsApi(token) {
  const res = await fetch(`${apiUrl}/api/configurations`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok)
    await handleApiError(res, i18n.t("configurations.alerts.loadError"));
  return res.json();
}

export async function fetchConfigurationApi(id, token) {
  const res = await fetch(`${apiUrl}/api/configurations/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) await handleApiError(res, `Failed to load configuration ${id}`);
  return res.json();
}

/**
 * Loads the content that an administrator edits: the draft or, if there is none, the
 * published version.
 */
export async function fetchConfigurationDraftApi(id, token) {
  const res = await fetch(`${apiUrl}/api/configurations/${id}/draft`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) await handleApiError(res, `Failed to load configuration ${id}`);
  return res.json();
}

export async function createConfigurationApi(configData, token) {
  const res = await fetch(`${apiUrl}/api/configurations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(configData),
  });
  if (!res.ok) await handleApiError(res, "Failed to create configuration");
  return res.json();
}

export async function forkConfigurationApi(id, newConfigName, token) {
  const res = await fetch(
    `${apiUrl}/api/configurations/${id}/fork?newConfigName=${encodeURIComponent(
      newConfigName
    )}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok)
    await handleApiError(res, i18n.t("configurations.alerts.forkError"));
  return res.json();
}

/** Saves the content as a draft. A published version stays in use. */
export async function saveConfigurationDraftApi(id, payload, token) {
  const res = await fetch(`${apiUrl}/api/configurations/${id}/draft`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) await handleApiError(res, "Failed to save the draft");
  return res.json();
}

/** Saves the content of a draft and publishes it. */
export async function publishConfigurationApi(id, payload, token) {
  const res = await fetch(`${apiUrl}/api/configurations/${id}/publish`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) await handleApiError(res, "Failed to publish configuration");
  return res.json();
}

export async function archiveConfigurationApi(id, token) {
  const res = await fetch(`${apiUrl}/api/configurations/${id}/archive`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok)
    await handleApiError(res, i18n.t("configurations.alerts.archiveError"));
  return res.json();
}

export async function setDefaultConfigurationApi(id, token) {
  const res = await fetch(`${apiUrl}/api/configurations/${id}/default`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok)
    await handleApiError(res, i18n.t("configurations.alerts.setDefaultError"));
  return res.json();
}

export async function deleteConfigurationApi(id, token) {
  const res = await fetch(`${apiUrl}/api/configurations/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) await handleApiError(res, "Failed to delete configuration");
  return true;
}
