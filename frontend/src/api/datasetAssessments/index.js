import { apiUrl, findRecord, handleApiError } from "api/httpClient";

// Fetch all assessments across all datasets
export async function fetchDatasetAssessmentsApi(token) {
    const res = await fetch(`${apiUrl}/api/datasets/assessments`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
        await handleApiError(res, "Failed to fetch dataset assessments");
    }
    return res.json();
}

export async function fetchDatasetAssessmentsByDatasetIdApi(datasetId, token) {
    const res = await fetch(
        `${apiUrl}/api/datasets/${datasetId}/assessments`,
        {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` }
        }
    );
    if (!res.ok) {
        await handleApiError(
            res,
            `Failed to fetch dataset assessments for dataset ${datasetId}`
        );
    }
    return res.json();
}

/** Loads the saved version of one assessment. */
export async function fetchDatasetAssessmentApi(datasetId, assessmentId, token) {
    return findRecord(
        await fetchDatasetAssessmentsByDatasetIdApi(datasetId, token),
        assessmentId
    );
}

/** Counts the activities that are deleted with an assessment. */
export async function fetchDatasetAssessmentDeletionImpactApi(datasetId, assessmentId, token) {
    const res = await fetch(
        `${apiUrl}/api/datasets/${datasetId}/assessments/${assessmentId}/deletion-impact`,
        { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
        await handleApiError(res, "Failed to fetch the dependent records");
    }
    return res.json();
}

export async function addDatasetAssessmentApi(datasetId, newAssessment, token) {
    const res = await fetch(
        `${apiUrl}/api/datasets/${datasetId}/assessments`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(newAssessment),
        }
    );
    if (!res.ok) {
        await handleApiError(res, "Failed to add dataset assessment");
    }
    return res.json();
}

/** Creates a copy of the version of an assessment that the user has seen. */
export async function copyDatasetAssessmentApi(datasetId, assessmentId, version, name, token) {
    const res = await fetch(
        `${apiUrl}/api/datasets/${datasetId}/assessments/${assessmentId}/copy`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ version, name }),
        }
    );
    if (!res.ok) {
        await handleApiError(res, "Failed to copy dataset assessment");
    }
    return res.json();
}

export async function updateDatasetAssessmentApi(
    datasetId,
    assessmentId,
    updatedAssessment,
    token
) {
    const res = await fetch(
        `${apiUrl}/api/datasets/${datasetId}/assessments/${assessmentId}`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(updatedAssessment),
        }
    );
    if (!res.ok) {
        await handleApiError(res, "Failed to update dataset assessment");
    }
    return res.json();
}

/** Deletes the version of an assessment that the user has seen. */
export async function deleteDatasetAssessmentApi(
    datasetId,
    assessmentId,
    version,
    token
) {
    const res = await fetch(
        `${apiUrl}/api/datasets/${datasetId}/assessments/${assessmentId}?version=${version}`,
        {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
        }
    );
    if (!res.ok) {
        await handleApiError(res, "Failed to delete dataset assessment");
    }
    return res.ok;
}
