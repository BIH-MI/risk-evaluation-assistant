import { createSlice } from "@reduxjs/toolkit";
import { getRejectedMessage } from "utils/errors";
import {
  fetchDatasetAssessments,
  fetchDatasetAssessmentsByDatasetId,
  addDatasetAssessment,
  updateDatasetAssessment,
  deleteDatasetAssessment,
} from "./datasetAssessmentsThunks";

const initialState = {
  items: [],      // array of assessments
  status: "idle",
  error: null,
};

const datasetAssessmentsSlice = createSlice({
  name: "datasetAssessments",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
        // ── Fetch All ──────────────────────────────────────
        .addCase(fetchDatasetAssessments.pending, (state) => {
          state.status = "loading";
          state.error = null;
        })
        .addCase(fetchDatasetAssessments.fulfilled, (state, { payload }) => {
          state.status = "succeeded";
          state.items = payload;
        })
        .addCase(fetchDatasetAssessments.rejected, (state, action) => {
          state.status = "failed";
          state.error = getRejectedMessage(action);
        })

        // ── Fetch By Dataset Id ──────────────────────────────────────
        .addCase(fetchDatasetAssessmentsByDatasetId.pending, (state) => {
            state.status = "loading";
            state.error = null;
        })
        .addCase(fetchDatasetAssessmentsByDatasetId.fulfilled, (state, { payload }) => {
            state.status = "succeeded";
            state.items = payload;
        })
        .addCase(fetchDatasetAssessmentsByDatasetId.rejected, (state, action) => {
            state.status = "failed";
            state.error = getRejectedMessage(action);
        })

        // ── Add One ────────────────────────────────────────
        .addCase(addDatasetAssessment.pending, (state) => {
          state.status = "loading";
          state.error = null;
        })
        .addCase(addDatasetAssessment.fulfilled, (state, { payload }) => {
          state.status = "succeeded";
        })
        .addCase(addDatasetAssessment.rejected, (state, action) => {
          state.status = "failed";
          state.error = getRejectedMessage(action);
        })

        // ── Update One ─────────────────────────────────────
        .addCase(updateDatasetAssessment.pending, (state) => {
          state.status = "loading";
          state.error = null;
        })
        .addCase(updateDatasetAssessment.fulfilled, (state, { payload }) => {
          const idx = state.items.findIndex((a) => a.id === payload.id);
          if (idx !== -1) state.items[idx] = payload;
          state.status = "succeeded";
        })
        .addCase(updateDatasetAssessment.rejected, (state, action) => {
          state.status = "failed";
          state.error = getRejectedMessage(action);
        })

        // ── Delete One ─────────────────────────────────────
        .addCase(deleteDatasetAssessment.pending, (state) => {
          state.status = "loading";
          state.error = null;
        })
        .addCase(deleteDatasetAssessment.fulfilled, (state, { payload }) => {
          state.items = state.items.filter((a) => a.id !== payload);
          state.status = "succeeded";
        })
        .addCase(deleteDatasetAssessment.rejected, (state, action) => {
          state.status = "failed";
          state.error = getRejectedMessage(action);
        });
  },
});

export default datasetAssessmentsSlice.reducer;
