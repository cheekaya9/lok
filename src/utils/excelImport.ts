import * as XLSX from "xlsx";
import { InvoiceRow } from "../types";
import { buildSearchIndex, normalizePhone } from "./helpers";

export const EXCEL_ACCEPT_ATTRIBUTE = [
  ".xlsx",
  ".xls",
  ".xlsm",
  ".xlsb",
  ".xltx",
  ".xltm",
  ".xlt",
  ".xla",
  ".xlam",
  ".xlw",
  ".ods",
  ".fods",
  ".ots",
  ".csv",
  ".tsv",
  ".txt",
  ".xml",
  ".slk",
  ".dif",
  ".dbf",
  ".prn",
  ".html",
  ".htm",
  ".numbers",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/vnd.ms-excel.sheet.macroEnabled.12",
  "application/vnd.ms-excel.sheet.binary.macroEnabled.12",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
  "application/vnd.ms-excel.template.macroEnabled.12",
  "application/vnd.ms-excel.addin.macroEnabled.12",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.spreadsheet-template",
  "text/csv",
  "text/tab-separated-values",
  "application/xml",
  "text/xml",
  "text/plain",
].join(",");

export interface SheetMetadata {
  name: string;
  index: number;
  rowCount: number;
  columnCount: number;
  isEmpty: boolean;
}

const TEXT_SPREADSHEET_EXTENSIONS = new Set(["csv", "tsv", "txt", "prn"]);

export function readWorkbookFromBytes(bytes: Uint8Array, fileName: string): XLSX.WorkBook {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  let workbook: XLSX.WorkBook;

  if (TEXT_SPREADSHEET_EXTENSIONS.has(ext)) {
    try {
      const decodedText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      workbook = XLSX.read(decodedText, { type: "string" });
    } catch {
      workbook = XLSX.read(bytes, { type: "array" });
    }
  } else {
    workbook = XLSX.read(bytes, { type: "array" });
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error("الملف لا يحتوي على أوراق عمل صالحة");
  }

  return workbook;
}

export function extractSheetsMetadata(workbook: XLSX.WorkBook): SheetMetadata[] {
  return workbook.SheetNames.map((name, idx) => {
    const sheet = workbook.Sheets[name];
    const ref = sheet?.["!ref"];

    if (!sheet || !ref) {
      return {
        name,
        index: idx + 1,
        rowCount: 0,
        columnCount: 0,
        isEmpty: true,
      };
    }

    const range = XLSX.utils.decode_range(ref);
    const totalRows = Math.max(0, range.e.r - range.s.r + 1);
    const columnCount = Math.max(0, range.e.c - range.s.c + 1);

    // Attempt to count rows using the "الراسل" (sender) column if present in the first 20 rows
    let dataRows = totalRows > 0 ? Math.max(0, totalRows - 1) : 0;
    try {
      const { rows, recommendedRowIndex } = extractHeaderPreviewRows(workbook, name, 20);
      const headerRow = rows.find((r) => r.rowIndex === recommendedRowIndex);
      if (headerRow && !headerRow.beyondSheetEnd) {
        const headerMatrix = XLSX.utils.sheet_to_json(sheet, {
          header: 1,
          defval: "",
          range: {
            s: { r: recommendedRowIndex, c: range.s.c },
            e: { r: recommendedRowIndex, c: range.e.c },
          },
        }) as unknown[][];
        const headerCells = Array.isArray(headerMatrix[0])
          ? headerMatrix[0].map((v) => String(v ?? "").trim())
          : [];
        const senderColOffset = headerCells.findIndex((h) => COLUMN_NAME_MAP[h] === "sender");
        if (senderColOffset !== -1 && recommendedRowIndex < range.e.r) {
          const senderColAbs = range.s.c + senderColOffset;
          const senderColValues = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: "",
            range: {
              s: { r: recommendedRowIndex + 1, c: senderColAbs },
              e: { r: range.e.r, c: senderColAbs },
            },
          }) as unknown[][];
          dataRows = senderColValues.reduce((acc, r) => {
            const val = Array.isArray(r) ? String(r[0] ?? "").trim() : "";
            return val.length > 0 ? acc + 1 : acc;
          }, 0);
        }
      }
    } catch {
      // Fallback to basic totalRows - 1 count
    }

    return {
      name,
      index: idx + 1,
      rowCount: dataRows,
      columnCount,
      isEmpty: totalRows === 0,
    };
  });
}

export interface HeaderPreviewRow {
  rowIndex: number; // 0-based (0..19)
  rowNumber: number; // 1-based (1..20)
  cells: string[];
  matchedHeadersCount: number;
  isEmpty: boolean;
  beyondSheetEnd: boolean;
}

const COLUMN_NAME_MAP: Record<string, keyof InvoiceRow> = {
  "م": "m",
  "m": "m",
  "الكود": "code",
  "كود الشحنة": "code",
  "كود الشحنه": "code",
  "اسم العميل": "customerName",
  "الاسم": "customerName",
  "العنوان": "address",
  "العنوان التفصيلي": "address",
  "الزون": "zone",
  "المنطقة": "zone",
  "المنتج": "product",
  "الهاتف": "phone",
  "رقم الهاتف": "phone",
  "تليفون": "phone",
  "هاتف بديل": "altPhone",
  "المبلغ": "amount",
  "السعر": "amount",
  "الراسل": "sender",
  "المندوب": "rep",
  "الحالة": "status",
  "الحاله": "status",
  "سبب الحالة": "statusReason",
  "السعر بعد التعديل": "adjustedPrice",
  "المدفوع": "adjustedPrice",
  "التاريخ": "date",
  "الصافي": "net",
  "الشحن": "shipping",
  "عمولة المندوب": "repCommission",
  "ثمن التقفيل": "closing",
  "التقفيل": "closing",
  "تقفيل": "closing",
  "اليومية": "daily",
  "حدث": "event",
  "آخر حدث": "event",
  "اسم الموظف": "employeeName",
  "الموظف": "employeeName",
  "ملاحظات": "notes",
  "نوع المندوب": "repType",
  "ارشيف": "archive",
};

export function extractHeaderPreviewRows(
  workbook: XLSX.WorkBook,
  sheetName: string,
  maxRows = 20
): { rows: HeaderPreviewRow[]; recommendedRowIndex: number } {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet || !sheet["!ref"]) {
    const emptyRows: HeaderPreviewRow[] = Array.from({ length: maxRows }, (_, idx) => ({
      rowIndex: idx,
      rowNumber: idx + 1,
      cells: [],
      matchedHeadersCount: 0,
      isEmpty: true,
      beyondSheetEnd: true,
    }));
    return { rows: emptyRows, recommendedRowIndex: 0 };
  }

  const fullRange = XLSX.utils.decode_range(sheet["!ref"]);
  const previewEndRow = Math.min(fullRange.e.r, maxRows - 1);
  const previewRange: XLSX.Range = {
    s: { r: 0, c: fullRange.s.c },
    e: { r: previewEndRow, c: fullRange.e.c },
  };

  const matrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    range: previewRange,
  }) as unknown[][];

  const rows: HeaderPreviewRow[] = Array.from({ length: maxRows }, (_, idx) => {
    const beyondSheetEnd = idx > fullRange.e.r;
    const rawCells = !beyondSheetEnd && Array.isArray(matrix[idx]) ? matrix[idx] : [];
    const cleanedCells = rawCells
      .map((val) => String(val ?? "").trim())
      .filter((val) => val.length > 0);

    let matchedHeadersCount = 0;
    cleanedCells.forEach((cell) => {
      if (COLUMN_NAME_MAP[cell]) {
        matchedHeadersCount += 1;
      }
    });

    return {
      rowIndex: idx,
      rowNumber: idx + 1,
      cells: cleanedCells,
      matchedHeadersCount,
      isEmpty: cleanedCells.length === 0,
      beyondSheetEnd,
    };
  });

  let recommendedRowIndex = 0;
  let bestMatches = -1;
  rows.forEach((r) => {
    if (!r.beyondSheetEnd && !r.isEmpty && r.matchedHeadersCount > bestMatches) {
      bestMatches = r.matchedHeadersCount;
      recommendedRowIndex = r.rowIndex;
    }
  });

  if (bestMatches <= 0) {
    const firstNonEmpty = rows.find((r) => !r.beyondSheetEnd && !r.isEmpty);
    recommendedRowIndex = firstNonEmpty ? firstNonEmpty.rowIndex : 0;
  }

  return { rows, recommendedRowIndex };
}

export function parseWorksheetToInvoices(
  workbook: XLSX.WorkBook,
  sheetName: string,
  headerRowIndex = 0
): InvoiceRow[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`تعذر العثور على ورقة العمل "${sheetName}" في الملف.`);
  }

  const ref = sheet["!ref"];
  if (!ref) {
    return [];
  }

  const fullRange = XLSX.utils.decode_range(ref);
  const safeHeaderRow = Math.max(0, headerRowIndex);
  if (safeHeaderRow > fullRange.e.r) {
    return [];
  }

  const targetRange: XLSX.Range = {
    s: { r: safeHeaderRow, c: fullRange.s.c },
    e: { r: fullRange.e.r, c: fullRange.e.c },
  };

  const rawRows = XLSX.utils.sheet_to_json(sheet, {
    defval: "",
    range: targetRange,
  }) as Record<string, unknown>[];

  // Detect whether the chosen header row includes a "الراسل" (sender) column
  const headerMatrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    range: {
      s: { r: safeHeaderRow, c: fullRange.s.c },
      e: { r: safeHeaderRow, c: fullRange.e.c },
    },
  }) as unknown[][];
  const headerCells = Array.isArray(headerMatrix[0])
    ? headerMatrix[0].map((v) => String(v ?? "").trim())
    : [];
  const hasSenderColumn = headerCells.some((h) => COLUMN_NAME_MAP[h] === "sender");

  const mappedRows: InvoiceRow[] = [];

  rawRows.forEach((raw) => {
    const excelRowNum = (raw as { __rowNum__?: number }).__rowNum__;
    const row: InvoiceRow = {
      _id: 0,
      m: "",
      customerName: "",
      address: "",
      zone: "",
      product: "",
      phone: "",
      altPhone: "",
      amount: "",
      sender: "",
      code: "",
      rep: "",
      status: "",
      statusReason: "",
      adjustedPrice: "",
      date: "",
      net: "",
      shipping: "",
      closing: "",
      repCommission: "",
      daily: "",
      event: "",
      employeeName: "",
    };

    let hasAnyValue = false;
    Object.keys(raw).forEach((rawKey) => {
      const cleanedKey = rawKey.trim();
      const targetKey = COLUMN_NAME_MAP[cleanedKey];
      if (targetKey) {
        const strVal = String(raw[rawKey] ?? "").trim();
        (row as unknown as Record<string, string>)[targetKey] = strVal;
        if (strVal.length > 0) hasAnyValue = true;
      }
    });

    // When the "الراسل" column exists, read rows strictly according to non-empty sender rows
    if (hasSenderColumn) {
      if (!row.sender || row.sender.trim().length === 0) return;
    } else if (!hasAnyValue) {
      return;
    }

    row._id = mappedRows.length + 1;
    if (typeof excelRowNum === "number" && excelRowNum >= 0) {
      row._excelRowIndex = excelRowNum;
    }
    row.phone = normalizePhone(row.phone);
    row.altPhone = normalizePhone(row.altPhone);
    row._search = buildSearchIndex(row);
    mappedRows.push(row);
  });

  return mappedRows;
}

/**
 * Builds a map from 0-based absolute Excel column index to InvoiceRow field key
 * using the chosen header row. Used to align extracted OOXML cell styles with fields.
 */
export function buildColumnIndexFieldMap(
  workbook: XLSX.WorkBook,
  sheetName: string,
  headerRowIndex = 0
): Map<number, keyof InvoiceRow> {
  const map = new Map<number, keyof InvoiceRow>();
  const sheet = workbook.Sheets[sheetName];
  if (!sheet || !sheet["!ref"]) return map;

  const fullRange = XLSX.utils.decode_range(sheet["!ref"]);
  const safeHeaderRow = Math.max(0, headerRowIndex);
  if (safeHeaderRow > fullRange.e.r) return map;

  const headerMatrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    range: {
      s: { r: safeHeaderRow, c: fullRange.s.c },
      e: { r: safeHeaderRow, c: fullRange.e.c },
    },
  }) as unknown[][];

  const headerCells = Array.isArray(headerMatrix[0])
    ? headerMatrix[0].map((v) => String(v ?? "").trim())
    : [];

  headerCells.forEach((headerText, offset) => {
    const fieldKey = COLUMN_NAME_MAP[headerText];
    if (fieldKey) {
      map.set(fullRange.s.c + offset, fieldKey);
    }
  });

  return map;
}

export interface PastedFieldOption {
  key: keyof InvoiceRow | "";
  label: string;
}

export const PASTED_FIELD_OPTIONS: PastedFieldOption[] = [
  { key: "", label: "تجاهل العمود" },
  { key: "customerName", label: "اسم العميل" },
  { key: "phone", label: "الهاتف" },
  { key: "altPhone", label: "هاتف بديل" },
  { key: "address", label: "العنوان" },
  { key: "zone", label: "الزون / المنطقة" },
  { key: "amount", label: "المبلغ" },
  { key: "sender", label: "الراسل" },
  { key: "code", label: "الكود" },
  { key: "rep", label: "المندوب" },
  { key: "status", label: "الحالة" },
  { key: "statusReason", label: "سبب الحالة" },
  { key: "adjustedPrice", label: "السعر بعد التعديل" },
  { key: "product", label: "المنتج" },
  { key: "date", label: "التاريخ" },
  { key: "net", label: "الصافي" },
  { key: "shipping", label: "الشحن" },
  { key: "repCommission", label: "عمولة المندوب" },
  { key: "closing", label: "ثمن التقفيل" },
  { key: "daily", label: "اليومية" },
  { key: "notes", label: "ملاحظات" },
  { key: "employeeName", label: "اسم الموظف" },
  { key: "repType", label: "نوع المندوب" },
  { key: "m", label: "م" },
  { key: "archive", label: "ارشيف" },
];

export interface PastedMatrixResult {
  hasDetectedHeaders: boolean;
  sourceHeaders: string[];
  detectedHeaderCount: number;
  unmatchedHeaderCount: number;
  initialMapping: (keyof InvoiceRow | "")[];
  allRows: string[][];
  dataRows: string[][];
  columnCount: number;
  delimiter: "\t" | ";" | ",";
}

export interface PastedParseResult {
  rows: InvoiceRow[];
  hasDetectedHeaders: boolean;
  detectedHeaders: string[];
  unmatchedHeaders: string[];
  missingCodeCount: number;
  delimiter: "\t" | ";" | ",";
}

const DEFAULT_HEADERLESS_ORDER: (keyof InvoiceRow)[] = [
  "customerName",
  "phone",
  "address",
  "amount",
  "sender",
  "code",
  "rep",
  "status",
  "notes",
];

function createEmptyInvoiceRow(id: number): InvoiceRow {
  return {
    _id: id,
    m: "",
    customerName: "",
    address: "",
    zone: "",
    product: "",
    phone: "",
    altPhone: "",
    amount: "",
    sender: "",
    code: "",
    rep: "",
    status: "",
    statusReason: "",
    adjustedPrice: "",
    date: "",
    net: "",
    shipping: "",
    closing: "",
    repCommission: "",
    daily: "",
    event: "",
    employeeName: "",
  };
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function resolveHeaderColumn(rawHeader: string): keyof InvoiceRow | undefined {
  const cleaned = rawHeader.trim();
  if (!cleaned) return undefined;
  if (COLUMN_NAME_MAP[cleaned]) return COLUMN_NAME_MAP[cleaned];
  const lower = cleaned.toLowerCase();
  if (COLUMN_NAME_MAP[lower]) return COLUMN_NAME_MAP[lower];

  // Soft Arabic normalization match
  const norm = cleaned
    .replace(/[أإآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ًٌٍَُِّ]/g, "")
    .trim()
    .toLowerCase();

  for (const [k, v] of Object.entries(COLUMN_NAME_MAP)) {
    const normK = k
      .replace(/[أإآا]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[ًٌٍَُِّ]/g, "")
      .trim()
      .toLowerCase();
    if (normK === norm) return v;
  }
  return undefined;
}

export function parsePastedRawMatrix(rawText: string): PastedMatrixResult {
  const emptyResult: PastedMatrixResult = {
    hasDetectedHeaders: false,
    sourceHeaders: [],
    detectedHeaderCount: 0,
    unmatchedHeaderCount: 0,
    initialMapping: [],
    allRows: [],
    dataRows: [],
    columnCount: 0,
    delimiter: "\t",
  };

  if (!rawText || !rawText.trim()) return emptyResult;

  const lines = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) return emptyResult;

  // Detect delimiter from the first few lines (Excel/Sheets always uses tab)
  const sample = lines.slice(0, 5).join("\n");
  const tabCount = (sample.match(/\t/g) || []).length;
  const semiCount = (sample.match(/;/g) || []).length;
  const commaCount = (sample.match(/,/g) || []).length;

  const delimiter: "\t" | ";" | "," =
    tabCount > 0 ? "\t" : semiCount > commaCount ? ";" : ",";

  const rawMatrix = lines.map((line) => splitDelimitedLine(line, delimiter));
  const columnCount = rawMatrix.reduce((max, r) => Math.max(max, r.length), 0);

  const normalizedMatrix = rawMatrix.map((row) =>
    row.length >= columnCount
      ? row
      : [...row, ...Array.from({ length: columnCount - row.length }, () => "")]
  );

  const firstRow = normalizedMatrix[0] || [];
  const headerMapping = firstRow.map((cell) => resolveHeaderColumn(cell));

  let detectedHeaderCount = 0;
  let unmatchedHeaderCount = 0;
  firstRow.forEach((cell, idx) => {
    if (!cell) return;
    if (headerMapping[idx]) detectedHeaderCount++;
    else unmatchedHeaderCount++;
  });

  const hasDetectedHeaders = detectedHeaderCount >= 2;
  const sourceHeaders = Array.from({ length: columnCount }, (_, idx) => {
    if (hasDetectedHeaders && firstRow[idx]) return firstRow[idx];
    return `عمود ${idx + 1}`;
  });

  const initialMapping: (keyof InvoiceRow | "")[] = Array.from(
    { length: columnCount },
    (_, idx) => {
      if (hasDetectedHeaders) return headerMapping[idx] || "";
      return DEFAULT_HEADERLESS_ORDER[idx] || "";
    }
  );

  const dataRows = hasDetectedHeaders ? normalizedMatrix.slice(1) : normalizedMatrix;

  return {
    hasDetectedHeaders,
    sourceHeaders,
    detectedHeaderCount,
    unmatchedHeaderCount,
    initialMapping,
    allRows: normalizedMatrix,
    dataRows,
    columnCount,
    delimiter,
  };
}

export function buildInvoiceFromCells(
  id: number,
  cells: string[],
  mapping: (keyof InvoiceRow | "")[]
): InvoiceRow {
  const row = createEmptyInvoiceRow(id);
  mapping.forEach((targetKey, colIdx) => {
    const val = (cells[colIdx] ?? "").trim();
    if (targetKey && val) {
      (row as unknown as Record<string, string>)[targetKey] = val;
    }
  });
  row.phone = normalizePhone(row.phone);
  row.altPhone = normalizePhone(row.altPhone);
  row._search = buildSearchIndex(row);
  return row;
}

export function parsePastedTextToInvoices(
  rawText: string,
  startingId = 1
): PastedParseResult {
  const matrix = parsePastedRawMatrix(rawText);
  if (matrix.columnCount === 0) {
    return {
      rows: [],
      hasDetectedHeaders: false,
      detectedHeaders: [],
      unmatchedHeaders: [],
      missingCodeCount: 0,
      delimiter: matrix.delimiter,
    };
  }

  const detectedHeaders: string[] = [];
  const unmatchedHeaders: string[] = [];
  if (matrix.hasDetectedHeaders) {
    matrix.sourceHeaders.forEach((h, idx) => {
      if (matrix.initialMapping[idx]) detectedHeaders.push(h);
      else if (h && !h.startsWith("عمود ")) unmatchedHeaders.push(h);
    });
  }

  const hasSenderColumn =
    matrix.hasDetectedHeaders && matrix.initialMapping.includes("sender");

  const rows: InvoiceRow[] = [];
  let missingCodeCount = 0;

  matrix.dataRows.forEach((cells) => {
    const row = buildInvoiceFromCells(startingId + rows.length, cells, matrix.initialMapping);
    const hasAnyValue = cells.some((c) => c.trim().length > 0);

    if (hasSenderColumn) {
      if (!row.sender || row.sender.trim().length === 0) return;
    } else if (!hasAnyValue) {
      return;
    }

    if (!row.code || !row.code.trim()) {
      missingCodeCount++;
    }
    rows.push(row);
  });

  return {
    rows,
    hasDetectedHeaders: matrix.hasDetectedHeaders,
    detectedHeaders,
    unmatchedHeaders,
    missingCodeCount,
    delimiter: matrix.delimiter,
  };
}

