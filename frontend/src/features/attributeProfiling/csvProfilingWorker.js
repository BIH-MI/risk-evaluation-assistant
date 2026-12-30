/* eslint-env worker */
/* global globalThis */
import { CSV_ERROR, profileCsvFile } from "./csvProfiling";

// Receives one file and answers with its profile or with the details of an error.
globalThis.onmessage = async ({ data: file }) => {
  try {
    globalThis.postMessage({ profile: await profileCsvFile(file) });
  } catch (error) {
    globalThis.postMessage({
      errorCode: error.code || CSV_ERROR.UNREADABLE,
      columnNames: error.columnNames,
    });
  }
};
