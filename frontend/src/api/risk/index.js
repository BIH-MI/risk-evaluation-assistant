import { apiUrl, handleApiError } from "api/httpClient";

export async function calculateTotalRiskApi(payload, token) {
  const res = await fetch(`${apiUrl}/api/risk/calculate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    await handleApiError(res, "Failed to calculate risk");
  }

  return res.json();
}

/** Lists the recommendations that a configuration draft can produce. */
export async function previewRiskOutcomesApi(configurationDraft, token) {
  const res = await fetch(`${apiUrl}/api/risk/outcomes`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(configurationDraft),
  });

  if (!res.ok) {
    await handleApiError(res, "Failed to preview assessment outcomes");
  }

  return res.json();
}
