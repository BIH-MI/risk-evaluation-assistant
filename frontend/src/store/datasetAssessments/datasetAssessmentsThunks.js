// src/store/datasetAssessments/datasetAssessmentsThunks.js
import { createAsyncThunk } from "@reduxjs/toolkit";
import {
    fetchDatasetAssessmentsApi,
    fetchDatasetAssessmentsByDatasetIdApi,
    addDatasetAssessmentApi,
    updateDatasetAssessmentApi,
    deleteDatasetAssessmentApi,
} from "../../api/datasetAssessments";
import { toErrorDetails } from "../../utils/errors";

export const fetchDatasetAssessments = createAsyncThunk(
    "datasetAssessments/fetchAll",
    async (token, { rejectWithValue }) => {
        try {
            return await fetchDatasetAssessmentsApi(token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);


export const fetchDatasetAssessmentsByDatasetId = createAsyncThunk(
    "datasetAssessments/fetchByDatasetId",
    async ({ datasetId, token }, { rejectWithValue }) => {
        try {
            return await fetchDatasetAssessmentsByDatasetIdApi(datasetId, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);


export const addDatasetAssessment = createAsyncThunk(
    "datasetAssessments/addOne",
    async ({ datasetId, newAssessment, token }, { rejectWithValue }) => {
        try {
            return await addDatasetAssessmentApi(datasetId, newAssessment, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

export const updateDatasetAssessment = createAsyncThunk(
    "datasetAssessments/updateOne",
    async ({ datasetId, assessmentId, updatedAssessment, token }, { rejectWithValue }) => {
        try {
            return await updateDatasetAssessmentApi(datasetId, assessmentId, updatedAssessment, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

export const deleteDatasetAssessment = createAsyncThunk(
    "datasetAssessments/deleteOne",
    async ({ datasetId, assessmentId, version, token }, { rejectWithValue }) => {
        try {
            await deleteDatasetAssessmentApi(datasetId, assessmentId, version, token);
            return assessmentId;
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);
