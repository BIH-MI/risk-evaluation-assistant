// src/store/dataSharingActivities/dataSharingActivitiesSlice.js

import { createSlice } from "@reduxjs/toolkit";
import { getRejectedMessage } from "utils/errors";
import {
    fetchDataSharingActivities,
    fetchDataSharingActivityById,
    createDataSharingActivity,
    updateDataSharingActivity,
    updateManualRiskThreshold,
    deleteDataSharingActivity,
} from "./dataSharingActivitiesThunks";

const initialState = {
    items: [],           // All activities
    current: null,       // Single fetched activity (by ID)
    status: "idle",      // "idle" | "loading" | "succeeded" | "failed"
    error: null,         // Error message, if any
};

/** Replaces the previous version of an activity in the list and as the current one. */
const storeActivity = (state, { payload }) => {
    const index = state.items.findIndex(({ id }) => id === payload.id);
    if (index !== -1) {
        state.items[index] = payload;
    }
    if (state.current?.id === payload.id) {
        state.current = payload;
    }
};

const dataSharingActivitiesSlice = createSlice({
    name: "dataSharingActivities",
    initialState,
    reducers: {
        // If you need synchronous actions, add them here.
    },
    extraReducers: (builder) => {
        // Fetch all activities
        builder
            .addCase(fetchDataSharingActivities.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(fetchDataSharingActivities.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.items = action.payload;
            })
            .addCase(fetchDataSharingActivities.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            });

        // Fetch one activity by ID
        builder
            .addCase(fetchDataSharingActivityById.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(fetchDataSharingActivityById.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.current = action.payload;
            })
            .addCase(fetchDataSharingActivityById.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            });

        // Create a new activity
        builder
            .addCase(createDataSharingActivity.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(createDataSharingActivity.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.items.push(action.payload);
            })
            .addCase(createDataSharingActivity.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            });

        // Update an existing activity
        builder
            .addCase(updateDataSharingActivity.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(updateDataSharingActivity.fulfilled, (state, action) => {
                state.status = "succeeded";
                storeActivity(state, action);
            })
            .addCase(updateDataSharingActivity.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            });

        // Delete an activity
        builder
            .addCase(deleteDataSharingActivity.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(deleteDataSharingActivity.fulfilled, (state, action) => {
                state.status = "succeeded";
                const id = action.payload;
                state.items = state.items.filter((a) => a.id !== id);
                // If current was deleted, clear it
                if (state.current && state.current.id === id) {
                    state.current = null;
                }
            })
            .addCase(deleteDataSharingActivity.rejected, (state, action) => {
                state.status = "failed";
                state.error = getRejectedMessage(action);
            });

        // The report shows the progress and errors of a changed threshold itself.
        builder.addCase(updateManualRiskThreshold.fulfilled, storeActivity);
    },
});

export default dataSharingActivitiesSlice.reducer;
