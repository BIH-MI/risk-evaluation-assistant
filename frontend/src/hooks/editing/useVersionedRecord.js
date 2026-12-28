import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { compareVersions, getFieldSources } from "utils/compareVersions";
import { isAccessLostError, isStaleVersionError } from "utils/errors";

const NO_FIELD_SOURCES = {};

/**
 * Loads a saved record into a form and saves it without overwriting changes that
 * someone else saved in the meantime.
 *
 * The backend rejects changes that are based on an outdated version. The entries
 * then stay in the form, and the user compares them with the saved version in the
 * VersionConflictDialog.
 *
 * The record is loaded only once. A renewed access token or a refreshed list must
 * not replace the entries of the user.
 *
 * @param {Object} options
 * @param {?number} options.recordId - Saved record, or null for a new one.
 * @param {?string} options.token - Access token of the user.
 * @param {?string} options.viewPath - Read-only page for users who may not edit
 *   the record; null if the form is already read-only.
 * @param {Function} options.load - Loads the saved version of the record.
 * @param {Function} options.toValues - (record) => values of the form.
 * @param {Function} options.setValues - (values, record) => void; fills the form.
 * @param {Function} options.describe - (values, record) => fields, see compareVersions.
 * @param {Function} options.merge - (savedValues, ownValues, keepOwn) => values;
 *   keepOwn contains the keys of the fields to take from the form.
 * @param {Function} [options.isVersionSpecific] - (values, record) => boolean; true
 *   if the entries only apply to the version that the user has seen, for example a
 *   review decision. They are never saved based on a newer version on their own.
 * @returns {Object} The record is null until it is loaded; show FormLoading with
 *   the loadError until then. The fieldSources tell the FieldSourcesProvider which
 *   fields to highlight after the user has combined two versions.
 */
export function useVersionedRecord(options) {
  const { recordId, token } = options;
  const navigate = useNavigate();

  // The version of the record that the entries of the form are based on.
  const [record, setRecord] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [fieldSources, setFieldSources] = useState(NO_FIELD_SOURCES);

  // Gives the loading effect the current functions of the form, without loading the
  // record again when they change.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const isLoaded = record?.id === recordId;

  useEffect(() => {
    if (!recordId || !token || isLoaded) return undefined;

    let isCurrent = true;
    optionsRef.current
      .load()
      .then((loadedRecord) => {
        if (!isCurrent) return;
        const { viewPath, toValues, setValues } = optionsRef.current;
        if (viewPath && !loadedRecord.permissions.canEdit) {
          navigate(viewPath, { replace: true });
          return;
        }
        setLoadError(null);
        setFieldSources(NO_FIELD_SOURCES);
        setRecord(loadedRecord);
        setValues(toValues(loadedRecord), loadedRecord);
      })
      .catch((error) => {
        if (isCurrent) setLoadError(error);
      });

    return () => {
      isCurrent = false;
    };
  }, [isLoaded, navigate, recordId, token]);

  /**
   * Fills the form with the saved version and the entries that the user keeps. The form
   * is then based on the saved version, so the next attempt to save it can succeed.
   */
  const combineVersions = (latestRecord, values, keepOwn) => {
    setRecord(latestRecord);
    options.setValues(
      options.merge(options.toValues(latestRecord), values, keepOwn),
      latestRecord
    );
  };

  /**
   * Sends the entries based on one version of the record. If someone else has saved a
   * newer version, both sides are compared before anything else is sent.
   *
   * @returns {Promise<boolean>} True if the entries are saved; false if the user has to
   *   check the comparison first.
   */
  const saveBasedOn = async (baseRecord, values, sendUpdate) => {
    let staleVersionError;
    try {
      await sendUpdate(baseRecord.version);
      return true;
    } catch (error) {
      if (!isStaleVersionError(error)) throw error;
      staleVersionError = error;
    }

    const { load, toValues, describe, isVersionSpecific } = options;
    const latestRecord = await load();
    const comparison = compareVersions({
      original: describe(toValues(baseRecord), baseRecord),
      saved: describe(toValues(latestRecord), latestRecord),
      own: describe(values, baseRecord),
    });
    const { adopted, kept, conflicts } = comparison;

    // Lost changes always come with an adopted removal, so they open the dialog, too.
    if (adopted.length + conflicts.length > 0) {
      setConflict({ latestRecord, values, comparison });
      return false;
    }
    // Nobody else changed these entries. If they are already part of the saved
    // version, an earlier attempt was successful although its response got lost.
    if (kept.length === 0) return true;
    // The user has not seen the newer version yet. The form now shows it together with
    // the entries, and the user has to save again.
    if (isVersionSpecific?.(values, baseRecord)) {
      combineVersions(
        latestRecord,
        values,
        new Set(kept.map(({ key }) => key))
      );
      throw staleVersionError;
    }
    // The newer version did not change any field of the form, so nothing is overwritten.
    return saveBasedOn(latestRecord, values, sendUpdate);
  };

  /**
   * Saves the entries of the form.
   *
   * @param {Object} values - Current values of the form.
   * @param {Function} sendUpdate - (version) => Promise; sends the values.
   * @returns {Promise<boolean>} False if the dialog needs the user's attention.
   *   Rejects with the stale version error if version-specific entries have to be
   *   saved again.
   */
  const save = async (values, sendUpdate) => {
    try {
      return await saveBasedOn(record, values, sendUpdate);
    } catch (error) {
      if (!isAccessLostError(error)) throw error;
      setConflict({ error, entries: options.describe(values, record) });
      return false;
    }
  };

  /** Combines both versions in the form. Nothing is saved before the user does so. */
  const applyComparison = (keepOwn) => {
    combineVersions(conflict.latestRecord, conflict.values, keepOwn);
    setFieldSources(getFieldSources(conflict.comparison, keepOwn));
    setConflict(null);
  };

  return {
    record: isLoaded ? record : null,
    loadError,
    save,
    fieldSources,
    conflictDialog: {
      conflict,
      onApply: applyComparison,
      onClose: () => setConflict(null),
    },
  };
}
