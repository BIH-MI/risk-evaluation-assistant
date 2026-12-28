import { useEffect, useRef, useState } from "react";

/**
 * Loads data that a page needs before it can be used, for example the records that
 * can be selected in a form.
 *
 * The data is loaded only once. A renewed access token must not replace it while
 * the user is working with it.
 *
 * @param {?Function} load - (token) => Promise; null if no data is needed.
 * @param {?string} token - Access token of the user.
 * @returns {{data: ?Object, error: ?Error}} data is null until it is loaded.
 */
export function useInitialData(load, token) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  // Gives the effect the current function of the page.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const isMissing = Boolean(load) && data === null;

  useEffect(() => {
    if (!token || !isMissing) return undefined;

    let isCurrent = true;
    loadRef
      .current(token)
      .then((loadedData) => {
        if (!isCurrent) return;
        setData(loadedData);
        setError(null);
      })
      .catch((loadError) => {
        if (isCurrent) setError(loadError);
      });

    return () => {
      isCurrent = false;
    };
  }, [isMissing, token]);

  return { data, error };
}
