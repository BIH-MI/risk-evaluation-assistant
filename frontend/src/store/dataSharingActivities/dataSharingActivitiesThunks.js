// src/store/dataSharingActivities/dataSharingActivitiesThunks.js

import { createAsyncThunk } from "@reduxjs/toolkit";
import {
    fetchDataSharingActivitiesApi,
    fetchDataSharingActivityByIdApi,
    createDataSharingActivityApi,
    updateDataSharingActivityApi,
    updateManualRiskThresholdApi,
    deleteDataSharingActivityApi,
} from "api/dataSharingActivities";
import { toErrorDetails } from "utils/errors";

/** Fetch all data sharing activities */
export const fetchDataSharingActivities = createAsyncThunk(
    "dataSharingActivities/fetchAll",
    async ( token, { rejectWithValue }) => {
        try {
            return await fetchDataSharingActivitiesApi(token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

/** Fetch one data sharing activity by ID */
export const fetchDataSharingActivityById = createAsyncThunk(
    "dataSharingActivities/fetchById",
    async ({ id, token }, { rejectWithValue }) => {
        try {
            return await fetchDataSharingActivityByIdApi(id, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

/** Create a new data sharing activity */
export const createDataSharingActivity = createAsyncThunk(
    "dataSharingActivities/create",
    async ({ newActivity, token }, { rejectWithValue }) => {
        try {
            return await createDataSharingActivityApi(newActivity, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

/** Update an existing data sharing activity */
export const updateDataSharingActivity = createAsyncThunk(
    "dataSharingActivities/update",
    async ({ id, updatedActivity, token }, { rejectWithValue }) => {
        try {
            return await updateDataSharingActivityApi(id, updatedActivity, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

/** Save or remove the manual risk threshold of a data sharing activity */
export const updateManualRiskThreshold = createAsyncThunk(
    "dataSharingActivities/updateManualRiskThreshold",
    async ({ id, version, manualRiskThreshold, token }, { rejectWithValue }) => {
        try {
            return await updateManualRiskThresholdApi(id, { version, manualRiskThreshold }, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

/** Delete a data sharing activity */
export const deleteDataSharingActivity = createAsyncThunk(
    "dataSharingActivities/delete",
    async ({ id, version, token }, { rejectWithValue }) => {
        try {
            await deleteDataSharingActivityApi(id, version, token);
            return id;
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);
