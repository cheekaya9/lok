import { InvoiceRow } from "../types";
import { buildSearchIndex, toEnglishDigits } from "./helpers";

/**
 * Exact mapping between InvoiceRow keys (app) and public.invoices Arabic column names (DB).
 */
export const ROW_TO_DB_COLUMNS: Record<string, string> = {
  _id: "id",
  m: "m",
  customerName: "اسم العميل",
  address: "العنوان",
  zone: "الزون",
  product: "المنتج",
  phone: "الهاتف",
  altPhone: "هاتف بديل",
  amount: "المبلغ",
  sender: "الراسل",
  code: "كود الشحنة",
  rep: "المندوب",
  status: "الحالة",
  statusReason: "سبب الحالة",
  adjustedPrice: "المدفوع",
  date: "التاريخ",
  net: "الصافي",
  shipping: "الشحن",
  closing: "تقفيل",
  repCommission: "عمولة المندوب",
  daily: "اليومية",
  event: "حدث",
  employeeName: "الموظف",
  notes: "ملاحظات",
  repType: "نوع المندوب",
  archive: "ارشيف",
};

export const NUMERIC_DB_COLUMNS = new Set([
  "المبلغ",
  "المدفوع",
  "الصافي",
  "الشحن",
  "عدد",
  "عمولة المندوب",
]);

function toStringValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

export interface NumericParseResult {
  value: number | null;
  error: string | null;
}

export interface NumericValidationIssue {
  rowNumber: number;
  columnLabel: string;
  rawValue: string;
  reason: string;
}

/**
 * Normalizes Eastern Arabic (٠-٩) and Persian (۰-۹) digits, Arabic decimal/thousands
 * separators, and strips currency symbols/labels such as "ج", "ج.م", "جنيه", "EGP".
 * Never silently converts a non-empty unparseable string into null.
 */
export function parseNumericValue(val: unknown): NumericParseResult {
  if (val === null || val === undefined) {
    return { value: null, error: null };
  }
  if (typeof val === "number") {
    return Number.isFinite(val)
      ? { value: val, error: null }
      : { value: null, error: "قيمة رقمية غير صالحة" };
  }

  const original = String(val).trim();
  if (original === "") {
    return { value: null, error: null };
  }

  let cleaned = original
    // Eastern Arabic digits ٠-٩ -> 0-9
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    // Extended Arabic-Indic / Persian digits ۰-۹ -> 0-9
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    // Arabic decimal separator ٫ -> .
    .replace(/\u066B/g, ".")
    // Normalize Arabic thousands separator ٬ -> , so it undergoes the same strict validation
    .replace(/\u066C/g, ",")
    // Remove invisible directional marks & NBSP
    .replace(/[\u200E\u200F\u061C\u00A0]/g, " ")
    // Remove common currency text/symbols (Arabic & English)
    .replace(/(?:ج\.?\s*م\.?|جنية|جنيه|قرش|ريال|ر\.?\s*س\.?|درهم|د\.?\s*إ\.?|egp|l\.?\s*e\.?|sar|aed|usd|\$|€|£)/gi, " ")
    // Remove standalone Arabic currency abbreviation "ج" or "جم" (not attached to digits or surrounded by words)
    .replace(/(?:^|\s)ج\.?م?(?=\s|$|\d)/g, " ")
    .replace(/(?<=\d)\s*ج\.?م?(?=\s|$)/g, " ")
    // Remove spaces inside formatted numbers
    .replace(/\s+/g, "")
    .trim();

  // Normalize leading Unicode minus sign
  cleaned = cleaned.replace(/^[\u2212\u2013\u2014]/, "-");

  // If stripping currency left nothing (e.g. raw value was just "ج"), treat as invalid non-empty value
  if (!cleaned) {
    return {
      value: null,
      error: `لا يمكن تحويل القيمة "${original}" إلى رقم`,
    };
  }

  // Only accept commas when used as valid thousands separators (e.g., 1,250 or 12,500.75).
  // Reject ambiguous or malformed uses such as 12,5, 1,23, ,250, 1234,567, or 1,,250.
  const hasComma = cleaned.includes(",");
  const isValidFormat = hasComma
    ? /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(cleaned)
    : /^[+-]?\d+(?:\.\d+)?$/.test(cleaned);

  if (!isValidFormat) {
    return {
      value: null,
      error: `لا يمكن تحويل القيمة "${original}" إلى رقم`,
    };
  }

  const normalizedNumber = hasComma ? cleaned.replace(/,/g, "") : cleaned;
  const parsed = Number(normalizedNumber);
  if (!Number.isFinite(parsed)) {
    return {
      value: null,
      error: `لا يمكن تحويل القيمة "${original}" إلى رقم`,
    };
  }

  return { value: parsed, error: null };
}

function toBooleanDbValue(val: unknown): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val !== 0;
  const s = String(val ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes" || s === "نعم" || s === "ارشيف" || s === "أرشيف";
}

/**
 * Converts a Supabase public.invoices record (Arabic column names) into an app InvoiceRow.
 */
export function dbToRow(dbRow: Record<string, any>): InvoiceRow {
  const primaryPhone = toStringValue(dbRow["الهاتف"]);
  const fallbackPhone = toStringValue(dbRow["تليفون"]);

  const row: InvoiceRow = {
    _id: Number(dbRow["id"]),
    m: toEnglishDigits(toStringValue(dbRow["m"])),
    customerName: toStringValue(dbRow["اسم العميل"]),
    address: toStringValue(dbRow["العنوان"]),
    zone: toStringValue(dbRow["الزون"]),
    product: toStringValue(dbRow["المنتج"]),
    phone: toEnglishDigits(primaryPhone || fallbackPhone),
    altPhone: toEnglishDigits(toStringValue(dbRow["هاتف بديل"])),
    amount: toEnglishDigits(toStringValue(dbRow["المبلغ"])),
    sender: toStringValue(dbRow["الراسل"]),
    code: toStringValue(dbRow["كود الشحنة"]),
    rep: toStringValue(dbRow["المندوب"]),
    status: toStringValue(dbRow["الحالة"]),
    statusReason: toStringValue(dbRow["سبب الحالة"]),
    adjustedPrice: toEnglishDigits(toStringValue(dbRow["المدفوع"])),
    date: toEnglishDigits(toStringValue(dbRow["التاريخ"])),
    net: toEnglishDigits(toStringValue(dbRow["الصافي"])),
    shipping: toEnglishDigits(toStringValue(dbRow["الشحن"])),
    closing: toEnglishDigits(toStringValue(dbRow["تقفيل"])),
    repCommission: toEnglishDigits(toStringValue(dbRow["عمولة المندوب"])),
    daily: toStringValue(dbRow["اليومية"]),
    event: toStringValue(dbRow["حدث"]),
    employeeName: toStringValue(dbRow["الموظف"]),
    notes: toStringValue(dbRow["ملاحظات"]),
    repType: toStringValue(dbRow["نوع المندوب"]),
    archive: dbRow["ارشيف"] === true ? "true" : "",
  };

  row._search = buildSearchIndex(row);
  return row;
}

/**
 * Converts an app InvoiceRow (or partial patch) into a Supabase public.invoices payload
 * and returns any numeric conversion errors without silently turning invalid values into null.
 */
export function rowToDbWithValidation(
  row: Partial<InvoiceRow>,
  options?: { includeId?: boolean; rowNumber?: number }
): { payload: Record<string, any>; issues: NumericValidationIssue[] } {
  const payload: Record<string, any> = {};
  const issues: NumericValidationIssue[] = [];
  const rowNumber = options?.rowNumber ?? 0;

  if (options?.includeId && row._id !== undefined && row._id !== null) {
    payload["id"] = row._id;
  }

  for (const [appKey, dbCol] of Object.entries(ROW_TO_DB_COLUMNS)) {
    if (appKey === "_id") continue;
    if (!(appKey in row)) continue;

    const rawVal = (row as Record<string, unknown>)[appKey];

    if (dbCol === "ارشيف") {
      payload[dbCol] = toBooleanDbValue(rawVal);
    } else if (NUMERIC_DB_COLUMNS.has(dbCol)) {
      const parsed = parseNumericValue(rawVal);
      if (parsed.error) {
        issues.push({
          rowNumber,
          columnLabel: dbCol,
          rawValue: String(rawVal ?? "").trim(),
          reason: parsed.error,
        });
      } else {
        payload[dbCol] = parsed.value;
      }
    } else {
      const strVal = toStringValue(rawVal);
      payload[dbCol] = strVal === "" ? "" : strVal;
    }
  }

  return { payload, issues };
}

/**
 * Converts an app InvoiceRow (or partial patch) into a Supabase public.invoices payload.
 * Throws a descriptive Arabic error if any non-empty numeric column cannot be parsed.
 */
export function rowToDb(
  row: Partial<InvoiceRow>,
  options?: { includeId?: boolean }
): Record<string, any> {
  const { payload, issues } = rowToDbWithValidation(row, options);
  if (issues.length > 0) {
    const first = issues[0];
    throw new Error(
      `قيمة رقمية غير صالحة في عمود «${first.columnLabel}»: "${first.rawValue}"`
    );
  }
  return payload;
}

/**
 * Generates a unique shipment code in format YYMMDD-XXXXXX (6 uppercase alphanumeric chars).
 */
export function generateShipmentCode(existingCodes?: Set<string>): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const prefix = `${yy}${mm}${dd}`;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  for (let attempt = 0; attempt < 50; attempt++) {
    let suffix = "";
    const bytes = new Uint8Array(6);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
      for (let i = 0; i < 6; i++) {
        suffix += alphabet[bytes[i] % alphabet.length];
      }
    } else {
      for (let i = 0; i < 6; i++) {
        suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    const candidate = `${prefix}-${suffix}`;
    if (!existingCodes || !existingCodes.has(candidate)) {
      existingCodes?.add(candidate);
      return candidate;
    }
  }

  const fallback = `${prefix}-${Date.now().toString(36).slice(-6).toUpperCase()}`;
  existingCodes?.add(fallback);
  return fallback;
}
