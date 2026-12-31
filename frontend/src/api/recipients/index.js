import { apiUrl, handleApiError } from "api/httpClient";

export async function fetchRecipientsApi(token) {
    const response = await fetch(`${apiUrl}/api/recipients`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
        await handleApiError(response, "Failed to fetch recipients");
    }
    return response.json();
}

export async function fetchRecipientApi(id, token) {
    const response = await fetch(`${apiUrl}/api/recipients/${id}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
        await handleApiError(response, `Failed to fetch recipient ${id}`);
    }
    return response.json();
}

/** Counts the assessments and activities that are deleted with a recipient. */
export async function fetchRecipientDeletionImpactApi(id, token) {
    const response = await fetch(`${apiUrl}/api/recipients/${id}/deletion-impact`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
        await handleApiError(response, "Failed to fetch the dependent records");
    }
    return response.json();
}

export async function addRecipientApi(newRecipient, token) {
    const resp = await fetch(`${apiUrl}/api/recipients`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newRecipient),
    });
    if (!resp.ok) await handleApiError(resp, "Failed to add recipient");
    return resp.json();
}

/** Creates a copy of the version of a recipient that the user has seen. */
export async function copyRecipientApi(id, version, name, token) {
    const resp = await fetch(`${apiUrl}/api/recipients/${id}/copy`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ version, name }),
    });
    if (!resp.ok) await handleApiError(resp, "Failed to copy recipient");
    return resp.json();
}

export async function updateRecipientApi(id, updated, token) {
    const resp = await fetch(`${apiUrl}/api/recipients/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updated),
    });
    if (!resp.ok) await handleApiError(resp, "Failed to update recipient");
    return resp.json();
}

/** Deletes the version of a recipient that the user has seen. */
export async function deleteRecipientApi(id, version, token) {
    const resp = await fetch(`${apiUrl}/api/recipients/${id}?version=${version}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) await handleApiError(resp, "Failed to delete recipient");
    return resp.ok;
}
