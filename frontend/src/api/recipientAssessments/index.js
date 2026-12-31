import { apiUrl, findRecord, handleApiError } from "api/httpClient";

/**
 * Loads the assessments of all recipients.
 */
export async function fetchRecipientAssessmentsApi(token) {
    const response = await fetch(`${apiUrl}/api/recipients/assessments`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
        await handleApiError(response, "Failed to fetch recipient assessments");
    }
    return response.json();
}

export async function fetchRecipientAssessmentsByRecipientIdApi(recipientId, token) {
    const response = await fetch(
        `${apiUrl}/api/recipients/${recipientId}/assessments`,
        {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
        }
    );
    if (!response.ok) {
        await handleApiError(
            response,
            `Failed to fetch recipient assessments for recipient ${recipientId}`
        );
    }
    return response.json();
}

/** Loads the saved version of one assessment. */
export async function fetchRecipientAssessmentApi(recipientId, assessmentId, token) {
    return findRecord(
        await fetchRecipientAssessmentsByRecipientIdApi(recipientId, token),
        assessmentId
    );
}

/** Counts the activities that are deleted with an assessment. */
export async function fetchRecipientAssessmentDeletionImpactApi(recipientId, assessmentId, token) {
    const response = await fetch(
        `${apiUrl}/api/recipients/${recipientId}/assessments/${assessmentId}/deletion-impact`,
        { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!response.ok) {
        await handleApiError(response, "Failed to fetch the dependent records");
    }
    return response.json();
}

export async function addRecipientAssessmentApi(recipientId, newAssessment, token) {
    const response = await fetch(
        `${apiUrl}/api/recipients/${recipientId}/assessments`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(newAssessment),
        }
    );
    if (!response.ok) {
        await handleApiError(response, "Failed to add recipient assessment");
    }
    return response.json();
}

/** Creates a copy of the version of an assessment that the user has seen. */
export async function copyRecipientAssessmentApi(recipientId, assessmentId, version, name, token) {
    const response = await fetch(
        `${apiUrl}/api/recipients/${recipientId}/assessments/${assessmentId}/copy`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ version, name }),
        }
    );
    if (!response.ok) {
        await handleApiError(response, "Failed to copy recipient assessment");
    }
    return response.json();
}

export async function updateRecipientAssessmentApi(
    recipientId,
    assessmentId,
    updatedAssessment,
    token
) {
    const response = await fetch(
        `${apiUrl}/api/recipients/${recipientId}/assessments/${assessmentId}`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(updatedAssessment),
        }
    );
    if (!response.ok) {
        await handleApiError(response, "Failed to update recipient assessment");
    }
    return response.json();
}

/**
 * Deletes the version of an assessment that the user has seen.
 */
export async function deleteRecipientAssessmentApi(recipientId, assessmentId, version, token) {
    const response = await fetch(
        `${apiUrl}/api/recipients/${recipientId}/assessments/${assessmentId}?version=${version}`,
        {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
        }
    );
    if (!response.ok) {
        await handleApiError(response, "Failed to delete recipient assessment");
    }
    return;
}
