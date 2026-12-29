import { createSlice } from "@reduxjs/toolkit";
import {
  fetchConfigurations,
  createConfiguration,
  forkConfiguration,
  fetchConfiguration,
  saveConfigurationDraft,
  publishConfiguration,
  archiveConfiguration,
  setDefaultConfiguration,
  deleteConfiguration,
} from "./configurationThunks";

const initialState = {
  items: [], // Array of full configuration objects
  status: "idle",
  configDetails: null, // Content of the editor, including unsaved changes
};

const startRequest = (state) => {
  state.status = "loading";
};

const failRequest = (state) => {
  state.status = "failed";
};

/**
 * Used for the requests of the editor. Their content is not added to the list, where a
 * draft would replace the published version. The overview loads its list when it opens.
 */
const finishRequest = (state) => {
  state.status = "succeeded";
};

/** Adds a configuration to the list or replaces its previous version. */
const storeConfiguration = (state, action) => {
  state.status = "succeeded";
  const index = state.items.findIndex(({ id }) => id === action.payload.id);
  if (index === -1) {
    state.items.push(action.payload);
  } else {
    state.items[index] = action.payload;
  }
};

const configurationSlice = createSlice({
  name: "configuration",
  initialState,
  reducers: {
    setFullConfig: (state, action) => {
      // Replaces the content of the editor; null after it was closed.
      state.configDetails = action.payload;
    },

    updateConfigurationField: (state, action) => {
      const { field, value } = action.payload;
      if (
        [
          "name",
          "description",
          "defaultLanguage",
          "minimumEquivalenceClassSize",
        ].includes(field)
      ) {
        if (state.configDetails) state.configDetails[field] = value;
      }
    },

    // Category Editors
    updateRiskBandsForCategory: (state, action) => {
      const { categoryCode, bands } = action.payload;
      if (state.configDetails && state.configDetails.categories) {
        const cat = state.configDetails.categories.find(
          (c) => c.code === categoryCode
        );
        if (cat) cat.riskBands = bands;
      }
    },

    // Question Editors
    addQuestion: (state, action) => {
      if (state.configDetails) {
        if (!state.configDetails.questions) state.configDetails.questions = [];
        state.configDetails.questions.push(action.payload);
      }
    },
    updateQuestion: (state, action) => {
      if (state.configDetails && state.configDetails.questions) {
        const idx = state.configDetails.questions.findIndex(
          (q) =>
            (q.id && q.id === action.payload.id) ||
            (q._tempId && q._tempId === action.payload._tempId)
        );
        if (idx !== -1) state.configDetails.questions[idx] = action.payload;
      }
    },
    deleteQuestion: (state, action) => {
      const id = action.payload;
      if (state.configDetails && state.configDetails.questions) {
        state.configDetails.questions = state.configDetails.questions.filter(
          (q) => q.id !== id && q._tempId !== id
        );
      }
    },

    // Risk Matrix Editors
    addRiskMatrixRow: (state, action) => {
      if (state.configDetails) {
        if (!state.configDetails.riskMatrix)
          state.configDetails.riskMatrix = [];
        state.configDetails.riskMatrix.push(action.payload);
      }
    },
    updateRiskMatrixRow: (state, action) => {
      if (state.configDetails && state.configDetails.riskMatrix) {
        const idx = state.configDetails.riskMatrix.findIndex(
          (r) =>
            (r.id && r.id === action.payload.id) ||
            (r._tempId && r._tempId === action.payload._tempId)
        );
        if (idx !== -1) state.configDetails.riskMatrix[idx] = action.payload;
      }
    },

    // Threshold Editors
    addThreshold: (state, action) => {
      if (state.configDetails) {
        if (!state.configDetails.thresholds)
          state.configDetails.thresholds = [];
        state.configDetails.thresholds.push(action.payload);
      }
    },
    updateThreshold: (state, action) => {
      if (state.configDetails && state.configDetails.thresholds) {
        const idx = state.configDetails.thresholds.findIndex(
          (t) =>
            (t.id && t.id === action.payload.id) ||
            (t._tempId && t._tempId === action.payload._tempId)
        );
        if (idx !== -1) state.configDetails.thresholds[idx] = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConfigurations.pending, startRequest)
      .addCase(fetchConfigurations.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchConfigurations.rejected, failRequest)

      .addCase(createConfiguration.pending, startRequest)
      .addCase(createConfiguration.fulfilled, finishRequest)
      .addCase(createConfiguration.rejected, failRequest)

      .addCase(forkConfiguration.pending, startRequest)
      .addCase(forkConfiguration.fulfilled, storeConfiguration)
      .addCase(forkConfiguration.rejected, failRequest)

      .addCase(fetchConfiguration.pending, startRequest)
      .addCase(fetchConfiguration.fulfilled, finishRequest)
      .addCase(fetchConfiguration.rejected, failRequest)

      .addCase(saveConfigurationDraft.pending, startRequest)
      .addCase(saveConfigurationDraft.fulfilled, finishRequest)
      .addCase(saveConfigurationDraft.rejected, failRequest)

      .addCase(publishConfiguration.pending, startRequest)
      .addCase(publishConfiguration.fulfilled, finishRequest)
      .addCase(publishConfiguration.rejected, failRequest)

      .addCase(archiveConfiguration.pending, startRequest)
      .addCase(archiveConfiguration.fulfilled, storeConfiguration)
      .addCase(archiveConfiguration.rejected, failRequest)

      .addCase(setDefaultConfiguration.pending, startRequest)
      .addCase(setDefaultConfiguration.fulfilled, (state, action) => {
        state.items.forEach((item) => {
          item.isDefault = false;
        });
        storeConfiguration(state, action);
      })
      .addCase(setDefaultConfiguration.rejected, failRequest)

      .addCase(deleteConfiguration.pending, startRequest)
      .addCase(deleteConfiguration.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = state.items.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteConfiguration.rejected, failRequest);
  },
});

export const {
  setFullConfig,
  updateConfigurationField,
  updateRiskBandsForCategory,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  addRiskMatrixRow,
  updateRiskMatrixRow,
  addThreshold,
  updateThreshold,
} = configurationSlice.actions;

export default configurationSlice.reducer;
