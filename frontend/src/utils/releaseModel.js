import nonPublicIcon from "assets/images/icons/release-models/non-public.png";
import publicIcon from "assets/images/icons/release-models/public.png";
import semiPublicIcon from "assets/images/icons/release-models/semi-public.png";

/** Release models in the order of the selection, with their icons. */
export const RELEASE_MODEL_ICONS = Object.freeze({
  NON_PUBLIC: nonPublicIcon,
  SEMI_PUBLIC: semiPublicIcon,
  PUBLIC: publicIcon,
});

/**
 * Only non-public releases take the recipient into account. The other models
 * assume that an attack is certain, so no recipient can lower the probability.
 */
export const requiresRecipientAssessment = (releaseModel) =>
  releaseModel === "NON_PUBLIC";

/** Public releases can name a recipient that was not assessed. */
export const allowsUnassessedRecipient = (releaseModel) =>
  releaseModel === "PUBLIC";

/** False for activities whose release model was never recorded. */
export const hasFixedAttackProbability = (releaseModel) =>
  Boolean(releaseModel) && !requiresRecipientAssessment(releaseModel);

/** Display name; activities from before release models existed have none. */
export const getReleaseModelLabel = (releaseModel, t) =>
  releaseModel
    ? t(`dataSharingActivities.form.releaseModels.${releaseModel}`)
    : t("dataSharingActivities.releaseModelNotRecorded");

export const getReleaseModelDescription = (releaseModel, t) =>
  releaseModel
    ? t(`dataSharingActivities.form.releaseModelDescriptions.${releaseModel}`)
    : t("dataSharingActivities.form.releaseModelRequired");
