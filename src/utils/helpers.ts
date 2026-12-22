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

export function formatCurrency(amount: string | number): string {
  const parsed = parseFloat(amount.toString());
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

