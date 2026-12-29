import type { ColumnConfig, StatCardConfig } from "../types";

export const MIN_BULK_PHONE_DIGITS = 4;
export const BULK_MODAL_INITIAL_VISIBLE_ROWS = 200;

// Default columns definitions
export const INITIAL_COLUMNS: ColumnConfig[] = [
  { key: "quickRep", label: "تعيين سريع", visible: true, width: 130 },
  { key: "m", label: "m", visible: true, width: 60 },
  { key: "customerName", label: "اسم العميل", visible: true, width: 180 },
  { key: "address", label: "العنوان", visible: false, width: 220 },
  { key: "zone", label: "الزون", visible: true, width: 130 },
  { key: "product", label: "المنتج", visible: true, width: 140 },
  { key: "phone", label: "الهاتف", visible: true, width: 120 },
  { key: "altPhone", label: "هاتف بديل", visible: true, width: 120 },
  { key: "amount", label: "المبلغ", visible: true, width: 90 },
  { key: "sender", label: "الراسل", visible: true, width: 140 },
  { key: "code", label: "كود الشحنة", visible: true, width: 155 },
  { key: "rep", label: "المندوب", visible: true, width: 140 },
  { key: "status", label: "الحالة", visible: true, width: 130 },
  { key: "statusReason", label: "سبب الحالة", visible: false, width: 140 },
  { key: "adjustedPrice", label: "المدفوع", visible: false, width: 130 },
  { key: "date", label: "التاريخ", visible: false, width: 120 },
  { key: "repCommission", label: "عمولة المندوب", visible: false, width: 110 },
  { key: "net", label: "الصافي", visible: false, width: 90 },
  { key: "shipping", label: "الشحن", visible: false, width: 90 },
  { key: "closing", label: "التقفيل", visible: false, width: 100 },
  { key: "daily", label: "اليومية", visible: false, width: 90 },
  { key: "employeeName", label: "الموظف", visible: false, width: 120 },
  { key: "event", label: "حدث", visible: false, width: 120 }
];

export const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#6366f1"];

export const DELIVERY_STATUS_KEYS = [
  "pendingDelivery",
  "done",
  "adjusted",
  "shipping",
  "cancel",
  "deferred",
  "majash",
  "pendingHold",
];

export const FINANCIAL_CARD_KEYS = [
  "paid",
  "repCommission",
  "afterCommission",
  "tawreed",
  "amountCol",
  "shippingTotal",
  "net",
];

export const FRAME_STAT_KEYS = [...DELIVERY_STATUS_KEYS, ...FINANCIAL_CARD_KEYS];

export const INITIAL_STAT_CARDS: StatCardConfig[] = [
  { key: "total", label: "إجمالي الشحنات", visible: true },
  { key: "filtered", label: "المطابق للبحث", visible: true },
  { key: "withRep", label: "بمندوب", visible: true },
  { key: "withoutRep", label: "بدون مندوب", visible: true },
  { key: "duplicate", label: "مكرر هاتف/هاتف بديل", visible: true },
  { key: "withoutPhone", label: "بدون هاتف", visible: true },
  { key: "withoutAmount", label: "بدون مبلغ", visible: true },
  { key: "duplicateCode", label: "كود مكرر", visible: true },
  { key: "pendingDelivery", label: "قيد التوصيل", visible: true },
  { key: "done", label: "تم", visible: true },
  { key: "adjusted", label: "تعديل سعر", visible: true },
  { key: "shipping", label: "شحن", visible: true },
  { key: "cancel", label: "الغاء", visible: true },
  { key: "deferred", label: "مؤجل", visible: true },
  { key: "majash", label: "مجاش", visible: true },
  { key: "pendingHold", label: "معلق", visible: true },
  { key: "paid", label: "المدفوع", visible: true },
  { key: "repCommission", label: "عمولة المندوب", visible: true },
  { key: "afterCommission", label: "بعد خصم العمولة", visible: true },
  { key: "tawreed", label: "التوريد", visible: true },
  { key: "amountCol", label: "المبلغ", visible: true },
  { key: "shippingTotal", label: "الشحن", visible: true },
  { key: "net", label: "الصافي", visible: true },
];
