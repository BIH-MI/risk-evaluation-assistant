/**
 * Redux thunks reject with these details of an API error, because an Error
 * object must not be stored in an action. Screens receive them from
 * `dispatch(thunk()).unwrap()`.
 */
export function toErrorDetails({ code, message, status }) {
  return { code, message, status };
}

export function getErrorMessage(error, fallback = "") {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (error.message) return error.message;
  return fallback;
}

/** Message of a rejected thunk that a slice stores for the list screens. */
export function getRejectedMessage(action) {
  return getErrorMessage(action.payload, action.error.message);
}

/** Someone else saved a newer version of the record in the meantime. */
export function isStaleVersionError(error) {
  return error?.code === "STALE_VERSION";
}

/** The deletion would also remove activities of other users or accepted activities. */
export function isDeletionBlockedError(error) {
  return error?.code === "PROTECTED_ACTIVITIES";
}

/** The activity was not accepted because its risk assessment is incomplete. */
export function isResultIncompleteError(error) {
  return error?.code === "RESULT_INCOMPLETE";
}

/** The dataset has attributes that the submitted assessment does not rate. */
export function isRatingMissingError(error) {
  return error?.code === "ATTRIBUTE_RATINGS_MISSING";
}

/** The record or one that it refers to was deleted, or the user may no longer use it. */
export function isAccessLostError(error) {
  return error?.status === 403 || error?.status === 404;
}
