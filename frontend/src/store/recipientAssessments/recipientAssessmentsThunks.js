import { createAsyncThunk } from "@reduxjs/toolkit";
import {
    fetchRecipientAssessmentsApi,
    fetchRecipientAssessmentsByRecipientIdApi,
    addRecipientAssessmentApi,
    updateRecipientAssessmentApi,
    deleteRecipientAssessmentApi,
} from "api/recipientAssessments";
import { toErrorDetails } from "utils/errors";

export const fetchRecipientAssessments = createAsyncThunk(
    "recipientAssessments/fetchAll",
    async (token, { rejectWithValue }) => {
        try {
            return await fetchRecipientAssessmentsApi(token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

export const fetchRecipientAssessmentsByRecipientId = createAsyncThunk(
  "recipientAssessments/fetchByRecipientId",
  async ({ recipientId, token }, { rejectWithValue }) => {
    try {
      return await fetchRecipientAssessmentsByRecipientIdApi(recipientId, token);
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

export const addRecipientAssessment = createAsyncThunk(
    "recipientAssessments/addOne",
    async ({ recipientId, newAssessment, token }, { rejectWithValue }) => {
        try {
            return await addRecipientAssessmentApi(recipientId, newAssessment, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);


export const updateRecipientAssessment = createAsyncThunk(
    "recipientAssessments/update",
    async ({ recipientId, assessmentId, updatedAssessment, token }, { rejectWithValue }) => {
        try {
            return await updateRecipientAssessmentApi(recipientId, assessmentId, updatedAssessment, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

export const deleteRecipientAssessment = createAsyncThunk(
    "recipientAssessments/delete",
    async ({ recipientId, assessmentId, version, token }, { rejectWithValue }) => {
        try {
            await deleteRecipientAssessmentApi(recipientId, assessmentId, version, token);

            // Return the ID so the slice can remove it from the state
            return assessmentId;
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);
