import { InvoiceRow } from "../types";
import { buildSearchIndex } from "./helpers";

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

function toNumericDbValue(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/,/g, "").trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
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
    m: toStringValue(dbRow["m"]),
    customerName: toStringValue(dbRow["اسم العميل"]),
    address: toStringValue(dbRow["العنوان"]),
    zone: toStringValue(dbRow["الزون"]),
    product: toStringValue(dbRow["المنتج"]),
    phone: primaryPhone || fallbackPhone,
    altPhone: toStringValue(dbRow["هاتف بديل"]),
    amount: toStringValue(dbRow["المبلغ"]),
    sender: toStringValue(dbRow["الراسل"]),
    code: toStringValue(dbRow["كود الشحنة"]),
    rep: toStringValue(dbRow["المندوب"]),
    status: toStringValue(dbRow["الحالة"]),
    statusReason: toStringValue(dbRow["سبب الحالة"]),
    adjustedPrice: toStringValue(dbRow["المدفوع"]),
    date: toStringValue(dbRow["التاريخ"]),
    net: toStringValue(dbRow["الصافي"]),
    shipping: toStringValue(dbRow["الشحن"]),
    closing: toStringValue(dbRow["تقفيل"]),
    repCommission: toStringValue(dbRow["عمولة المندوب"]),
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
 * Converts an app InvoiceRow (or partial patch) into a Supabase public.invoices payload.
 * Numeric columns: empty string or non-numeric => null.
 * Boolean column: ارشيف => boolean.
 */
export function rowToDb(
  row: Partial<InvoiceRow>,
  options?: { includeId?: boolean }
): Record<string, any> {
  const payload: Record<string, any> = {};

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
      payload[dbCol] = toNumericDbValue(rawVal);
    } else {
      const strVal = toStringValue(rawVal);
      payload[dbCol] = strVal === "" ? "" : strVal;
    }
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
