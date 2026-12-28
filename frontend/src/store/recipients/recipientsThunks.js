import { createAsyncThunk } from "@reduxjs/toolkit";
import {
    fetchRecipientsApi,
    addRecipientApi,
    updateRecipientApi,
    deleteRecipientApi,
} from "api/recipients";
import { toErrorDetails } from "utils/errors";

export const fetchRecipients = createAsyncThunk(
    "recipients/fetchRecipients",
    async (token, { rejectWithValue }) => {
        try {
            return await fetchRecipientsApi(token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

export const addRecipient = createAsyncThunk(
    "recipients/addRecipient",
    async ({ newRecipient, token }, { rejectWithValue }) => {
        try {
            return await addRecipientApi(newRecipient, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

export const updateRecipient = createAsyncThunk(
    "recipients/updateRecipient",
    async ({ id, updatedRecipient, token }, { rejectWithValue }) => {
        try {
            return await updateRecipientApi(id, updatedRecipient, token);
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);

export const deleteRecipient = createAsyncThunk(
    "recipients/deleteRecipient",
    async ({ id, version, token }, { rejectWithValue }) => {
        try {
            await deleteRecipientApi(id, version, token);
            return id;
        } catch (err) {
            return rejectWithValue(toErrorDetails(err));
        }
    }
);
