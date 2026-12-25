import { InvoiceRow } from "../types";

export function normalizeArabic(text: string): string {
  if (!text) return "";
  return text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[أإآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ًٌٍَُِّ]/g, ""); // Remove Arabic diacritics
}

export function normalizePhone(phone: string): string {
  if (!phone) return "";
  let p = phone.toString().trim().replace(/[\s\-\(\)]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("2") && p.length > 10) p = p.slice(1); // Standard Egypt prefix
  if (!p.startsWith("0") && p.length > 0) p = "0" + p;
  return p;
}

export function buildSearchIndex(row: Partial<InvoiceRow>): string {
  const parts = [
    row.customerName || "",
    row.address || "",
    row.phone || "",
    row.altPhone || "",
    row.code || "",
    row.sender || "",
    row.rep || "",
    row.zone || "",
    row.product || "",
    row.status || "",
    row.m || "",
  ];
  return parts.map(normalizeArabic).join(" ");
}

export function toEnglishDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value)
    // Eastern Arabic digits ٠-٩ -> 0-9
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    // Extended Arabic-Indic / Persian digits ۰-۹ -> 0-9
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    // Arabic decimal/thousands separators -> Western equivalents
    .replace(/\u066B/g, ".")
    .replace(/\u066C/g, ",")
    // Arabic AM/PM markers -> English AM/PM (only when following a time or standalone)
    .replace(/(?<=\d)\s*ص\b/g, " AM")
    .replace(/(?<=\d)\s*م\b/g, " PM");
}

export function formatEnglishNumber(
  value: number | string,
  options?: Intl.NumberFormatOptions
): string {
  const num =
    typeof value === "number" ? value : Number(toEnglishDigits(value).replace(/,/g, ""));
  if (!Number.isFinite(num)) return "0";
  return new Intl.NumberFormat("en-US", options).format(num);
}

export function formatEnglishDate(input: Date | number | string = new Date()): string {
  const dateObj = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(dateObj.getTime())) {
    return typeof input === "string" ? toEnglishDigits(input) : "";
  }
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatEnglishTime(input: Date | number | string = new Date()): string {
  const dateObj = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(dateObj.getTime())) {
    return typeof input === "string" ? toEnglishDigits(input) : "";
  }
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(dateObj);
}

export function formatHistoryEntryDate(entry: { date?: string; timestamp?: number }): string {
  if (entry.timestamp && entry.timestamp > 100000000000) {
    return formatEnglishDate(entry.timestamp);
  }
  return toEnglishDigits(entry.date || "");
}

export function formatHistoryEntryTime(entry: { time?: string; timestamp?: number }): string {
  if (entry.timestamp && entry.timestamp > 100000000000) {
    return formatEnglishTime(entry.timestamp);
  }
  return toEnglishDigits(entry.time || "");
}

export function formatCurrency(amount: string | number): string {
  const parsed = parseFloat(toEnglishDigits(amount).replace(/,/g, ""));
  if (isNaN(parsed)) return "0";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(parsed);
}

const ARABIC_WEEKDAYS = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

export function formatDefaultDailyName(date: Date = new Date()): string {
  const weekday = ARABIC_WEEKDAYS[date.getDay()];
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${weekday} ${day}-${month}-${year}`;
}

export const UNIFIED_STATUSES = [
  "تم",
  "تعديل سعر",
  "شحن",
  "الغاء",
  "مؤجل",
  "قيد التوصيل",
  "مجاش",
  "معلق",
] as const;

export type UnifiedStatus = (typeof UNIFIED_STATUSES)[number];

export function getUnifiedStatus(raw: string | undefined | null): UnifiedStatus | "" {
  const s = (raw || "").trim();
  if (!s) return "";
  const norm = normalizeArabic(s);
  if (norm === "تم" || norm === "تم التوصيل" || norm === "تم الاستلام") return "تم";
  if (norm === "تعديل سعر" || norm === "تعديل السعر") return "تعديل سعر";
  if (norm === "شحن" || norm === "شحن فقط") return "شحن";
  if (norm.includes("الغاء") || norm === "ملغي" || norm === "الغي") return "الغاء";
  if (norm === "مؤجل" || norm.includes("مؤجل") || norm.includes("موجل")) return "مؤجل";
  if (norm === "قيد التوصيل" || norm.includes("قيد")) return "قيد التوصيل";
  if (norm === "مجاش" || norm === "ماجاش" || norm === "ما جاش" || norm.includes("مجاش")) return "مجاش";
  if (norm === "معلق" || norm.includes("معلق")) return "معلق";
  return "";
}

export interface AdjustedPriceResolution {
  adjustedPrice: string;
  statusReason: string;
  needsPricePrompt: boolean;
}

export function isPricePromptStatus(status: string | undefined | null): boolean {
  const u = getUnifiedStatus(status);
  return u === "تعديل سعر" || u === "شحن";
}

export function getInitialSuggestedPrice(
  oldStatus: string | undefined | null,
  newStatus: string | undefined | null,
  amount: string | undefined | null,
  currentAdjusted: string | undefined | null
): string {
  const uOld = getUnifiedStatus(oldStatus);
  const uNew = getUnifiedStatus(newStatus);
  const cleanAmount = toEnglishDigits(String(amount ?? "")).trim();
  const cleanAdjusted = toEnglishDigits(String(currentAdjusted ?? "")).trim();

  // Rule 4c: switching between "تعديل سعر" and "شحن" pre-fills with current adjustedPrice
  if (
    (uOld === "تعديل سعر" || uOld === "شحن") &&
    (uNew === "تعديل سعر" || uNew === "شحن") &&
    cleanAdjusted !== ""
  ) {
    return cleanAdjusted;
  }

  return cleanAmount;
}

/**
 * Single source of truth for reading a row's effective paid amount:
 * uses adjustedPrice when non-empty (including "0"), otherwise falls back to amount.
 * Handles Arabic digits, Arabic decimal separator (٫), and thousands commas.
 */
export function getEffectivePaidAmount(
  row: Pick<InvoiceRow, "adjustedPrice" | "amount">
): number {
  const rawAdj = toEnglishDigits(row.adjustedPrice ?? "").trim();
  const rawAmt = toEnglishDigits(row.amount ?? "").trim();
  const chosen = rawAdj !== "" ? rawAdj : rawAmt;
  if (!chosen) return NaN;
  const cleaned = chosen.replace(/,/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

/**
 * Validates a paid price input for "تعديل سعر" and "شحن".
 * - Accepts Western and Arabic digits (٠-٩, ۰-۹) and Arabic decimal separator (٫ -> .).
 * - Explicitly allows 0 (for complimentary/free shipping or zero-collection exchanges).
 * - Rejects empty, negative, non-numeric, and ambiguous comma inputs (e.g. 350,5 or 1,500).
 */
export function parseStrictNonNegativePrice(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = toEnglishDigits(String(raw ?? ""))
    .replace(/^[\u2212\u2013\u2014]/, "-")
    .trim();
  if (!cleaned) {
    return { valid: false, normalized: "", error: "يرجى إدخال المبلغ المدفوع." };
  }
  if (cleaned.startsWith("-")) {
    return { valid: false, normalized: "", error: "يجب ألا يكون المبلغ سالباً." };
  }
  if (/[,،]/.test(cleaned)) {
    return {
      valid: false,
      normalized: "",
      error: "استخدم النقطة العشرية (.) أو الفاصلة العشرية العربية (٫) بدون فواصل.",
    };
  }
  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) {
    return { valid: false, normalized: "", error: "يجب إدخال رقم صحيح غير سالب فقط." };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return { valid: false, normalized: "", error: "يجب ألا يكون المبلغ سالباً." };
  }
  return { valid: true, normalized: String(num) };
}

// السبب الاختياري الذي يكتبه المستخدم في نافذة السعر (مثل: العميل دفع مسبقاً).
// تضبطه نافذة السعر عند التأكيد، وتقرؤه resolveAdjustedPrice عند حفظ سعر مُدخل فقط.
let priceReasonOverride = "";
export function setPriceReasonOverride(reason: string): void {
  priceReasonOverride = String(reason ?? "").trim();
}

/**
 * Single source of truth for calculating adjustedPrice ("المدفوع") and statusReason
 * whenever a shipment's status changes.
 */
export function resolveAdjustedPrice(
  oldStatus: string,
  newStatus: string,
  amount: string,
  currentAdjusted: string,
  userEnteredPrice?: string,
  currentReason: string = ""
): AdjustedPriceResolution {
  const uOld = getUnifiedStatus(oldStatus);
  const uNew = getUnifiedStatus(newStatus);
  const cleanAmount = String(amount ?? "").trim();
  const cleanCurrentAdj = String(currentAdjusted ?? "").trim();
  const cleanCurrentReason = String(currentReason ?? "").trim();
  const hasUserPrice = userEnteredPrice !== undefined;
  const cleanUserPrice = hasUserPrice ? toEnglishDigits(String(userEnteredPrice)).trim() : "";

  // Rule 1 & Rule 4a: Moving to "تم" from ANY status copies original amount automatically (no prompt).
  if (uNew === "تم") {
    return {
      adjustedPrice: cleanAmount,
      statusReason: cleanCurrentReason,
      needsPricePrompt: false,
    };
  }

  // Rule 2 & Rule 4b & Rule 4c: Moving to "تعديل سعر" or "شحن" requires explicit price entry.
  if (uNew === "تعديل سعر" || uNew === "شحن") {
    if (hasUserPrice && cleanUserPrice !== "") {
      return {
        adjustedPrice: cleanUserPrice,
        statusReason: priceReasonOverride || cleanCurrentReason,
        needsPricePrompt: false,
      };
    }
    return {
      adjustedPrice: cleanCurrentAdj,
      statusReason: cleanCurrentReason,
      needsPricePrompt: true,
    };
  }

  // Rule 3: Moving FROM ("تم" | "تعديل سعر" | "شحن") to any other status clears adjustedPrice & statusReason.
  const wasPaidStatus = uOld === "تم" || uOld === "تعديل سعر" || uOld === "شحن";
  if (wasPaidStatus) {
    return {
      adjustedPrice: "",
      statusReason: "",
      needsPricePrompt: false,
    };
  }

  return {
    adjustedPrice: cleanCurrentAdj,
    statusReason: cleanCurrentReason,
    needsPricePrompt: false,
  };
}
