import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchConfigurationsApi,
  createConfigurationApi,
  forkConfigurationApi,
  fetchConfigurationApi,
  fetchConfigurationDraftApi,
  saveConfigurationDraftApi,
  publishConfigurationApi,
  archiveConfigurationApi,
  setDefaultConfigurationApi,
  deleteConfigurationApi,
} from "../../api/configurations";
import { toErrorDetails } from "../../utils/errors";
import { completeRiskModel } from "../../utils/riskModel";

const normalizeQuestions = (questions) => {
  if (!questions) return [];
  return questions.map((q) => ({
    ...q,
    textTranslations: q.textTranslations || {},
    options: (q.options || []).map((opt) => ({
      ...opt,
      textTranslations: opt.textTranslations || {},
      isHighRiskTrigger: opt.isHighRiskTrigger ?? opt.highRiskTrigger ?? false,
    })),
  }));
};

const normalizeConfiguration = (configData, fallbacks = {}) => ({
  id: configData?.id,
  versionId: configData?.versionId,
  version: configData?.version || configData?.currentVersion || 0,
  status: configData?.status,
  draftVersion: configData?.draftVersion ?? null,
  name: configData?.name || "",
  description: configData?.description || "",
  defaultLanguage: configData?.defaultLanguage || "en",
  isDefault: configData?.default ?? configData?.isDefault ?? false,
  creatorUsername: configData?.creatorUsername || "—",
  assessmentCount: configData?.assessmentCount || 0,
  creationDate: configData?.creationDate,
  lastModifiedDate: configData?.lastModifiedDate,
  categories:
    configData?.riskCategories ??
    configData?.categories ??
    fallbacks?.categories ??
    [],
  questions: normalizeQuestions(configData?.questions ?? fallbacks?.questions),
  riskMatrix:
    configData?.riskMatrices ??
    configData?.riskMatrix ??
    fallbacks?.matrix ??
    [],
  thresholds:
    configData?.reidThresholds ??
    configData?.thresholds ??
    fallbacks?.thresholds ??
    [],
  minimumEquivalenceClassSize: configData?.minimumEquivalenceClassSize ?? null,
  provenance: configData?.provenance ?? null,
});

const cleanTempIds = (items) =>
  items?.map(({ _tempId, ...rest }) => rest) || [];

const cleanCategories = (categories) =>
  categories?.map(({ _tempId, riskBands, ...rest }) => ({
    ...rest,
    riskBands: riskBands ? cleanTempIds(riskBands) : [],
  })) || [];

/** Request fields for the categories, matrix, and thresholds of a configuration. */
export const toRiskModelPayload = ({ categories, riskMatrix, thresholds }) => ({
  categories: cleanCategories(categories),
  riskMatrix: cleanTempIds(riskMatrix),
  thresholds: cleanTempIds(thresholds),
});

const cleanQuestions = (questions) =>
  questions?.map(({ _tempId, options, textTranslations, ...rest }) => ({
    ...rest,
    textTranslations: textTranslations || {},
    options: options
      ? options.map(
          ({ _tempId, code, textTranslations: optTrans, ...optRest }) => ({
            ...optRest,
            textTranslations: optTrans || {},
            riskLevel: Number(optRest.score ?? optRest.riskLevel ?? 0),
            isHighRiskTrigger: Boolean(optRest.isHighRiskTrigger),
            highRiskTrigger: Boolean(optRest.isHighRiskTrigger),
          })
        )
      : [],
  })) || [];

/** Request fields for the content of the editor. */
const toConfigurationPayload = (configuration) => ({
  name: configuration.name,
  description: configuration.description,
  defaultLanguage: configuration.defaultLanguage,
  ...toRiskModelPayload({
    ...configuration,
    ...completeRiskModel(configuration),
  }),
  questions: cleanQuestions(configuration.questions),
  // The field of the editor contains an empty text if a draft has no value yet.
  minimumEquivalenceClassSize:
    configuration.minimumEquivalenceClassSize === ""
      ? null
      : configuration.minimumEquivalenceClassSize,
  provenance: configuration.provenance,
});

export const fetchConfigurations = createAsyncThunk(
  "configuration/fetchAll",
  async (token, { rejectWithValue }) => {
    try {
      const data = await fetchConfigurationsApi(token);

      return (Array.isArray(data) ? data : []).map((configData) =>
        normalizeConfiguration(configData)
      );
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

export const createConfiguration = createAsyncThunk(
  "configuration/create",
  async ({ configuration, token }, { rejectWithValue }) => {
    try {
      const createdConfiguration = await createConfigurationApi(
        toConfigurationPayload(configuration),
        token
      );
      return normalizeConfiguration(createdConfiguration);
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

export const forkConfiguration = createAsyncThunk(
  "configuration/fork",
  async ({ id, newConfigName, token }, { rejectWithValue }) => {
    try {
      const forkedConfiguration = await forkConfigurationApi(
        id,
        newConfigName,
        token
      );
      return normalizeConfiguration(forkedConfiguration);
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

/** Loads the published content or, with isDraft, the content for the next draft. */
export const fetchConfiguration = createAsyncThunk(
  "configuration/fetchFull",
  async ({ id, isDraft, token }, { rejectWithValue }) => {
    try {
      const data = await (isDraft
        ? fetchConfigurationDraftApi(id, token)
        : fetchConfigurationApi(id, token));

      let configData = data;
      if (Array.isArray(data) && data.length > 0) configData = data[0];
      else if (data?.config) configData = data.config;
      else if (data?.data) configData = data.data;

      // Package everything into a single configuration object
      return normalizeConfiguration(configData, data);
    } catch (error) {
      return rejectWithValue(toErrorDetails(error));
    }
  }
);

/**
 * Request for a configuration that is already saved. The version is the one that the
 * user edited: the backend rejects the request if someone else has saved a newer one.
 */
const toRevisionPayload = (configuration) => ({
  ...toConfigurationPayload(configuration),
  versionId: configuration.versionId,
});

export const saveConfigurationDraft = createAsyncThunk(
  "configuration/saveDraft",
  async ({ configuration, token }, { rejectWithValue }) => {
    try {
      const savedDraft = await saveConfigurationDraftApi(
        configuration.id,
        toRevisionPayload(configuration),
        token
      );
      return normalizeConfiguration(savedDraft);
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

export const publishConfiguration = createAsyncThunk(
  "configuration/publish",
  async ({ configuration, token }, { rejectWithValue }) => {
    try {
      const publishedConfiguration = await publishConfigurationApi(
        configuration.id,
        toRevisionPayload(configuration),
        token
      );
      return normalizeConfiguration(publishedConfiguration);
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

export const deleteConfiguration = createAsyncThunk(
  "configuration/delete",
  async ({ id, token }, { rejectWithValue }) => {
    try {
      await deleteConfigurationApi(id, token);
      return id;
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

export const archiveConfiguration = createAsyncThunk(
  "configuration/archive",
  async ({ id, token }, { rejectWithValue }) => {
    try {
      const archivedConfiguration = await archiveConfigurationApi(id, token);
      return normalizeConfiguration(archivedConfiguration);
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);

export const setDefaultConfiguration = createAsyncThunk(
  "configuration/setDefault",
  async ({ id, token }, { rejectWithValue }) => {
    try {
      const defaultConfiguration = await setDefaultConfigurationApi(id, token);
      return normalizeConfiguration(defaultConfiguration);
    } catch (err) {
      return rejectWithValue(toErrorDetails(err));
    }
  }
);
