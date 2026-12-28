import { apiUrl, handleApiError } from "api/httpClient";

/** GET /api/data-sharing-activities */
export async function fetchDataSharingActivitiesApi(token) {
    const response = await fetch(`${apiUrl}/api/data-sharing-activities`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}`},
    });

    if (!response.ok) {
        await handleApiError(response, "Failed to fetch data sharing activities");
    }
    return response.json();
}

/** GET /api/data-sharing-activities/{id} */
export async function fetchDataSharingActivityByIdApi(id, token) {
    const response = await fetch(`${apiUrl}/api/data-sharing-activities/${id}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
        await handleApiError(response, `Failed to fetch data sharing activity ${id}`);
    }
    return response.json();
}

/** POST /api/data-sharing-activities */
export async function createDataSharingActivityApi(newActivity, token) {
    const response = await fetch(`${apiUrl}/api/data-sharing-activities`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newActivity),
    });

    if (!response.ok) {
        await handleApiError(response, "Failed to create data sharing activity");
    }

    return response.json();
}

/** PUT /api/data-sharing-activities/{id} */
export async function updateDataSharingActivityApi(id, updatedActivity, token) {
    const response = await fetch(`${apiUrl}/api/data-sharing-activities/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedActivity),
    });

    if (!response.ok) {
        await handleApiError(response, `Failed to update data sharing activity ${id}`);
    }

    return response.json();
}

/**
 * PUT /api/data-sharing-activities/{id}/manual-threshold
 *
 * @param {Object} change - {version, manualRiskThreshold}; null removes the saved threshold
 */
export async function updateManualRiskThresholdApi(id, change, token) {
    const response = await fetch(`${apiUrl}/api/data-sharing-activities/${id}/manual-threshold`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(change),
    });

    if (!response.ok) {
        await handleApiError(response, "Failed to update the risk threshold");
    }

    return response.json();
}

/** GET the assessments and the result that were accepted with a review decision */
export async function fetchAcceptedStateApi(id, reviewEntryId, token) {
    const response = await fetch(
        `${apiUrl}/api/data-sharing-activities/${id}/review/${reviewEntryId}/accepted-state`,
        { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!response.ok) {
        await handleApiError(response, "Failed to fetch the accepted state");
    }

    return response.json();
}

/** DELETE /api/data-sharing-activities/{id}; only the version that the user has seen */
export async function deleteDataSharingActivityApi(id, version, token) {
    const response = await fetch(`${apiUrl}/api/data-sharing-activities/${id}?version=${version}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!response.ok) {
        await handleApiError(response, `Failed to delete data sharing activity ${id}`);
    }

    return;
}
