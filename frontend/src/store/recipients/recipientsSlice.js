import { createSlice } from "@reduxjs/toolkit";
import { getRejectedMessage } from "utils/errors";
import {
    fetchRecipients,
    addRecipient,
    updateRecipient,
    deleteRecipient,
} from "./recipientsThunks";

const recipientsSlice = createSlice({
    name: "recipients",
    initialState: {
        items: [],
        status: "idle",
        error: null,
    },
    reducers: {},
    extraReducers: (builder) => {
        builder
            // fetch
            .addCase(fetchRecipients.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(fetchRecipients.fulfilled, (state, action) => {
                state.items = action.payload;
                state.status = "succeeded";
            })
            .addCase(fetchRecipients.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            })

            // add
            .addCase(addRecipient.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(addRecipient.fulfilled, (state, action) => {
                state.items.push(action.payload);
                state.status = "succeeded";
            })
            .addCase(addRecipient.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            })

            // update
            .addCase(updateRecipient.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(updateRecipient.fulfilled, (state, action) => {
                const idx = state.items.findIndex((r) => r.id === action.payload.id);
                if (idx !== -1) state.items[idx] = action.payload;
                state.status = "succeeded";
            })
            .addCase(updateRecipient.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            })

            // delete
            .addCase(deleteRecipient.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(deleteRecipient.fulfilled, (state, action) => {
                state.items = state.items.filter((r) => r.id !== action.payload);
                state.status = "succeeded";
            })
            .addCase(deleteRecipient.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            });
    },
});

export default recipientsSlice.reducer;
