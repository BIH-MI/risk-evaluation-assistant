import { useTranslation } from "react-i18next";
import { useAuth } from "react-oidc-context";

import { formatDateTime } from "utils/formatDate";

/**
 * Tells the user who saved a newer version of a record and when.
 *
 * The same account can edit a record in several tabs. Only a different username
 * therefore shows that the newer version comes from another user.
 *
 * @param {string} recordType - Key of the record in common.versionConflict.records.
 * @param {Object} modification
 * @param {boolean} [modification.isDeleted] - There is no newer version, because the
 *   record was deleted.
 * @param {string} [modification.modifiedBy] - Username, if it is known.
 * @param {string} [modification.modificationDate] - If it is known.
 * @returns {{title: string, message: string}}
 */
export function useModificationTexts(
  recordType,
  { isDeleted = false, modifiedBy, modificationDate }
) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const getText = (key, values) => t(`common.versionConflict.${key}`, values);
  const date = formatDateTime(modificationDate, i18n.language, "long");
  const isOwnVersion = modifiedBy === user?.profile?.preferred_username;

  const getTitleKey = () => {
    if (isDeleted) return "deletedMeanwhile";
    return modifiedBy && !isOwnVersion
      ? "modifiedByOther"
      : "modifiedMeanwhile";
  };
  const getVersionKey = () => {
    if (!date) return "savedMeanwhile";
    if (!modifiedBy) return "savedOn";
    return isOwnVersion ? "savedByYou" : "savedBy";
  };

  const sentences = [
    !isDeleted && getText(getVersionKey(), { user: modifiedBy, date }),
    getText("changesPreserved"),
  ];
  return {
    title: getText(getTitleKey(), { record: getText(`records.${recordType}`) }),
    message: sentences.filter(Boolean).join(" "),
  };
}
