import { apiUrl, findRecord, handleApiError } from "api/httpClient";

export async function fetchDatasetsApi(token) {
  const response = await fetch(`${apiUrl}/api/datasets`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    await handleApiError(response, "Failed to fetch datasets");
  }

  return response.json();
}

/** Loads the saved version of one dataset. */
export async function fetchDatasetApi(datasetId, token) {
  return findRecord(await fetchDatasetsApi(token), datasetId);
}

/** Counts the assessments and activities that are deleted with a dataset. */
export async function fetchDatasetDeletionImpactApi(datasetId, token) {
  const response = await fetch(
    `${apiUrl}/api/datasets/${datasetId}/deletion-impact`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (!response.ok) {
    await handleApiError(response, "Failed to fetch the dependent records");
  }

  return response.json();
}

export async function addDatasetApi(newDataset, token) {
  const response = await fetch(`${apiUrl}/api/datasets`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(newDataset),
  });

  if (!response.ok) {
    await handleApiError(response, "Failed to add dataset");
  }

  return response.json();
}

/** Creates a copy of the version of a dataset that the user has seen. */
export async function copyDatasetApi(datasetId, version, name, token) {
  const response = await fetch(`${apiUrl}/api/datasets/${datasetId}/copy`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ version, name }),
  });

  if (!response.ok) {
    await handleApiError(response, "Failed to copy dataset");
  }

  return response.json();
}

export async function updateDatasetApi(datasetId, updatedDataset, token) {
  const response = await fetch(`${apiUrl}/api/datasets/${datasetId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updatedDataset),
  });

  if (!response.ok) {
    await handleApiError(response, "Failed to update dataset");
  }
  return response.json();
}

/** Deletes the version of a dataset that the user has seen. */
export async function deleteDatasetApi(datasetId, version, token) {
  const response = await fetch(
    `${apiUrl}/api/datasets/${datasetId}?version=${version}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!response.ok) {
    await handleApiError(response, "Failed to delete the dataset");
  }

  return response.ok;
}
