import * as XLSX from "xlsx";

/**
 * Writes formatted Excel files.
 *
 * The free edition of SheetJS writes values, number formats, and column widths, but no
 * fonts, colors, line breaks, or frozen rows. An Excel file is a ZIP archive of XML
 * documents, so the formatting is added to the documents that SheetJS has written. The
 * ZIP functions belong to the same library.
 */

const FILE_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const BORDER_COLOR = "D9D9D9";

/** Without the expected content, a change could make the whole file unreadable. */
function replaceContent(xml, pattern, replacement) {
  const changedXml = xml.replace(pattern, replacement);
  if (changedXml === xml) {
    throw new Error("Unexpected content of the Excel file");
  }
  return changedXml;
}

/** Appends entries to a list such as <fonts count="1">…</fonts>. */
const appendEntries = (xml, listName, entries) =>
  replaceContent(
    xml,
    new RegExp(`<${listName} count="(\\d+)">(.*?)</${listName}>`),
    (_, count, content) =>
      `<${listName} count="${Number(count) + entries.length}">` +
      `${content}${entries.join("")}</${listName}>`
  );

const toFontXml = ({ bold, italic }) =>
  `<font>${bold ? "<b/>" : ""}${italic ? "<i/>" : ""}<sz val="11"/>` +
  '<color theme="1"/><name val="Calibri"/><family val="2"/></font>';

const toFillXml = ({ fill }) =>
  fill
    ? `<fill><patternFill patternType="solid"><fgColor rgb="FF${fill}"/></patternFill></fill>`
    : '<fill><patternFill patternType="none"/></fill>';

const BORDER_XML = `<border>${["left", "right", "top", "bottom"]
  .map(
    (side) => `<${side} style="thin"><color rgb="FF${BORDER_COLOR}"/></${side}>`
  )
  .join("")}<diagonal/></border>`;

const getNumberFormats = (stylesXml) =>
  stylesXml.match(/<xf [^>]*applyNumberFormat="1"\/>/g);

/**
 * Adds the cell styles to the style sheet. A cell refers to one entry that contains both
 * its number format and its style, so every style is combined with every number format.
 */
function addStyles(stylesXml, styles) {
  const numberFormats = getNumberFormats(stylesXml);
  const combinations = styles.flatMap(({ align = "general" }, index) =>
    numberFormats.map((numberFormat) =>
      numberFormat
        .replace('fontId="0"', `fontId="${index + 1}"`)
        // Excel reserves the first two fills.
        .replace('fillId="0"', `fillId="${index + 2}"`)
        .replace('borderId="0"', 'borderId="1"')
        .replace(
          "/>",
          ' applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
            `<alignment horizontal="${align}" vertical="top" wrapText="1"/></xf>`
        )
    )
  );

  return [
    ["fonts", styles.map(toFontXml)],
    ["fills", styles.map(toFillXml)],
    ["borders", [BORDER_XML]],
    ["cellXfs", combinations],
  ].reduce(
    (xml, [listName, entries]) => appendEntries(xml, listName, entries),
    stylesXml
  );
}

/** Freezes the header row and prints the sheet on landscape pages of full width. */
function addPageLayout(sheetXml) {
  const withFrozenHeader = replaceContent(
    sheetXml,
    '<sheetView workbookViewId="0"/>',
    '<sheetView workbookViewId="0">' +
      '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
      "</sheetView>"
  );
  const withFittingWidth = replaceContent(
    withFrozenHeader,
    "<dimension",
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension'
  );
  // Paper size 9 is A4. A height of 0 means as many pages as needed.
  return replaceContent(
    withFittingWidth,
    "<ignoredErrors",
    '<pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/><ignoredErrors'
  );
}

/** Cells with the same style have the same key. */
const getStyleKey = ({ style = {} }) => JSON.stringify(style);

const listCells = (worksheet) =>
  Object.keys(worksheet)
    .filter((address) => !address.startsWith("!"))
    .map((address) => worksheet[address]);

function createWorkbook(sheets) {
  const workbook = XLSX.utils.book_new();

  sheets.forEach(({ name, rows, columnWidths }) => {
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet["!cols"] = columnWidths.map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });
  // Repeats the header row on every printed page.
  workbook.Workbook = {
    Names: sheets.map(({ name }, index) => ({
      Name: "_xlnm.Print_Titles",
      Sheet: index,
      Ref: `'${name}'!$1:$1`,
    })),
  };

  return workbook;
}

function createFile(sheets) {
  const workbook = createWorkbook(sheets);
  const worksheets = sheets.map(({ name }) => workbook.Sheets[name]);
  const styleKeys = [
    ...new Set(worksheets.flatMap(listCells).map(getStyleKey)),
  ];

  const archive = XLSX.CFB.read(
    new Uint8Array(XLSX.write(workbook, { type: "array", bookType: "xlsx" })),
    { type: "array" }
  );
  const readDocument = (path) =>
    new TextDecoder().decode(XLSX.CFB.find(archive, path).content);
  const writeDocument = (path, xml) =>
    XLSX.CFB.utils.cfb_add(archive, path, new TextEncoder().encode(xml));

  const stylesXml = readDocument("/xl/styles.xml");
  const numberFormatCount = getNumberFormats(stylesXml).length;
  writeDocument(
    "/xl/styles.xml",
    addStyles(
      stylesXml,
      styleKeys.map((key) => JSON.parse(key))
    )
  );

  worksheets.forEach((worksheet, index) => {
    const path = `/xl/worksheets/sheet${index + 1}.xml`;
    // The entries of the first style follow the original ones, see addStyles.
    const styledXml = readDocument(path).replace(
      /<c r="([A-Z]+\d+)"(?: s="(\d+)")?/g,
      (_, address, numberFormat = 0) => {
        const style = styleKeys.indexOf(getStyleKey(worksheet[address])) + 1;
        const entry = style * numberFormatCount + Number(numberFormat);
        return `<c r="${address}" s="${entry}"`;
      }
    );
    writeDocument(path, addPageLayout(styledXml));
  });

  return XLSX.CFB.write(archive, {
    type: "array",
    fileType: "zip",
    compression: true,
  });
}

/**
 * Creates an Excel file and downloads it. The first row of every sheet is its header.
 *
 * Cells are texts, numbers, or cell objects of SheetJS, which can have a style:
 * {bold, italic, fill, align}. Fill colors are hexadecimal without "#". Texts are never
 * written as formulas, so a text such as "=1+1" stays a text.
 *
 * @param {{name: string, rows: Array[], columnWidths: number[]}[]} sheets
 * @param {string} filename
 */
export function downloadWorkbook(sheets, filename) {
  const url = URL.createObjectURL(
    new Blob([createFile(sheets)], { type: FILE_TYPE })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  // The browser may still need the address when the download starts.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
