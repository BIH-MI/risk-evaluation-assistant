/**
 * Compares three versions of a record: the one that a form was opened with, the one that
 * is saved now, and the entries of the form.
 *
 * Every version is described by a list of fields:
 *   key          - stable identifier based on database IDs, so that renamed or reordered
 *                  entries are still recognized; the form highlights fields by this key,
 *   type         - "field", "question" or "attribute",
 *   attribute    - name of the dataset attribute, if the field is one of its properties,
 *   label        - translated name of the field, or the text of the question,
 *   value        - compared with the other versions,
 *   text         - shows the value to the user,
 *   parts        - fields that depend on the value, for example the properties of an
 *                  attribute or the scores of the selected assessment,
 *   defaultParts - parts that a newly selected value starts with.
 *
 * A version without a certain field does not have it yet, or it was removed.
 */

/** Value of an object that is described by its parts, such as a table or an attribute. */
export const EXISTS = "exists";

const byKey = (fields = []) =>
  new Map(fields.map((field) => [field.key, field]));

const getAllKeys = (...versions) => [
  ...new Set(versions.flatMap((fields) => [...fields.keys()])),
];

/**
 * Lists the differences between two versions of the same fields in as much detail as
 * possible: a field with an unchanged value is replaced by its changed parts.
 */
function listDifferences(earlierFields, laterFields) {
  const earlier = byKey(earlierFields);
  const later = byKey(laterFields);

  return getAllKeys(earlier, later).flatMap((key) => {
    const before = earlier.get(key);
    const after = later.get(key);
    return before && after && before.value === after.value
      ? listDifferences(before.parts, after.parts)
      : { before, after };
  });
}

const isSameField = (left, right) =>
  left && right
    ? listDifferences([left], [right]).length === 0
    : left === right;

/**
 * Lists the parts of a field that are worth mentioning next to its value.
 *
 * If the value is still the same, these are the parts that differ from the original
 * version. A new value has parts of its own, for example the scores of another
 * assessment. They are compared with the defaults of the new value instead.
 */
function listChangedParts(before, after) {
  const hasSameValue = Boolean(before) && before.value === after.value;
  const differences = listDifferences(
    hasSameValue ? before.parts : after.defaultParts,
    after.parts
  );

  return differences.flatMap((difference) => {
    if (difference.after) {
      return [
        difference.after,
        ...listChangedParts(difference.before, difference.after),
      ];
    }
    // The part was removed, or the new value does not have it.
    return hasSameValue ? { ...difference.before, text: undefined } : [];
  });
}

/** Describes how a field looks in the three versions. */
function toChange({ before, saved, own }) {
  const { key, type, attribute, label } = before || saved || own;
  const toVersion = (field) =>
    field && {
      text: field.text,
      changedParts: listChangedParts(before, field),
    };

  return {
    key,
    type,
    attribute,
    label,
    before: toVersion(before),
    saved: toVersion(saved),
    own: toVersion(own),
  };
}

/**
 * Compares the versions of a record.
 *
 * As long as a field has the same value in all versions, its parts are compared one by
 * one. Otherwise, the parts belong to different values and cannot be combined, so the
 * field is compared as a whole.
 *
 * @returns {Object} The changes, grouped by what happens to them:
 *   adopted   - only changed in the saved version,
 *   kept      - only changed in the form,
 *   conflicts - changed differently on both sides, so the user has to choose,
 *   lost      - changed in the form, but the attribute or table they belong to was
 *               removed from the saved version.
 *   Fields that both sides changed to the same value are left out.
 */
export function compareVersions({
  original,
  saved: savedVersion,
  own: ownVersion,
}) {
  const [originalFields, savedFields, ownFields] = [
    original,
    savedVersion,
    ownVersion,
  ].map(byKey);
  const result = { adopted: [], kept: [], conflicts: [], lost: [] };

  getAllKeys(originalFields, savedFields, ownFields).forEach((key) => {
    const before = originalFields.get(key);
    const saved = savedFields.get(key);
    const own = ownFields.get(key);
    const hasSameValue =
      before &&
      saved &&
      own &&
      before.value === saved.value &&
      before.value === own.value;

    if (hasSameValue) {
      const partChanges = compareVersions({
        original: before.parts,
        saved: saved.parts,
        own: own.parts,
      });
      Object.keys(result).forEach((group) =>
        result[group].push(...partChanges[group])
      );
      return;
    }
    if (isSameField(saved, own)) return;

    const change = toChange({ before, saved, own });
    if (isSameField(before, own)) {
      result.adopted.push(change);
    } else if (isSameField(before, saved)) {
      result.kept.push(change);
    } else if (saved) {
      result.conflicts.push(change);
    } else {
      // Someone else removed the object, for example an attribute. The changes that the
      // user made to it are listed, because they cannot be saved anymore.
      result.adopted.push(change);
      listDifferences([before], [own])
        .filter(({ after }) => after)
        .forEach((difference) =>
          result.lost.push(
            toChange({ before: difference.before, own: difference.after })
          )
        );
    }
  });

  return result;
}

/**
 * Tells for every changed field from which version the combined form takes it.
 *
 * @param {Object} comparison - Result of compareVersions.
 * @param {Set<string>} keepOwn - Keys of the changes that are taken from the form.
 * @returns {Object} "saved" or "own" by field key.
 */
export function getFieldSources({ adopted, kept, conflicts }, keepOwn) {
  return Object.fromEntries(
    [...adopted, ...kept, ...conflicts].flatMap((change) => {
      const source = keepOwn.has(change.key) ? "own" : "saved";
      const changedParts = change[source]?.changedParts || [];
      return [change, ...changedParts].map(({ key }) => [key, source]);
    })
  );
}

/** Field of a simple text input. */
export const textField = (key, label, text) => ({
  key,
  type: "field",
  label,
  value: text,
  text,
});

/**
 * Takes the values whose key is in keepOwn from the form and all others from the saved
 * version.
 *
 * @param {Function} [getKey] - Key of a value; its name in the form by default.
 */
export function mergeFields(
  savedValues,
  ownValues,
  keepOwn,
  getKey = (name) => name
) {
  return Object.fromEntries(
    Object.keys(savedValues).map((name) => [
      name,
      (keepOwn.has(getKey(name)) ? ownValues : savedValues)[name],
    ])
  );
}

/** Key of a dataset attribute or of one of its properties. */
export const attributeKey = (attributeId, property) =>
  property
    ? `attribute:${attributeId}:${property}`
    : `attribute:${attributeId}`;

/** Names an attribute. Its table is only mentioned if there are several. */
export const getAttributeName = (name, tableName, tables) =>
  tables.length > 1 ? `${tableName} / ${name}` : name;

/**
 * Field of a dataset attribute, whose properties are compared one by one.
 *
 * @param {Object} attribute - {id, name}
 * @param {Object[]} properties - {property, label, value, text, parts}; the optional
 *   parts are properties, too.
 */
export function attributeField({ id, name }, properties, t) {
  const toPropertyField = ({ property, parts, ...field }) => ({
    ...field,
    key: attributeKey(id, property),
    type: "attribute",
    attribute: name,
    parts: parts?.map(toPropertyField),
  });
  const parts = properties.map(toPropertyField);

  return {
    key: attributeKey(id),
    type: "attribute",
    attribute: name,
    label: t("common.versionConflict.columns.attribute"),
    value: EXISTS,
    text: t("common.versionConflict.available"),
    parts,
    // An added attribute is listed without its properties.
    defaultParts: parts,
  };
}

export const sharedUserKey = (username) => `sharedUser:${username}`;

/** One field per user, so that added and removed users can be combined. */
export function describeSharedUsers(usernames, label) {
  return usernames.map((username) => ({
    key: sharedUserKey(username),
    type: "field",
    label,
    value: EXISTS,
    text: username,
  }));
}

export function mergeSharedUsers(savedUsernames, ownUsernames, keepOwn) {
  const isOwnChange = (username) => keepOwn.has(sharedUserKey(username));
  return [
    ...savedUsernames.filter((username) => !isOwnChange(username)),
    ...ownUsernames.filter(isOwnChange),
  ];
}
