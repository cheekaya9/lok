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

