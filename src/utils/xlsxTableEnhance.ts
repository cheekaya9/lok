import JSZip from "jszip";

function escapeXmlAttr(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function indexToColLetter(colIdxZeroBased: number): string {
  let n = colIdxZeroBased + 1;
  let letters = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

/**
 * Generates a valid OOXML Excel styles.xml defining:
 * - xf 0: default
 * - xf 1: styled bold table header (white text on rich blue #1D4ED8 + dark border)
 * - xf 2: clean data cell (thin #CBD5E1 borders + right/vertical-center alignment, no fill so TableStyleMedium2 row stripes work dynamically on sort/filter)
 */
function buildEnhancedStylesXml(): string {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts count="2">` +
    `<font><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/><family val="2"/></font>` +
    `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>` +
    `</fonts>` +
    `<fills count="3">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/><bgColor indexed="64"/></patternFill></fill>` +
    `</fills>` +
    `<borders count="3">` +
    `<border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border>` +
    `<left style="thin"><color rgb="FFCBD5E1"/></left>` +
    `<right style="thin"><color rgb="FFCBD5E1"/></right>` +
    `<top style="thin"><color rgb="FFCBD5E1"/></top>` +
    `<bottom style="thin"><color rgb="FFCBD5E1"/></bottom>` +
    `<diagonal/>` +
    `</border>` +
    `<border>` +
    `<left style="thin"><color rgb="FF1E40AF"/></left>` +
    `<right style="thin"><color rgb="FF1E40AF"/></right>` +
    `<top style="thin"><color rgb="FF1E40AF"/></top>` +
    `<bottom style="medium"><color rgb="FF1E3A8A"/></bottom>` +
    `<diagonal/>` +
    `</border>` +
    `</borders>` +
    `<cellStyleXfs count="1">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>` +
    `</cellStyleXfs>` +
    `<cellXfs count="3">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
    `<xf numFmtId="0" fontId="1" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">` +
    `<alignment horizontal="center" vertical="center" wrapText="1" readingOrder="2"/>` +
    `</xf>` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">` +
    `<alignment horizontal="right" vertical="center" readingOrder="2"/>` +
    `</xf>` +
    `</cellXfs>` +
    `<cellStyles count="1">` +
    `<cellStyle name="Normal" xfId="0" builtinId="0"/>` +
    `</cellStyles>` +
    `<dxfs count="0"/>` +
    `<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>` +
    `</styleSheet>`
  );
}

/**
 * Generates a real ECMA-376 Excel Table definition (xl/tables/table1.xml)
 * with filter dropdown arrows, banded rows (TableStyleMedium2), and exact header names.
 */
function buildTableXml(headers: string[], tableRef: string, tableName: string): string {
  const safeTableName = tableName.replace(/[^A-Za-z0-9_]/g, "_") || "ShipmentsTable";
  const colsXml = headers
    .map(
      (name, idx) =>
        `<tableColumn id="${idx + 1}" name="${escapeXmlAttr(name)}"/>`
    )
    .join("");

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="${safeTableName}" displayName="${safeTableName}" ref="${tableRef}" totalsRowShown="0">` +
    `<autoFilter ref="${tableRef}"/>` +
    `<tableColumns count="${headers.length}">${colsXml}</tableColumns>` +
    `<tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/>` +
    `</table>`
  );
}

/**
 * Post-processes a SheetJS-generated .xlsx buffer into a real formatted Excel Table:
 * - Converts the data range into a native Excel Table (xl/tables/table1.xml) with TableStyleMedium2
 * - Bold blue header row with pinned/frozen row 1 + AutoFilter dropdown arrows on every column
 * - RTL reading direction for Arabic sheets
 * - Clean cell borders and auto-sized row heights
 */
export async function enhanceWorkbookBytesWithExcelTable(
  rawXlsxBytes: Uint8Array | ArrayBuffer,
  headers: string[],
  rowCount: number,
  tableName: string = "ShipmentsTable"
): Promise<Uint8Array> {
  if (headers.length === 0 || rowCount < 1) {
    return rawXlsxBytes instanceof Uint8Array
      ? rawXlsxBytes
      : new Uint8Array(rawXlsxBytes);
  }

  // Ensure every table column header is non-empty and case-insensitively unique (strict Excel requirement)
  const seenLower = new Set<string>();
  const uniqueHeaders = headers.map((raw, idx) => {
    const base = String(raw ?? "").trim() || `عمود_${idx + 1}`;
    let candidate = base;
    let suffix = 2;
    while (seenLower.has(candidate.toLowerCase())) {
      candidate = `${base}_${suffix++}`;
    }
    seenLower.add(candidate.toLowerCase());
    return candidate;
  });

  const lastColLetter = indexToColLetter(uniqueHeaders.length - 1);
  const lastRowNumber = rowCount + 1; // row 1 = headers, rows 2..rowCount+1 = data
  const tableRef = `A1:${lastColLetter}${lastRowNumber}`;

  const zip = await JSZip.loadAsync(rawXlsxBytes);
  const sheetFile = zip.file("xl/worksheets/sheet1.xml");
  const contentTypesFile = zip.file("[Content_Types].xml");
  if (!sheetFile || !contentTypesFile) {
    return rawXlsxBytes instanceof Uint8Array
      ? rawXlsxBytes
      : new Uint8Array(rawXlsxBytes);
  }

  // 1. Replace styles.xml with bold header + bordered data styles
  zip.file("xl/styles.xml", buildEnhancedStylesXml());

  // 2. Add xl/tables/table1.xml
  zip.file("xl/tables/table1.xml", buildTableXml(uniqueHeaders, tableRef, tableName));

  // 3. Add xl/worksheets/_rels/sheet1.xml.rels referencing table1.xml
  const sheetRelsPath = "xl/worksheets/_rels/sheet1.xml.rels";
  const existingSheetRels = zip.file(sheetRelsPath);
  let tableRelId = "rId1";
  if (existingSheetRels) {
    const relsXml = await existingSheetRels.async("string");
    const ids = Array.from(relsXml.matchAll(/Id="rId(\d+)"/g)).map((m) => Number(m[1]));
    const maxId = ids.length > 0 ? Math.max(...ids) : 0;
    tableRelId = `rId${maxId + 1}`;
    const updatedRels = relsXml.replace(
      "</Relationships>",
      `<Relationship Id="${tableRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`
    );
    zip.file(sheetRelsPath, updatedRels);
  } else {
    zip.file(
      sheetRelsPath,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="${tableRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/>` +
        `</Relationships>`
    );
  }

  // 4. Register table1.xml content type in [Content_Types].xml
  let contentTypesXml = await contentTypesFile.async("string");
  if (!contentTypesXml.includes("/xl/tables/table1.xml")) {
    contentTypesXml = contentTypesXml.replace(
      "</Types>",
      `<Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`
    );
    zip.file("[Content_Types].xml", contentTypesXml);
  }

  // 5. Update xl/worksheets/sheet1.xml:
  //    - RTL + freeze row 1 (header row)
  //    - Style row 1 cells with s="1" (bold white on blue) and taller height
  //    - Style data row cells with s="2" (thin borders + RTL alignment)
  //    - Attach <tableParts count="1"><tablePart r:id="..."/></tableParts> before </worksheet>
  let sheetXml = await sheetFile.async("string");

  // Update <sheetViews> with rightToLeft="1" and frozen row 1
  const newSheetViews =
    `<sheetViews>` +
    `<sheetView workbookViewId="0" rightToLeft="1">` +
    `<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>` +
    `<selection pane="bottomLeft" activeCell="A2" sqref="A2"/>` +
    `</sheetView>` +
    `</sheetViews>`;

  if (/<sheetViews>[\s\S]*?<\/sheetViews>/.test(sheetXml)) {
    sheetXml = sheetXml.replace(/<sheetViews>[\s\S]*?<\/sheetViews>/, newSheetViews);
  } else {
    sheetXml = sheetXml.replace(
      /(<dimension[^>]*\/>)/,
      `$1${newSheetViews}`
    );
  }

  // Remove any worksheet-level <autoFilter> to avoid conflict with Table's own autoFilter
  sheetXml = sheetXml.replace(/<autoFilter[^>]*\/>/g, "");
  sheetXml = sheetXml.replace(/<autoFilter[^>]*>[\s\S]*?<\/autoFilter>/g, "");

  // Ensure default row height sits cleanly before <cols> or <sheetData>
  if (!sheetXml.includes("<sheetFormatPr")) {
    sheetXml = sheetXml.replace(
      /(<\/sheetViews>)/,
      `$1<sheetFormatPr defaultRowHeight="20"/>`
    );
  }

  // Apply style s="1" to header row (r="1") and taller height, and s="2" to data rows
  sheetXml = sheetXml.replace(
    /<row r="(\d+)"([^>]*)>([\s\S]*?)<\/row>/g,
    (_full, rowNumStr, rowAttrs, rowInner) => {
      const isHeader = rowNumStr === "1";
      const styleIdx = isHeader ? "1" : "2";
      // Inject s="1" or s="2" into every <c ...> or <c .../> tag inside this row
      const styledInner = rowInner.replace(/<c\b([^>]*?)(\/?)>/g, (_cTag: string, cAttrs: string, selfClose: string) => {
        if (/\bs="/.test(cAttrs)) {
          return `<c${cAttrs.replace(/\bs="[^"]*"/, `s="${styleIdx}"`)}${selfClose}>`;
        }
        return `<c${cAttrs} s="${styleIdx}"${selfClose}>`;
      });
      if (isHeader) {
        const cleanedAttrs = rowAttrs
          .replace(/\s*ht="[^"]*"/g, "")
          .replace(/\s*customHeight="[^"]*"/g, "");
        return `<row r="1"${cleanedAttrs} ht="26" customHeight="1">${styledInner}</row>`;
      }
      return `<row r="${rowNumStr}"${rowAttrs}>${styledInner}</row>`;
    }
  );

  // Append <tableParts> as the final element before </worksheet> (ECMA-376 strict order)
  const tablePartsXml = `<tableParts count="1"><tablePart r:id="${tableRelId}"/></tableParts>`;
  if (/<tableParts[\s\S]*?<\/tableParts>/.test(sheetXml)) {
    sheetXml = sheetXml.replace(/<tableParts[\s\S]*?<\/tableParts>/, tablePartsXml);
  } else {
    sheetXml = sheetXml.replace("</worksheet>", `${tablePartsXml}</worksheet>`);
  }

  zip.file("xl/worksheets/sheet1.xml", sheetXml);

  return await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

/**
 * Converts a Uint8Array to base64 safely even for large 5,000+ row Excel files.
 */
export function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}
