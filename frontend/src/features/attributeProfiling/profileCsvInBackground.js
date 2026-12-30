import { CSV_ERROR, CsvProfilingError, profileCsvFile } from "./csvProfiling";

function createWorker() {
  if (typeof Worker === "undefined") return null;
  try {
    return new Worker(new URL("./csvProfilingWorker.js", import.meta.url));
  } catch {
    return null;
  }
}

/**
 * Profiles a CSV file in a web worker, so that large files do not block the
 * page. Browsers without workers profile the file on the main thread. In both
 * cases the file stays in the browser.
 */
export function profileCsvInBackground(file) {
  const worker = createWorker();
  if (!worker) return profileCsvFile(file);

  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data: { profile, errorCode, columnNames } }) => {
      worker.terminate();
      if (profile) resolve(profile);
      else reject(new CsvProfilingError(errorCode, columnNames));
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new CsvProfilingError(CSV_ERROR.UNREADABLE));
    };
    worker.postMessage(file);
  });
}
