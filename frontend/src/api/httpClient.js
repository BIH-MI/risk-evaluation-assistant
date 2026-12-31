export const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8080";

let sessionStatus = "active";
const sessionListeners = new Set();

function setSessionStatus(status) {
  if (sessionStatus === status) return;
  sessionStatus = status;
  sessionListeners.forEach((listener) => listener());
}

/**
 * Tells whether the access token has expired or was rejected (401), and whether the
 * backend refuses the account, because its user name is already in use. The
 * authentication guard shows one message for each of these states, so the pages do not
 * show another error.
 */
export const sessionState = {
  subscribe(listener) {
    sessionListeners.add(listener);
    return () => sessionListeners.delete(listener);
  },
  isExpired: () => sessionStatus === "expired",
  isAccountRefused: () => sessionStatus === "accountRefused",
  expire: () => setSessionStatus("expired"),
  reset: () => setSessionStatus("active"),
};

/**
 * Throws an Error with the message of a failed response. The backend sends it as JSON or
 * as plain text; without a readable message, defaultMsg is used.
 */
export async function handleApiError(res, defaultMsg) {
  if (res.status === 401) sessionState.expire();

  const resClone = res.clone();
  let message = defaultMsg;
  let code;

  try {
    const errorData = await res.json();
    if (typeof errorData?.code === "string") {
      code = errorData.code;
      if (code === "ACCOUNT_NAME_IN_USE") setSessionStatus("accountRefused");
    }
    if (errorData?.message) {
      message = errorData.message;
    } else if (typeof errorData?.error === "string") {
      message = errorData.error;
    }
  } catch {
    try {
      const text = await resClone.text();
      if (text && !text.trim().startsWith("<")) {
        message = text;
      }
    } catch {
      // no readable body; fall back to defaultMsg
    }
  }

  const error = new Error(message);
  error.code = code;
  error.status = res.status;
  throw error;
}

/**
 * Returns one record of a list response. A record that is missing was deleted or
 * is no longer shared with the user, as in a 404 response.
 */
export function findRecord(records, id) {
  const record = records.find((item) => item.id === Number(id));
  if (record) return record;

  const error = new Error(
    "The record no longer exists or is no longer shared with you."
  );
  error.status = 404;
  throw error;
}
