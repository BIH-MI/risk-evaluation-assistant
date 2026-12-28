import { useSyncExternalStore } from "react";

import { sessionState } from "api/httpClient";

/**
 * True once the current token has expired or an API call was rejected with 401.
 */
export function useSessionExpired() {
  return useSyncExternalStore(sessionState.subscribe, sessionState.isExpired);
}
