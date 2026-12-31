import { apiUrl, handleApiError } from "api/httpClient";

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

/** Creates a copy of the version of an activity that the user has seen. */
export async function copyDataSharingActivityApi(id, version, name, token) {
    const response = await fetch(`${apiUrl}/api/data-sharing-activities/${id}/copy`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ version, name }),
    });

    if (!response.ok) {
        await handleApiError(response, "Failed to copy data sharing activity");
    }

    return response.json();
}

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
 * Saves the manual risk threshold of an activity.
 *
 * @param {Object} change - {version, manualRiskThreshold}; null removes the threshold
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

/** Loads the assessments and the result that were accepted with a review decision. */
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

/** Deletes the version of an activity that the user has seen. */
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
