import { createAsyncThunk } from "@reduxjs/toolkit";
import {
    fetchRecipientAssessmentsApi,
    fetchRecipientAssessmentsByRecipientIdApi,
    addRecipientAssessmentApi,
    updateRecipientAssessmentApi,
    deleteRecipientAssessmentApi,
} from "api/recipientAssessments";
import { toErrorDetails } from "utils/errors";

/** Fetch all recipient assessments (global). */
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

/** Fetch all assessments for a specific recipient. */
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

/** Add a new recipient assessment under a specific recipient. */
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


/** Update an existing recipient assessment (requires both IDs). */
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

/** Delete a recipient assessment (requires both IDs). */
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
