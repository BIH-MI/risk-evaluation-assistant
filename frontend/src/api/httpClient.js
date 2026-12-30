export const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8080";

let sessionStatus = "active";
const sessionListeners = new Set();

function setSessionStatus(status) {
  if (sessionStatus === status) return;
  sessionStatus = status;
  sessionListeners.forEach((listener) => listener());
}

/**
 * Tracks whether the current access token has expired or was rejected by the
 * backend (401), or whether the backend refuses the account itself, because its
 * user name is already in use. The authentication guard owns the single user-facing
 * message for these states, so screens read them to avoid stacking their own error
 * on top.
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
 * Extracts the backend's actual error message from a failed response and
 * throws it as a standard Error. Spring's exception handlers return either a
 * JSON body ({message}/{error}) or plain text depending on which handler
 * matched, so both are tried before falling back to defaultMsg.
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
