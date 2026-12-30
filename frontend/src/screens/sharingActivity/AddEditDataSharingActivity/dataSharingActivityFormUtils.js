import { isUnratedAttribute } from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/assessmentTableUtils";
import {
  buildAttributeRow,
  buildTablesPayload,
  selectActivityScores,
} from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/attributeRows";
import {
  describeAttributeScores,
  mergeAttributeScores,
} from "components/display/Tables/DataTable/CustomDataTableComponents/DatasetTablesAssessment/utils/compareAttributeScores";
import {
  describeSharedUsers,
  mergeFields,
  mergeSharedUsers,
  textField,
} from "utils/compareVersions";
import {
  allowsUnassessedRecipient,
  getReleaseModelLabel,
  requiresRecipientAssessment,
} from "utils/releaseModel";

/**
 * Values of a new activity. The tables contain the scores that the activity
 * overrides; null means that the scores of the dataset assessment apply.
 */
export const EMPTY_ACTIVITY_FORM = {
  name: "",
  description: "",
  releaseModel: "",
  datasetId: "",
  datasetAssessmentId: "",
  recipientId: "",
  recipientAssessmentId: "",
  tables: null,
};

export const findById = (records, id) =>
  records.find((record) => record.id === id);

const getAttributes = (tables) =>
  tables.flatMap(({ attributes }) => attributes);

/**
 * Lists the attributes of a dataset assessment with the scores for an activity. Attributes
 * that were added to the dataset since are left out until they are rated in the assessment.
 *
 * Overridden scores belong to the attributes of one assessment. Their attributeId
 * therefore refers to the assessed attribute, not to the column of the dataset.
 *
 * @param {Object} datasetAssessment
 * @param {Object[]} [overriddenScores] - Attributes whose scores replace those of the
 *   assessment.
 */
export function buildActivityTables(datasetAssessment, overriddenScores = []) {
  const scoresById = new Map(
    overriddenScores.map((attribute) => [attribute.attributeId, attribute])
  );

  return datasetAssessment.tableAssessments
    .map((table) => ({
      tableId: table.id,
      tableName: table.tableName,
      attributes: table.attributes
        .filter((attribute) => attribute.id && !isUnratedAttribute(attribute))
        .map((attribute) =>
          buildAttributeRow(
            {
              attributeId: attribute.id,
              datasetAttributeId: attribute.attributeId,
              name: attribute.name,
              isExcluded: attribute.isExcluded,
            },
            selectActivityScores(scoresById.get(attribute.id), attribute),
            datasetAssessment.attributeScoringSystem
          )
        ),
    }))
    .filter(({ attributes }) => attributes.length > 0);
}

/** Scores of the dataset assessment by dataset column, shown next to overridden ones. */
export function getOriginalScores(datasetAssessment) {
  return Object.fromEntries(
    getAttributes(datasetAssessment.tableAssessments).map((attribute) => [
      attribute.attributeId,
      attribute,
    ])
  );
}

/** The activity is loaded together with the records that can be selected. */
export function mapActivityToFormValues(activity) {
  const datasetAssessment = findById(
    activity.sources.datasetAssessments,
    activity.datasetAssessmentId
  );
  const overriddenScores = getAttributes(activity.tableAssessments).map(
    (attribute) => ({
      ...attribute,
      attributeId: attribute.tableAssessmentAttributeId,
    })
  );

  return {
    name: activity.name || "",
    reviewStatus: activity.reviewStatus,
    description: activity.description || "",
    releaseModel: activity.releaseModel || "",
    sharedUsernames: activity.sharedUsernames,
    datasetId: activity.datasetId ?? "",
    datasetAssessmentId: activity.datasetAssessmentId ?? "",
    recipientId: activity.recipientId ?? "",
    recipientAssessmentId: activity.recipientAssessmentId ?? "",
    tables:
      datasetAssessment && overriddenScores.length > 0
        ? buildActivityTables(datasetAssessment, overriddenScores)
        : null,
  };
}

/**
 * Makes the overridden scores refer to the current attributes.
 *
 * Selected records that are not available stay selected. The form shows them as
 * unavailable and cannot be saved until the user has replaced or removed them, so
 * that no link is lost unnoticed.
 */
export function alignWithSources(values, sources) {
  const datasetAssessment = findById(
    sources.datasetAssessments,
    values.datasetAssessmentId
  );

  return {
    ...values,
    tables:
      datasetAssessment && values.tables
        ? buildActivityTables(datasetAssessment, getAttributes(values.tables))
        : null,
  };
}

/** Tells whether the recipient entries are available and fit the release model. */
export function isRecipientComplete(
  { releaseModel, recipientId, recipientAssessmentId },
  sources
) {
  if (recipientAssessmentId) {
    return Boolean(
      findById(sources.recipientAssessments, recipientAssessmentId)
    );
  }
  if (recipientId) {
    return (
      allowsUnassessedRecipient(releaseModel) &&
      Boolean(findById(sources.recipients, recipientId))
    );
  }
  return !requiresRecipientAssessment(releaseModel);
}

/** Tells whether the form still contains the inputs that the saved result is based on. */
function hasSavedInputs(values, activity) {
  return (
    values.releaseModel === activity.releaseModel &&
    values.datasetAssessmentId === activity.datasetAssessmentId &&
    (values.recipientAssessmentId || null) === activity.recipientAssessmentId
  );
}

/**
 * Explains why the activity cannot be accepted. The text is empty if it can.
 *
 * An acceptance needs a complete result. After the user has selected other assessments,
 * the form does not know the new result. The backend calculates it when the activity is
 * saved and refuses an acceptance without a complete one.
 *
 * @param {Object} activity - Saved activity with its result.
 * @param {Object} values - Values of the form.
 * @param {boolean} isSelectionComplete - The form contains everything that is required.
 */
export function describeAcceptanceProblem(
  activity,
  values,
  isSelectionComplete,
  t
) {
  const { result } = activity;
  const isResultMissing =
    hasSavedInputs(values, activity) && !result?.recommendation;
  if (isSelectionComplete && !isResultMissing) return "";

  const reasons = (isSelectionComplete && result?.incompleteReasons) || [];
  return [
    t("dataSharingActivities.review.acceptanceUnavailable"),
    ...reasons.map((reason) => t(`report.incomplete.reasons.${reason}`)),
  ].join(" ");
}

/**
 * Describes a selected record.
 *
 * @param {Object} selection - {key, label, id, records, emptyText}; the emptyText is
 *   shown if no record is selected.
 */
function selectionField({ key, label, id, records, emptyText = "" }, t) {
  // The user may have lost the access to the selected record.
  const name =
    findById(records, id)?.name || t("common.unavailableRecord.label");
  return { key, type: "field", label, value: id, text: id ? name : emptyText };
}

/** Describes the scores that the activity overrides in the selected assessment. */
function describeOverriddenScores(tables, datasetAssessment, t) {
  const describeScores = (activityTables) =>
    describeAttributeScores(
      activityTables,
      datasetAssessment.attributeScoringSystem,
      t
    );
  const field = {
    key: "overriddenScores",
    type: "field",
    label: t("dataSharingActivities.form.overrideTablesLabel"),
    value: Boolean(tables),
    text: t(tables ? "common.yes" : "common.no"),
  };

  // Overriding starts with the scores of the assessment. If it was switched on, only the
  // scores that differ from them are listed.
  return tables
    ? {
        ...field,
        parts: describeScores(tables),
        defaultParts: describeScores(buildActivityTables(datasetAssessment)),
      }
    : field;
}

/**
 * Describes the dataset with everything that depends on its selection: the assessment
 * and the scores that the activity overrides.
 */
function describeDatasetSelection(values, sources, t) {
  const { datasetId, datasetAssessmentId, tables } = values;
  const assessment = findById(sources.datasetAssessments, datasetAssessmentId);

  return {
    ...selectionField(
      {
        key: "dataset",
        label: t("dataSharingActivities.form.datasetLabel"),
        id: datasetId,
        records: sources.datasets,
      },
      t
    ),
    parts: [
      {
        ...selectionField(
          {
            key: "datasetAssessment",
            label: t("dataSharingActivities.form.datasetAssessmentLabel"),
            id: datasetAssessmentId,
            records: sources.datasetAssessments,
          },
          t
        ),
        parts: assessment && [describeOverriddenScores(tables, assessment, t)],
        defaultParts: assessment && [
          describeOverriddenScores(null, assessment, t),
        ],
      },
    ],
  };
}

/** Describes the recipient and its assessment. Only non-public releases always need both. */
function describeRecipientSelection(
  { recipientId, recipientAssessmentId },
  sources,
  t
) {
  const assessmentField = selectionField(
    {
      key: "recipientAssessment",
      label: t("dataSharingActivities.form.recipientAssessmentLabel"),
      id: recipientAssessmentId,
      records: sources.recipientAssessments,
      emptyText: t("dataSharingActivities.form.noRecipientAssessment"),
    },
    t
  );

  return {
    ...selectionField(
      {
        key: "recipient",
        label: t("dataSharingActivities.form.recipientLabel"),
        id: recipientId,
        records: sources.recipients,
        emptyText: t("dataSharingActivities.form.noRecipient"),
      },
      t
    ),
    parts: recipientId ? [assessmentField] : undefined,
  };
}

/** Lists the entries of the form for the comparison with a newer version. */
export function describeActivity(values, { sources }, t) {
  return [
    textField(
      "name",
      t("dataSharingActivities.form.activityNameLabel"),
      values.name
    ),
    {
      key: "reviewStatus",
      type: "field",
      label: t("dataSharingActivities.form.reviewStatusLabel"),
      value: values.reviewStatus,
      text: t(`dataSharingActivities.reviewStatus.${values.reviewStatus}`),
    },
    textField(
      "description",
      t("dataSharingActivities.form.descriptionLabel"),
      values.description
    ),
    {
      key: "releaseModel",
      type: "field",
      label: t("dataSharingActivities.form.releaseModelLabel"),
      value: values.releaseModel,
      text: getReleaseModelLabel(values.releaseModel, t),
    },
    ...describeSharedUsers(
      values.sharedUsernames,
      t("dataSharingActivities.form.sharedUsersLabel")
    ),
    describeRecipientSelection(values, sources, t),
    describeDatasetSelection(values, sources, t),
  ];
}

export function mergeActivity(savedValues, ownValues, keepOwn) {
  // A selection brings everything that depends on it, for example its own assessment.
  const takeFrom = (...keys) =>
    keys.some((key) => keepOwn.has(key)) ? ownValues : savedValues;

  const { tables } = takeFrom(
    "dataset",
    "datasetAssessment",
    "overriddenScores"
  );

  return {
    ...mergeFields(savedValues, ownValues, keepOwn),
    sharedUsernames: mergeSharedUsers(
      savedValues.sharedUsernames,
      ownValues.sharedUsernames,
      keepOwn
    ),
    recipientId: takeFrom("recipient").recipientId,
    recipientAssessmentId: takeFrom("recipient", "recipientAssessment")
      .recipientAssessmentId,
    datasetId: takeFrom("dataset").datasetId,
    datasetAssessmentId: takeFrom("dataset", "datasetAssessment")
      .datasetAssessmentId,
    // The keys of single scores only exist if both sides override the same assessment.
    tables:
      tables && mergeAttributeScores(tables, ownValues.tables || [], keepOwn),
  };
}

/** The backend checks that each assessment belongs to the selected record. */
export function buildDataSharingActivityPayload(values) {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    releaseModel: values.releaseModel,
    sharedUsernames: values.sharedUsernames,
    datasetId: values.datasetId,
    datasetAssessmentId: values.datasetAssessmentId,
    recipientId: values.recipientId || null,
    recipientAssessmentId: values.recipientAssessmentId || null,
    tableAssessments: buildTablesPayload(values.tables || []),
  };
}
