import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  addDatasetApi,
  deleteDatasetApi,
  fetchDatasetsApi,
  updateDatasetApi,
} from "api/datasets/index";
import { toErrorDetails } from "utils/errors";

export const fetchDatasets = createAsyncThunk(
  "datasets/fetchDatasets",
  async (token, { rejectWithValue }) => {
    try {
      return await fetchDatasetsApi(token);
    } catch (error) {
      return rejectWithValue(toErrorDetails(error));
    }
  }
);

// Add a new dataset
export const addDataset = createAsyncThunk(
  "datasets/addDataset",
  async ({ newDataset, token }, { rejectWithValue }) => {
    try {
      return await addDatasetApi(newDataset, token);
    } catch (error) {
      return rejectWithValue(toErrorDetails(error));
    }
  }
);

// Update an existing dataset
export const updateDataset = createAsyncThunk(
  "datasets/updateDataset",
  async ({ datasetId, updatedDataset, token }, { rejectWithValue }) => {
    try {
      return await updateDatasetApi(datasetId, updatedDataset, token);
    } catch (error) {
      return rejectWithValue(toErrorDetails(error));
    }
  }
);

// Delete dataset
export const deleteDataset = createAsyncThunk(
  "datasets/deleteDataset",
  async ({ datasetId, version, token }, { rejectWithValue }) => {
    try {
      return await deleteDatasetApi(datasetId, version, token);
    } catch (error) {
      return rejectWithValue(toErrorDetails(error));
    }
  }
);
