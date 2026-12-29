const UTF_8 = "utf-8";

// Excel writes CSV files in this encoding on Western European Windows systems, unless "CSV
// UTF-8" is selected.
const WINDOWS_ENCODING = "windows-1252";

/** Excel and other tools start a UTF-8 file with a byte order mark. */
async function hasUtf8Mark(file) {
  const [first, second, third] = new Uint8Array(
    await file.slice(0, 3).arrayBuffer()
  );
  return first === 0xef && second === 0xbb && third === 0xbf;
}

/**
 * Checks whether a file is UTF-8. All other files are read with the Windows encoding. As
 * UTF-8, their special characters would all become the same replacement character, so that
 * "Müller" and "Möller" would count as one value.
 *
 * The Windows encoding has a separate character for every byte. Different values therefore
 * stay different, even if a file uses another encoding and some letters look wrong.
 */
async function detectEncoding(file) {
  // Browsers read the first chunk of a marked file as UTF-8 in any case. The other chunks have
  // to match, even if the file contains a broken character.
  if (await hasUtf8Mark(file)) return UTF_8;

  // The stream decodes the file piece by piece, so a large file is never completely in memory.
  return file
    .stream()
    .pipeThrough(new TextDecoderStream(UTF_8, { fatal: true }))
    .pipeTo(new WritableStream())
    .then(
      () => UTF_8,
      () => WINDOWS_ENCODING
    );
}

/**
 * Returns the position behind a character that starts before the given position and ends
 * after it, otherwise the position itself. A character has up to four bytes in UTF-8, and
 * only its second to fourth byte are between 0x80 and 0xBF.
 */
async function moveBehindCharacter(file, position) {
  const nextBytes = new Uint8Array(
    await file.slice(position, position + 3).arrayBuffer()
  );
  const offset = nextBytes.findIndex((byte) => byte < 0x80 || byte > 0xbf);
  return position + (offset === -1 ? nextBytes.length : offset);
}

/**
 * Prepares a CSV file for Papa Parse, which cuts it into chunks of bytes and decodes every
 * chunk on its own. A letter such as "ö" has two bytes. If a cut lay between them, "Köln"
 * would become a different text, and the statistics would count a value that does not exist.
 *
 * @param {File} file
 * @param {number} chunkSize Number of bytes in a chunk.
 * @returns {Promise<{source: Object, encoding: string}>} `source` replaces the file. It has
 *   the two properties of a file that Papa Parse uses.
 */
export async function createCsvFileSource(file, chunkSize) {
  const cuts = new Map();
  for (let position = chunkSize; position < file.size; position += chunkSize) {
    cuts.set(position, await moveBehindCharacter(file, position));
  }
  const getCut = (position) => cuts.get(position) ?? position;

  return {
    source: {
      size: file.size,
      slice: (start, end) => file.slice(getCut(start), getCut(end)),
    },
    encoding: await detectEncoding(file),
  };
}
