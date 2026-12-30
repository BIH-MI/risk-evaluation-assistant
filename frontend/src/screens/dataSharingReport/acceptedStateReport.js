import { getAttributeStatistics } from "features/attributeProfiling/attributeStatistics";
import { normalizeScores } from "./attributeClassification";

/** States from earlier versions of REA contain only name and version. */
const getConfiguration = (assessment) =>
  assessment &&
  (assessment.configuration ?? {
    name: assessment.configurationName,
    version: assessment.configurationVersion,
  });

/** States from earlier versions of REA contain the scores, but not the classification. */
const getClassification = ({ quasiIdentifier, sensitiveAttribute }) =>
  quasiIdentifier === undefined
    ? undefined
    : { quasiIdentifier, sensitiveAttribute };

/** Groups the recorded columns by table. Their statistics were not recorded. */
function buildTables(attributes) {
  const tableNames = [...new Set(attributes.map(({ table }) => table))];

  return tableNames.map((tableName) => ({
    id: tableName,
    tableName,
    attributes: attributes
      .filter(({ table }) => table === tableName)
      .map(({ directIdentifier, excluded, ...attribute }) => ({
        ...normalizeScores({
          ...attribute,
          isDirectIdentifier: directIdentifier,
          isExcluded: excluded,
        }),
        statistics: getAttributeStatistics(),
        recordedClassification: getClassification(attribute),
      })),
  }));
}

/**
 * Brings the recorded state of an accepted activity into the form of a current report, so
 * that both have the same export.
 *
 * All values come from the recorded state. The assessments and configurations can have
 * changed since the acceptance, so nothing is calculated again and no missing value is
 * taken from them. The export names details that earlier versions of REA did not record.
 *
 * @param {Object} state - See ActivitySnapshotDTO. An assessment is missing if the user may
 *   not view it, and null if there was none.
 */
export function buildAcceptedStateReport(state) {
  const {
    datasetAssessment,
    recipientAssessment,
    recipientWithoutAssessment,
    result,
  } = state;
  const hadRecipientAssessment = recipientAssessment !== null;
  const attributeScoring = datasetAssessment?.attributeScoring;

  return {
    isAcceptedState: true,
    activity: {
      name: state.name,
      releaseModel: state.releaseModel,
      reviewStatus: "ACCEPTED",
      recipientName:
        recipientAssessment?.assessedRecordName ??
        recipientWithoutAssessment?.name,
      // The export only checks whether these records existed.
      datasetAssessmentId: datasetAssessment !== null,
      recipientId:
        hadRecipientAssessment || Boolean(recipientWithoutAssessment),
      recipientAssessmentId: hadRecipientAssessment,
    },
    datasetAssessment: datasetAssessment && {
      datasetName: datasetAssessment.assessedRecordName,
      creationDate: datasetAssessment.creationDate,
    },
    recipientAssessment,
    datasetConfiguration: getConfiguration(datasetAssessment),
    recipientConfiguration: getConfiguration(recipientAssessment),
    attributeScoringSystem: {
      name: datasetAssessment?.scoringSystemName,
      versionNumber: attributeScoring?.scoringSystemVersion,
    },
    identifiabilityThreshold: attributeScoring?.identifiabilityThreshold,
    sensitivityThreshold: attributeScoring?.sensitivityThreshold,
    effectiveTables: buildTables(datasetAssessment?.attributes ?? []),
    totalRiskResult: {
      ...result,
      // The answers are recorded with their assessments, because not every user of the
      // activity may view them.
      datasetQuestions: datasetAssessment?.questions,
      recipientQuestions: recipientAssessment?.questions,
    },
    thresholdSource: result.manualThresholdApplied
      ? "thresholdSaved"
      : "thresholdConfigured",
  };
}
