import { ActionHistoryEntry, InvoiceRow } from "../types";
import type { UserAccountRow } from "./accountsApi";
import {
  DailyArchiveMode,
  DailySummaries,
  fetchInvoicesByDailies,
} from "./invoicesApi";
import type { SenderShippingMap } from "./senderShipping";
import {
  formatCurrency,
  getEffectivePaidAmount,
  getUnifiedStatus,
  normalizeArabic,
  toEnglishDigits,
} from "./helpers";

export interface AssistantMemory {
  lastRep?: string;
  lastSender?: string;
  lastZone?: string;
  lastStatus?: string;
  lastDaily?: string;
  lastDailyMode?: DailyArchiveMode;
}

export interface LocalAssistantContext {
  dailyMode: DailyArchiveMode;
  selectedDailies: string[];
  dailySummaries: DailySummaries;
  invoices: InvoiceRow[];
  filteredInvoices: InvoiceRow[];
  isFilterActive: boolean;
  useFilteredOnly: boolean;
  history: ActionHistoryEntry[];
  repAccounts: UserAccountRow[];
  senderShippingRates: SenderShippingMap;
  repCommissionRates: SenderShippingMap;
  memory: AssistantMemory;
}

export interface LocalAssistantResult {
  reply: string;
  suggestions: string[];
  nextMemory: AssistantMemory;
  sourceLabel?: string;
}

function parseNum(raw: string | number | undefined | null): number {
  const clean = toEnglishDigits(String(raw ?? ""))
    .replace(/,/g, "")
    .trim();
  const n = Number(clean);
  return Number.isFinite(n) ? n : 0;
}

function fmtNum(val: number): string {
  return Math.round(val).toLocaleString("en-US");
}

function fmtMoney(val: number): string {
  return formatCurrency(Math.round(val * 100) / 100);
}

function normDigits(str: string): string {
  return toEnglishDigits(String(str ?? "")).replace(/\D/g, "");
}

function safeNorm(str: string | undefined | null): string {
  return normalizeArabic(String(str ?? ""))
    .replace(/[^\u0600-\u06FFa-z0-9\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getRowStatus(row: InvoiceRow): string {
  return getUnifiedStatus(row.status) || row.status?.trim() || "غير محدد";
}

function getRowPaid(row: InvoiceRow): number {
  const adjusted = String(row.adjustedPrice ?? "").trim();
  if (adjusted !== "") return parseNum(adjusted);
  return getEffectivePaidAmount(row);
}

function getRowHasPhone(row: InvoiceRow): boolean {
  return (
    normDigits(row.phone).length > 0 || normDigits(row.altPhone).length > 0
  );
}

function computeStats(rows: InvoiceRow[]) {
  let totalAmount = 0;
  let totalPaid = 0;
  let totalShipping = 0;
  let totalCommission = 0;
  let totalNet = 0;
  let withRep = 0;
  let withoutRep = 0;
  let withoutPhone = 0;
  let withoutAmount = 0;
  let deliveredCount = 0;
  let adjustedCount = 0;
  let canceledCount = 0;
  let deferredCount = 0;
  let pendingCount = 0;
  let shippingStatusCount = 0;

  const statusCounts = new Map<
    string,
    { count: number; amount: number; paid: number }
  >();
  const repMap = new Map<
    string,
    {
      count: number;
      done: number;
      adjusted: number;
      canceled: number;
      deferred: number;
      pending: number;
      amount: number;
      paid: number;
      commission: number;
      shipping: number;
    }
  >();
  const senderMap = new Map<
    string,
    {
      count: number;
      done: number;
      canceled: number;
      deferred: number;
      pending: number;
      amount: number;
      paid: number;
      shipping: number;
    }
  >();
  const zoneMap = new Map<string, { count: number; done: number; amount: number }>();
  const productMap = new Map<string, number>();
  const codeFreq = new Map<string, number>();
  const phoneFreq = new Map<string, number>();

  for (const r of rows) {
    const amt = parseNum(r.amount);
    const paid = getRowPaid(r);
    const ship = parseNum(r.shipping);
    const comm = parseNum(r.repCommission);
    const net = parseNum(r.net);
    const st = getRowStatus(r);
    const rep = (r.rep || "").trim();
    const sender = (r.sender || "").trim() || "غير محدد";
    const zone = (r.zone || "").trim() || "غير محدد";
    const product = (r.product || "").trim();
    const code = (r.code || "").trim();
    const p1 = normDigits(r.phone);
    const p2 = normDigits(r.altPhone);

    totalAmount += amt;
    totalPaid += paid;
    totalShipping += ship;
    totalCommission += comm;
    totalNet += net;

    if (rep) withRep++;
    else withoutRep++;
    if (!p1 && !p2) withoutPhone++;
    if (!String(r.amount ?? "").trim() || amt === 0) withoutAmount++;

    if (st === "تم") deliveredCount++;
    else if (st === "تعديل سعر") adjustedCount++;
    else if (st === "الغاء") canceledCount++;
    else if (st === "مؤجل") deferredCount++;
    else if (st === "شحن") shippingStatusCount++;
    else if (st === "قيد التوصيل") pendingCount++;

    const stBucket = statusCounts.get(st) || { count: 0, amount: 0, paid: 0 };
    stBucket.count++;
    stBucket.amount += amt;
    stBucket.paid += paid;
    statusCounts.set(st, stBucket);

    const repKey = rep || "بدون مندوب";
    const rp = repMap.get(repKey) || {
      count: 0,
      done: 0,
      adjusted: 0,
      canceled: 0,
      deferred: 0,
      pending: 0,
      amount: 0,
      paid: 0,
      commission: 0,
      shipping: 0,
    };
    rp.count++;
    if (st === "تم") rp.done++;
    else if (st === "تعديل سعر") rp.adjusted++;
    else if (st === "الغاء") rp.canceled++;
    else if (st === "مؤجل") rp.deferred++;
    else if (st === "قيد التوصيل") rp.pending++;
    rp.amount += amt;
    rp.paid += paid;
    rp.commission += comm;
    rp.shipping += ship;
    repMap.set(repKey, rp);

    const sd = senderMap.get(sender) || {
      count: 0,
      done: 0,
      canceled: 0,
      deferred: 0,
      pending: 0,
      amount: 0,
      paid: 0,
      shipping: 0,
    };
    sd.count++;
    if (st === "تم" || st === "تعديل سعر") sd.done++;
    else if (st === "الغاء") sd.canceled++;
    else if (st === "مؤجل") sd.deferred++;
    else if (st === "قيد التوصيل") sd.pending++;
    sd.amount += amt;
    sd.paid += paid;
    sd.shipping += ship;
    senderMap.set(sender, sd);

    const zn = zoneMap.get(zone) || { count: 0, done: 0, amount: 0 };
    zn.count++;
    if (st === "تم" || st === "تعديل سعر") zn.done++;
    zn.amount += amt;
    zoneMap.set(zone, zn);

    if (product) {
      productMap.set(product, (productMap.get(product) || 0) + 1);
    }
    if (code) {
      const key = `${(r.daily || "").trim()}|||${code}`;
      codeFreq.set(key, (codeFreq.get(key) || 0) + 1);
    }
    if (p1.length >= 6) phoneFreq.set(p1, (phoneFreq.get(p1) || 0) + 1);
    if (p2.length >= 6 && p2 !== p1)
      phoneFreq.set(p2, (phoneFreq.get(p2) || 0) + 1);
  }

  let duplicateCodeRows = 0;
  codeFreq.forEach((c) => {
    if (c > 1) duplicateCodeRows += c;
  });

  const duplicatePhones = Array.from(phoneFreq.entries()).filter(
    ([, c]) => c > 1
  );

  return {
    totalRows: rows.length,
    totalAmount,
    totalPaid,
    totalShipping,
    totalCommission,
    totalNet,
    withRep,
    withoutRep,
    withoutPhone,
    withoutAmount,
    deliveredCount,
    adjustedCount,
    canceledCount,
    deferredCount,
    pendingCount,
    shippingStatusCount,
    duplicateCodeRows,
    duplicatePhones,
    statusCounts,
    repMap,
    senderMap,
    zoneMap,
    productMap,
  };
}

function formatShipmentCard(row: InvoiceRow, index?: number): string {
  const paidVal = getRowPaid(row);
  const title = index ? `**${index}. ${row.customerName || "بدون اسم"}**` : `**${row.customerName || "بدون اسم"}**`;
  const parts: string[] = [
    `${title} — كود \`${row.code || "-"}\``,
    `- اليومية: **${row.daily || "-"}** | الزون: **${row.zone || "-"}** | المنتج: ${row.product || "-"}`,
    `- الهاتف: \`${row.phone || "-"}\`${row.altPhone ? ` | بديل: \`${row.altPhone}\`` : ""}`,
    `- المبلغ: **${row.amount ? fmtMoney(parseNum(row.amount)) : "-"}** | المدفوع: **${paidVal > 0 ? fmtMoney(paidVal) : "-"}** | الشحن: ${row.shipping ? fmtMoney(parseNum(row.shipping)) : "-"}`,
    `- الراسل: **${row.sender || "-"}** | المندوب: **${row.rep || "بدون مندوب"}**`,
    `- الحالة: **${getRowStatus(row)}**${row.statusReason ? ` (${row.statusReason})` : ""}`,
  ];
  if (row.address) parts.push(`- العنوان: ${row.address}`);
  if (row.repCommission) parts.push(`- عمولة المندوب: ${fmtMoney(parseNum(row.repCommission))}`);
  if (row.event || row.employeeName) {
    parts.push(
      `- آخر تحديث: ${row.event || "-"} ${row.employeeName ? `بواسطة **${row.employeeName}**` : ""}`
    );
  }
  return parts.join("\n");
}

function formatShipmentsTable(rows: InvoiceRow[], limit = 15): string {
  const slice = rows.slice(0, limit);
  const lines = [
    "| # | العميل | الكود | الهاتف | المبلغ | المندوب | الحالة |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];
  slice.forEach((r, idx) => {
    const clean = (s: string) => String(s || "-").replace(/\|/g, " ");
    lines.push(
      `| ${idx + 1} | ${clean(r.customerName)} | \`${clean(r.code)}\` | \`${clean(r.phone)}\` | ${r.amount ? fmtNum(parseNum(r.amount)) : "-"} | ${clean(r.rep || "بدون")} | ${clean(getRowStatus(r))} |`
    );
  });
  if (rows.length > limit) {
    lines.push(`\n*يتم عرض أول ${fmtNum(limit)} من أصل ${fmtNum(rows.length)} شحنة.*`);
  }
  return lines.join("\n");
}

/** Safe recursive-descent arithmetic evaluator (no eval/Function!) */
function tryEvaluateMath(question: string): { expr: string; value: number } | null {
  const western = toEnglishDigits(question).replace(/,/g, "").trim();

  // Percentage pattern: "15% من 2000" or "20% of 500"
  const pctMatch = western.match(/^(\d+(?:\.\d+)?)\s*%\s*(?:من|of)\s*(\d+(?:\.\d+)?)$/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      return { expr: `${pct}% × ${base}`, value: (pct / 100) * base };
    }
  }

  // Strip common Arabic calculation lead-ins
  const cleaned = western
    .replace(/^(احسب|كم يساوي|كام يساوي|ناتج|حساب|=)\s*/i, "")
    .replace(/[؟?]/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "");

  if (!/^[0-9+\-*/().]+$/.test(cleaned)) return null;
  if (!/[+\-*/]/.test(cleaned)) return null;
  if (cleaned.length > 80) return null;

  let pos = 0;
  const peek = () => cleaned[pos];

  const parseNumber = (): number => {
    let start = pos;
    if (peek() === "+" || peek() === "-") pos++;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) pos++;
    const num = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error("NaN");
    return num;
  };

  const parseFactor = (): number => {
    if (peek() === "(") {
      pos++;
      const val = parseExpr();
      if (peek() !== ")") throw new Error("Paren");
      pos++;
      return val;
    }
    return parseNumber();
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const op = cleaned[pos++];
      const right = parseFactor();
      if (op === "/") {
        if (right === 0) throw new Error("DivZero");
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = cleaned[pos++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };

  try {
    const value = parseExpr();
    if (pos !== cleaned.length || !Number.isFinite(value)) return null;
    return { expr: cleaned, value };
  } catch {
    return null;
  }
}

const APP_KNOWLEDGE_BASE: Array<{
  keywords: string[];
  title: string;
  answer: string;
  suggestions: string[];
}> = [
  {
    keywords: ["تحديث جماعي", "تعديل جماعي", "bulk"],
    title: "طريقة استخدام التحديث الجماعي",
    answer: [
      "**خطوات التحديث الجماعي:**",
      "1. اضغط على زر **تحديث جماعي** في الشريط العلوي للجدول.",
      "2. اختر **تحديث جماعي** (أو **مسح الباركود / QR**).",
      "3. من الأعلى حدد **نشطة / مؤرشفة** واختر يومية أو أكثر، ويمكنك تصفية النتائج حسب **مندوب معين** أو تركها **كل المناديب**.",
      "4. اختر طريقة البحث: **حسب كود الشحنة** (لصق أكواد)، أو **حسب الهاتف / هاتف بديل** (كتابة 4 أرقام فأكثر ثم `Enter` لإضافة رقم جديد)، أو **عمود آخر**.",
      "5. حدد الشحنات المطلوبة (فردياً أو **تحديد الكل**) فيظهر الشريط العائم بالأسفل لاختيار المندوب أو الحالة ثم **تنفيذ**.",
      "6. راجع شاشة التأكيد (**قبل التعديل / بعد التعديل**) واضغط تأكيد للحفظ الآمن.",
    ].join("\n"),
    suggestions: ["ازاي امسح باركود؟", "ملخص اليومية الحالية"],
  },
  {
    keywords: ["باركود", "qr", "اسكانر", "سكانر", "مسح"],
    title: "طريقة استخدام مسح الباركود و QR",
    answer: [
      "**خطوات مسح الباركود:**",
      "1. اضغط على زر **تحديث جماعي** ثم اختر **QR / مسح الباركود**.",
      "2. النافذة تعمل فوراً **بدون إلزام باختيار مندوب مسبقاً**.",
      "3. اختر من الأعلى **نشطة / مؤرشفة** وحدد يومية أو أكثر.",
      "4. وجّه قارئ الباركود (USB أو Bluetooth) نحو الشحنة أو اكتب الكود / الهاتف واضغط `Enter` لإضافة الشحنة إلى الجدول.",
      "5. يمكنك تحديد شحنات محددة أو **تحديد الكل** وتعيين المندوب أو الحالة وتنفيذ التحديث عبر شاشة التأكيد.",
    ].join("\n"),
    suggestions: ["ازاي اعمل تحديث جماعي؟", "ملخص اليومية الحالية"],
  },
  {
    keywords: ["استيراد", "اكسل", "إكسل", "رفع ملف", "ترتيب الصفوف", "excel"],
    title: "استيراد ملف إكسل بنفس الترتيب",
    answer: [
      "**استيراد ملف إكسل جديد:**",
      "- عند استيراد ملف إكسل جديد يتم حفظ **ترتيب الصفوف الأصلي** كما هو في الملف (الصف رقم 1 في الإكسل يظهر رقم 1 في الجدول `#`).",
      "- يتم إلغاء أي ترتيب أعمدة سابق والعودة للصفحة الأولى تلقائياً بعد الاستيراد.",
      "- أثناء الرفع يتم دمج الشحنات المكررة بأمان وتوليد أكواد تلقائية للأكواد الناقصة أو المكررة ونسخ ألوان الصفوف.",
    ].join("\n"),
    suggestions: ["ازاي اصدر ملف؟", "ملخص اليومية الحالية"],
  },
  {
    keywords: ["تلوين", "الخط", "الوان", "ألوان", "تنسيق الاعمده", "اعمدة", "تحريك النوافذ", "اسحب"],
    title: "تنسيق الأعمدة والألوان وتحريك النوافذ",
    answer: [
      "- أزرار **تلوين الخلية** و**لون الخط** و**تنسيق الأعمدة** موجودة مباشرة بجوار زر **تحديث جماعي** بأيقونات مميزة.",
      "- **جميع النوافذ المنبثقة** قابلة للتحريك بالماوس في أي اتجاه من خلال سحب شريط العنوان، والنقر المزدوج عليه يعيد النافذة للمنتصف.",
      "- تم ضبط خط **Alexandria** للعناوين والنصوص والأزرار والحقول مع **JetBrains Mono** للأكواد وأرقام الموبايل لوضوح عالٍ.",
    ].join("\n"),
    suggestions: ["ازاي اعمل تحديث جماعي؟", "ملخص اليومية الحالية"],
  },
  {
    keywords: ["تراجع", "استرجاع", "سجل التغييرات", "حذف", "رجوع"],
    title: "سجل التغييرات والتراجع عن التعديلات",
    answer: [
      "- كل تعديل أو تحديث جماعي أو تغيير لون أو حذف يُسجّل في صفحة **سجل التغييرات** من الشريط العلوي.",
      "- يمكنك مراجعة القيمة القديمة والجديدة واسم الموظف والوقت والتراجع عن التعديلات بسهولة.",
      "- يمكنك سؤالي مباشرة: **آخر التعديلات** أو **تعديلات الموظف [الاسم]**.",
    ].join("\n"),
    suggestions: ["آخر التعديلات", "ملخص اليومية الحالية"],
  },
  {
    keywords: ["عموله", "اسعار الشحن", "أسعار الشحن", "سعر الشحن", "تسعير"],
    title: "إعداد أسعار الشحن وعمولات المناديب",
    answer: [
      "- من صفحة **الأسعار والعمولات** في الشريط العلوي يمكنك ضبط سعر الشحن لكل راسل (وأسعار مخصصة لكل منطقة/زون) وكذلك عمولة كل مندوب.",
      "- يتم تطبيق الأسعار والعمولات تلقائياً عند استيراد ملف إكسل جديد أو لصق بيانات جديدة.",
      "- اسألني: **قائمة أسعار الشحن** أو **عمولات المناديب** أو **سعر شحن [اسم الراسل]** لأعرضها لك فوراً.",
    ].join("\n"),
    suggestions: ["قائمة أسعار الشحن", "عمولات المناديب"],
  },
  {
    keywords: ["تعمل ايه", "ماذا تفعل", "قدراتك", "مساعده", "مساعدة", "دليل", "اوامر", "أوامر"],
    title: "كيف يمكنني مساعدتك داخل لايت شبينج؟",
    answer: [
      "أنا **المساعد المحلي الذكي** وأعمل مباشرة من داخل التطبيق **بدون إنترنت أو نماذج خارجية** وبأرقام دقيقة 100% من بياناتك الفعلية:",
      "- **إحصائيات وملخصات:** `ملخص اليومية`، `توزيع الحالات`، `أعلى 10 شحنات`، `المتوسط`، `إجمالي المبالغ والمدفوع`.",
      "- **المناديب:** `تقرير المناديب`، `أعلى مندوب`، `تقرير المندوب [الاسم]`، `الشحنات بدون مندوب`، `قائمة حسابات المناديب`.",
      "- **الراسلون والمناطق والمنتجات:** `تقرير الراسلين`، `تقرير الراسل [الاسم]`، `توزيع المناطق`، `أكثر المنتجات`.",
      "- **البحث المباشر:** اكتب **كود شحنة** أو **4 أرقام فأكثر من هاتف** أو **اسم عميل** لعرض تفاصيل الشحنة فوراً.",
      "- **فحص البيانات:** `الشحنات المؤجلة`، `الملغاة`، `بدون هاتف`، `بدون مبلغ`، `الأكواد المكررة`، `الهواتف المكررة`.",
      "- **اليوميات المؤرشفة والنشطة:** `قائمة اليوميات` أو `ملخص يومية [اسم اليومية]`.",
      "- **الأسعار والسجل والحسابات:** `أسعار الشحن`، `عمولات المناديب`، `آخر التعديلات`، أو أي عملية حسابية مثل `15% من 2500` أو `120 * 8`.",
    ].join("\n"),
    suggestions: ["ملخص اليومية الكامل", "تقرير المناديب", "توزيع الحالات والمبالغ", "قائمة اليوميات"],
  },
];

function findMatchingEntity(
  normalizedQuery: string,
  candidates: string[]
): string | null {
  const unique = Array.from(
    new Set(candidates.map((c) => c.trim()).filter((c) => c.length >= 2))
  );
  // Prefer longest exact match first
  unique.sort((a, b) => b.length - a.length);
  for (const name of unique) {
    const nName = safeNorm(name);
    if (!nName || nName === "غير محدد" || nName === "بدون مندوب") continue;
    if (normalizedQuery.includes(nName)) {
      return name;
    }
  }
  // Secondary match: token overlap for multi-word names
  for (const name of unique) {
    const nName = safeNorm(name);
    if (!nName || nName.length < 3 || nName === "غير محدد" || nName === "بدون مندوب") continue;
    const words = nName.split(" ").filter((w) => w.length >= 3);
    if (words.length >= 2 && words.every((w) => normalizedQuery.includes(w))) {
      return name;
    }
  }
  return null;
}

const STATUS_ALIASES: Array<{ status: string; words: string[] }> = [
  { status: "تعديل سعر", words: ["تعديل سعر", "معدله", "معدل سعر", "سعر معدل"] },
  { status: "قيد التوصيل", words: ["قيد التوصيل", "توصيل", "خارج للتوصيل", "جاري التوصيل"] },
  { status: "مؤجل", words: ["مؤجل", "مؤجله", "مؤجلة", "تاجيل", "تأجيل"] },
  { status: "الغاء", words: ["الغاء", "ملغي", "ملغيه", "ملغية", "ملغاه", "ملغاة", "الغي", "كانسل"] },
  { status: "شحن", words: ["حاله شحن", "حالة شحن", "الشحن فقط", "مدفوع شحن"] },
  { status: "مجاش", words: ["مجاش", "لم يحضر", "رفض استلام"] },
  { status: "تحت الانتظار", words: ["انتظار", "معلق", "معلقه", "معلقة"] },
  { status: "مالية", words: ["ماليه", "مالية"] },
  { status: "تم", words: ["مسلم", "مسلمه", "تم التسليم", "اتسلم", "تسليم", "تمت", "وصل"] },
];

function detectStatusInQuery(nq: string): string | null {
  for (const item of STATUS_ALIASES) {
    for (const w of item.words) {
      if (nq.includes(safeNorm(w))) return item.status;
    }
  }
  if (/(^|\s)تم(\s|$)/.test(nq)) return "تم";
  return null;
}

function buildDailySummaryReply(
  label: string,
  rows: InvoiceRow[],
  mode: DailyArchiveMode
): string {
  const s = computeStats(rows);
  if (rows.length === 0) {
    return `لا توجد شحنات في **${label}** حالياً.`;
  }
  const deliveryRate =
    s.totalRows > 0
      ? Math.round(((s.deliveredCount + s.adjustedCount) / s.totalRows) * 100)
      : 0;
  const avgAmount = s.totalRows > 0 ? s.totalAmount / s.totalRows : 0;

  const topStatuses = Array.from(s.statusCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 8)
    .map(
      ([st, v]) =>
        `| ${st} | ${fmtNum(v.count)} | ${Math.round((v.count / s.totalRows) * 100)}% | ${fmtNum(v.amount)} | ${fmtNum(v.paid)} |`
    );

  return [
    `### ملخص ${label} (${mode === "archived" ? "مؤرشفة" : "نشطة"})`,
    `- إجمالي الشحنات: **${fmtNum(s.totalRows)}** شحنة`,
    `- إجمالي المبالغ المطلوبة: **${fmtMoney(s.totalAmount)}** (المتوسط: ${fmtMoney(avgAmount)})`,
    `- إجمالي المدفوع / المحصل: **${fmtMoney(s.totalPaid)}**`,
    `- إجمالي الشحن: **${fmtMoney(s.totalShipping)}** | عمولات المناديب: **${fmtMoney(s.totalCommission)}**`,
    `- نسبة التسليم (تم + تعديل سعر): **${deliveryRate}%** (${fmtNum(s.deliveredCount + s.adjustedCount)} شحنة)`,
    `- مع مندوب: **${fmtNum(s.withRep)}** | بدون مندوب: **${fmtNum(s.withoutRep)}** | بدون هاتف: **${fmtNum(s.withoutPhone)}**`,
    s.duplicateCodeRows > 0 || s.duplicatePhones.length > 0
      ? `- تنبيهات: أكواد مكررة **${fmtNum(s.duplicateCodeRows)}** صف | هواتف مكررة **${fmtNum(s.duplicatePhones.length)}** رقم`
      : "",
    "",
    "| الحالة | العدد | النسبة | المبلغ | المدفوع |",
    "| --- | --- | --- | --- | --- |",
    ...topStatuses,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildRepReportReply(
  repName: string,
  rows: InvoiceRow[],
  commissionMap: SenderShippingMap
): string {
  const repRows =
    repName === "بدون مندوب"
      ? rows.filter((r) => !(r.rep || "").trim())
      : rows.filter((r) => safeNorm(r.rep) === safeNorm(repName));

  if (repRows.length === 0) {
    return `لا توجد شحنات للمندوب **${repName}** في النطاق الحالي.`;
  }

  const s = computeStats(repRows);
  const deliveryRate = Math.round(
    ((s.deliveredCount + s.adjustedCount) / s.totalRows) * 100
  );
  const netToCollect = s.totalPaid - s.totalCommission;

  const commKey = safeNorm(repName);
  const commEntry = Object.values(commissionMap).find(
    (entry) => safeNorm(entry.name) === commKey
  );

  const lines = [
    `### تقرير المندوب: ${repName}`,
    `- عدد الشحنات: **${fmtNum(s.totalRows)}** شحنة`,
    `- تم: **${fmtNum(s.deliveredCount)}** | تعديل سعر: **${fmtNum(s.adjustedCount)}** | مؤجل: **${fmtNum(s.deferredCount)}** | إلغاء: **${fmtNum(s.canceledCount)}** | قيد التوصيل: **${fmtNum(s.pendingCount)}**`,
    `- نسبة الإنجاز: **${deliveryRate}%**`,
    `- إجمالي المبالغ: **${fmtMoney(s.totalAmount)}**`,
    `- إجمالي المدفوع / المحصل: **${fmtMoney(s.totalPaid)}**`,
    `- إجمالي عمولة المندوب: **${fmtMoney(s.totalCommission)}**`,
    `- الصافي بعد خصم العمولة: **${fmtMoney(netToCollect)}**`,
  ];

  if (commEntry?.amount) {
    lines.push(`- العمولة الافتراضية المسجلة: **${fmtMoney(parseNum(commEntry.amount))}**`);
  }

  if (repRows.length <= 15) {
    lines.push("", formatShipmentsTable(repRows, 15));
  } else {
    lines.push(
      "",
      `*أول 10 شحنات للمندوب ${repName}:*`,
      formatShipmentsTable(repRows, 10)
    );
  }

  return lines.join("\n");
}

function buildSenderReportReply(
  senderName: string,
  rows: InvoiceRow[],
  shippingMap: SenderShippingMap
): string {
  const sRows = rows.filter((r) => safeNorm(r.sender) === safeNorm(senderName));
  if (sRows.length === 0) {
    return `لا توجد شحنات للراسل **${senderName}** في النطاق الحالي.`;
  }
  const s = computeStats(sRows);
  const netForSender = s.totalPaid - s.totalShipping;
  const rateEntry = Object.values(shippingMap).find(
    (e) => safeNorm(e.name) === safeNorm(senderName)
  );

  const lines = [
    `### تقرير الراسل: ${senderName}`,
    `- عدد الشحنات: **${fmtNum(s.totalRows)}** شحنة`,
    `- تم: **${fmtNum(s.deliveredCount)}** | تعديل سعر: **${fmtNum(s.adjustedCount)}** | مؤجل: **${fmtNum(s.deferredCount)}** | إلغاء: **${fmtNum(s.canceledCount)}**`,
    `- إجمالي المبالغ: **${fmtMoney(s.totalAmount)}**`,
    `- إجمالي المحصل: **${fmtMoney(s.totalPaid)}**`,
    `- إجمالي الشحن: **${fmtMoney(s.totalShipping)}**`,
    `- الصافي المتوقع (المحصل - الشحن): **${fmtMoney(netForSender)}**`,
  ];

  if (rateEntry) {
    lines.push(
      `- سعر الشحن الافتراضي المسجل: **${rateEntry.amount ? fmtMoney(parseNum(rateEntry.amount)) : "-"}**`
    );
    const zoneEntries = Object.values(rateEntry.zoneRates || {});
    if (zoneEntries.length > 0) {
      lines.push(
        `- أسعار المناطق المخصصة (${zoneEntries.length}): ` +
          zoneEntries
            .slice(0, 12)
            .map((z) => `${z.name}: **${fmtMoney(parseNum(z.amount))}**`)
            .join(" | ")
      );
    }
  }

  lines.push("", formatShipmentsTable(sRows, 10));
  return lines.join("\n");
}

function buildZoneReportReply(zoneName: string, rows: InvoiceRow[]): string {
  const zRows = rows.filter((r) => safeNorm(r.zone) === safeNorm(zoneName));
  if (zRows.length === 0) {
    return `لا توجد شحنات في منطقة **${zoneName}** ضمن النطاق الحالي.`;
  }
  const s = computeStats(zRows);
  return [
    `### تقرير المنطقة (الزون): ${zoneName}`,
    `- عدد الشحنات: **${fmtNum(s.totalRows)}** شحنة`,
    `- تم/تعديل سعر: **${fmtNum(s.deliveredCount + s.adjustedCount)}** | مؤجل: **${fmtNum(s.deferredCount)}** | إلغاء: **${fmtNum(s.canceledCount)}**`,
    `- إجمالي المبالغ: **${fmtMoney(s.totalAmount)}** | المحصل: **${fmtMoney(s.totalPaid)}**`,
    "",
    formatShipmentsTable(zRows, 12),
  ].join("\n");
}

export async function answerLocalQuestion(
  rawQuestion: string,
  ctx: LocalAssistantContext
): Promise<LocalAssistantResult> {
  const question = rawQuestion.trim();
  const nq = safeNorm(question);
  const nextMemory: AssistantMemory = { ...ctx.memory };

  if (!question) {
    return {
      reply: "اكتب سؤالك وسأجيبك فوراً من بيانات النظام.",
      suggestions: ["ملخص اليومية الكامل", "تقرير المناديب", "توزيع الحالات والمبالغ"],
      nextMemory,
    };
  }

  // 1. Greetings / Thanks
  if (/^(سلام|السلام عليكم|اهلا|مرحبا|ازيك|صباح الخير|مساء الخير|هلا|هاي|hello|hi)(\s|$)/.test(nq)) {
    const scopeInfo =
      ctx.selectedDailies.length > 0
        ? `النظام متصل حالياً بـ **${ctx.selectedDailies.length === 1 ? `يومية ${ctx.selectedDailies[0]}` : `${ctx.selectedDailies.length} يوميات`}** بإجمالي **${fmtNum(ctx.invoices.length)}** شحنة.`
        : "لا توجد يومية مفتوحة حالياً، ويمكنك سؤالي عن أي يومية أو عن استخدام النظام.";
    return {
      reply: `أهلاً بك! ${scopeInfo}\nكيف أساعدك؟`,
      suggestions: [
        "ملخص اليومية الكامل",
        "تقرير المناديب",
        "توزيع الحالات والمبالغ",
        "ماذا تستطيع أن تفعل؟",
      ],
      nextMemory,
    };
  }

  if (/^(شكرا|متشكر|تسلم|ممتاز|تمام|احسنت|الله ينور|thanks)(\s|$)/.test(nq)) {
    return {
      reply: "العفو، تحت أمرك في أي وقت!",
      suggestions: ["ملخص اليومية الكامل", "آخر التعديلات", "قائمة اليوميات"],
      nextMemory,
    };
  }

  // 2. Direct arithmetic calculator (safe parser)
  const mathRes = tryEvaluateMath(question);
  if (mathRes) {
    const formatted = Number.isInteger(mathRes.value)
      ? mathRes.value.toLocaleString("en-US")
      : (Math.round(mathRes.value * 10000) / 10000).toLocaleString("en-US");
    return {
      reply: `نتيجة العملية \`${mathRes.expr}\` = **${formatted}**`,
      suggestions: ["ملخص اليومية الكامل", "تقرير المناديب"],
      nextMemory,
    };
  }

  // 3. Project / Feature How-To Guide
  const asksHowTo = /(ازاي|كيف|طريقه|طريقة|اشرح|شرح|فين|اين|أين|خطوات|استخدام|ماذا تفعل|تعمل ايه|مساعده|مساعدة|دليل)/.test(nq);
  if (asksHowTo) {
    for (const item of APP_KNOWLEDGE_BASE) {
      if (item.keywords.some((kw) => nq.includes(safeNorm(kw)))) {
        return {
          reply: `### ${item.title}\n${item.answer}`,
          suggestions: item.suggestions,
          nextMemory,
          sourceLabel: "دليل النظام المحلي",
        };
      }
    }
  }

  // 4. Determine active dataset (or dynamically load a mentioned daily from Supabase!)
  const allActive = ctx.dailySummaries.active;
  const allArchived = ctx.dailySummaries.archived;
  let activeRows =
    ctx.useFilteredOnly && ctx.isFilterActive ? ctx.filteredInvoices : ctx.invoices;
  let activeLabel =
    ctx.selectedDailies.length === 0
      ? "لا توجد يومية مفتوحة"
      : ctx.selectedDailies.length === 1
      ? `يومية ${ctx.selectedDailies[0]}`
      : `${ctx.selectedDailies.length} يوميات مختارة`;
  let activeMode: DailyArchiveMode = ctx.dailyMode;
  let sourceLabel =
    ctx.useFilteredOnly && ctx.isFilterActive
      ? `نتائج الفلتر (${fmtNum(activeRows.length)} شحنة)`
      : `البيانات المحمّلة (${fmtNum(activeRows.length)} شحنة)`;

  // List all dailies query
  if (
    /(قائمه|قائمة|كل|جميع|عرض|كم|عدد).*(اليوميات|يوميات)/.test(nq) ||
    nq === "اليوميات" ||
    nq === "اليوميات المؤرشفه" ||
    nq === "اليوميات النشطه"
  ) {
    const activeList = allActive.length
      ? allActive.map((d, i) => `${i + 1}. **${toEnglishDigits(d.daily)}** (${fmtNum(d.count)} شحنة)`).join("\n")
      : "لا توجد يوميات نشطة.";
    const archList = allArchived.length
      ? allArchived.map((d, i) => `${i + 1}. **${toEnglishDigits(d.daily)}** (${fmtNum(d.count)} شحنة)`).join("\n")
      : "لا توجد يوميات مؤرشفة.";
    return {
      reply: [
        `### قائمة اليوميات في قاعدة البيانات`,
        `**اليوميات النشطة (${allActive.length}):**`,
        activeList,
        "",
        `**اليوميات المؤرشفة (${allArchived.length}):**`,
        archList,
      ].join("\n"),
      suggestions: [
        allActive[0] ? `ملخص يومية ${allActive[0].daily}` : "ملخص اليومية الكامل",
        allArchived[0] ? `ملخص يومية ${allArchived[0].daily}` : "تقرير المناديب",
      ],
      nextMemory,
      sourceLabel: "ملخص اليوميات (Supabase)",
    };
  }

  // Detect if user explicitly named an unloaded daily (active or archived)
  const westernQ = toEnglishDigits(question).toLowerCase();
  const findMentionedDaily = (
    list: Array<{ daily: string; count: number }>,
    mode: DailyArchiveMode
  ) => {
    const sorted = [...list].sort((a, b) => b.daily.length - a.daily.length);
    for (const item of sorted) {
      const dClean = toEnglishDigits(item.daily).toLowerCase().trim();
      if (dClean.length >= 2 && westernQ.includes(dClean)) {
        return { daily: item.daily, count: item.count, mode };
      }
    }
    return null;
  };

  const mentionedDaily =
    findMentionedDaily(allActive, "active") || findMentionedDaily(allArchived, "archived");
  if (mentionedDaily) {
    const alreadyLoaded =
      ctx.dailyMode === mentionedDaily.mode &&
      ctx.selectedDailies.includes(mentionedDaily.daily);
    if (alreadyLoaded) {
      activeRows = ctx.invoices.filter((r) => r.daily === mentionedDaily.daily);
      activeLabel = `يومية ${mentionedDaily.daily}`;
      activeMode = mentionedDaily.mode;
      nextMemory.lastDaily = mentionedDaily.daily;
      nextMemory.lastDailyMode = mentionedDaily.mode;
    } else {
      try {
        const fetched = await fetchInvoicesByDailies(
          [mentionedDaily.daily],
          mentionedDaily.mode
        );
        activeRows = fetched;
        activeLabel = `يومية ${mentionedDaily.daily}`;
        activeMode = mentionedDaily.mode;
        sourceLabel = `قراءة مباشرة من ${mentionedDaily.mode === "archived" ? "الأرشيف" : "النشطة"} (${fmtNum(fetched.length)} شحنة)`;
        nextMemory.lastDaily = mentionedDaily.daily;
        nextMemory.lastDailyMode = mentionedDaily.mode;
      } catch (err: any) {
        return {
          reply: `اليومية **${mentionedDaily.daily}** (${mentionedDaily.mode === "archived" ? "مؤرشفة" : "نشطة"}) تحتوي على **${fmtNum(mentionedDaily.count)}** شحنة، لكن تعذر تحميل تفاصيلها حالياً: ${err?.message || ""}`,
          suggestions: ["قائمة اليوميات", "ملخص اليومية الكامل"],
          nextMemory,
        };
      }
    }
  }

  // 5. History Log Queries
  if (
    /(اخر|آخر|سجل|تاريخ).*(تعديل|تعديلات|تغيير|تغييرات|حذف|مسح)/.test(nq) ||
    nq.includes("سجل التغييرات") ||
    nq.includes("التعديلات")
  ) {
    const hist = ctx.history;
    if (hist.length === 0) {
      return {
        reply: "سجل التغييرات فارغ حالياً — لم يتم تسجيل أي تعديلات في هذه الجلسة بعد.",
        suggestions: ["ملخص اليومية الكامل", "تقرير المناديب"],
        nextMemory,
        sourceLabel: "سجل التغييرات المحلي",
      };
    }

    const editorNames = Array.from(
      new Set(hist.map((h) => h.editorName).filter(Boolean))
    );
    const mentionedEditor = findMatchingEntity(nq, editorNames);
    const filteredHist = mentionedEditor
      ? hist.filter((h) => safeNorm(h.editorName) === safeNorm(mentionedEditor))
      : hist;
    const recent = [...filteredHist].reverse().slice(0, 12);
    const revertedCount = filteredHist.filter((h) => h.reverted).length;
    const lines = [
      `### ${mentionedEditor ? `تعديلات الموظف: ${mentionedEditor}` : "آخر التعديلات في السجل"}`,
      `- إجمالي الحركات: **${fmtNum(filteredHist.length)}** حركة (تم التراجع عن ${fmtNum(revertedCount)})`,
      "",
      ...recent.map(
        (h, i) =>
          `${i + 1}. **${h.customerName || h.code || "-"}** — ${h.colLabel || h.col}: \`${h.oldVal || "فارغ"}\` ← \`${h.newVal || "فارغ"}\` (${h.editorName || "-"} • ${h.time || ""})${h.reverted ? " *(مُتراجع)*" : ""}`
      ),
    ];
    return {
      reply: lines.join("\n"),
      suggestions: ["ملخص اليومية الكامل", "تقرير المناديب", "توزيع الحالات والمبالغ"],
      nextMemory,
      sourceLabel: `سجل التغييرات (${fmtNum(hist.length)} حركة)`,
    };
  }

  // 6. Accounts / Registered Reps List
  if (
    /(حسابات|المسجلين|مسجلين|يوزرات|مستخدمين).*(مندوب|مناديب|حساب|النظام)/.test(nq) ||
    /(قائمه|قائمة|كم|عدد).*(حسابات)/.test(nq)
  ) {
    if (ctx.repAccounts.length === 0) {
      return {
        reply: "لا توجد حسابات مناديب محمّلة حالياً في الذاكرة. افتح صفحة **إدارة الحسابات** أو **تحديث جماعي** لجلبها.",
        suggestions: ["تقرير المناديب", "ملخص اليومية الكامل"],
        nextMemory,
      };
    }
    const lines = [
      `### حسابات المناديب المسجلة في النظام (${ctx.repAccounts.length})`,
      "| # | اسم المندوب | الهاتف | الصلاحية | الحالة |",
      "| --- | --- | --- | --- | --- |",
      ...ctx.repAccounts.slice(0, 30).map(
        (acc, i) =>
          `| ${i + 1} | **${acc.username}** | \`${acc.phone || "-"}\` | ${acc.role || "-"} | ${acc.approved ? "مفعّل" : "بانتظار"} |`
      ),
    ];
    return {
      reply: lines.join("\n"),
      suggestions: ["تقرير المناديب", "عمولات المناديب"],
      nextMemory,
      sourceLabel: `قاعدة الحسابات (${ctx.repAccounts.length})`,
    };
  }

  // 7. Shipping & Commission Rates Queries
  if (/(اسعار|أسعار|سعر).*(شحن|راسل)/.test(nq) || nq.includes("التسعير")) {
    const entries = Object.values(ctx.senderShippingRates);
    if (entries.length === 0) {
      return {
        reply: "لم يتم ضبط أسعار شحن للراسلين بعد. يمكنك إضافتها من صفحة **الأسعار والعمولات**.",
        suggestions: ["تقرير الراسلين", "ملخص اليومية الكامل"],
        nextMemory,
      };
    }
    const matchedSender = findMatchingEntity(
      nq,
      entries.map((e) => e.name)
    );
    if (matchedSender) {
      const entry = entries.find((e) => e.name === matchedSender)!;
      const zones = Object.values(entry.zoneRates || {});
      return {
        reply: [
          `### أسعار شحن الراسل: ${entry.name}`,
          `- السعر الافتراضي: **${entry.amount ? fmtMoney(parseNum(entry.amount)) : "غير محدد"}**`,
          zones.length > 0
            ? `- أسعار المناطق (${zones.length}):\n` +
              zones.map((z) => `  - ${z.name}: **${fmtMoney(parseNum(z.amount))}**`).join("\n")
            : "- لا توجد أسعار مخصصة لمناطق محددة.",
        ].join("\n"),
        suggestions: [`تقرير الراسل ${entry.name}`, "قائمة أسعار الشحن"],
        nextMemory,
        sourceLabel: "جدول الأسعار والعمولات",
      };
    }
    return {
      reply: [
        `### أسعار الشحن المسجلة للراسلين (${entries.length})`,
        "| الراسل | السعر الافتراضي | مناطق مخصصة |",
        "| --- | --- | --- |",
        ...entries.slice(0, 25).map((e) => {
          const zCount = Object.keys(e.zoneRates || {}).length;
          return `| **${e.name}** | ${e.amount ? fmtMoney(parseNum(e.amount)) : "-"} | ${zCount} |`;
        }),
      ].join("\n"),
      suggestions: ["عمولات المناديب", "تقرير الراسلين"],
      nextMemory,
      sourceLabel: "جدول الأسعار والعمولات",
    };
  }

  if (/(عموله|عمولة|عمولات)/.test(nq)) {
    const entries = Object.values(ctx.repCommissionRates);
    const matchedRep = findMatchingEntity(
      nq,
      entries.map((e) => e.name)
    );
    if (matchedRep) {
      const entry = entries.find((e) => e.name === matchedRep)!;
      const zones = Object.values(entry.zoneRates || {});
      return {
        reply: [
          `### عمولة المندوب: ${entry.name}`,
          `- العمولة الافتراضية: **${entry.amount ? fmtMoney(parseNum(entry.amount)) : "غير محددة"}**`,
          zones.length > 0
            ? `- عمولات المناطق (${zones.length}):\n` +
              zones.map((z) => `  - ${z.name}: **${fmtMoney(parseNum(z.amount))}**`).join("\n")
            : "- لا توجد عمولات مخصصة لمناطق محددة.",
        ].join("\n"),
        suggestions: [`تقرير المندوب ${entry.name}`, "عمولات المناديب"],
        nextMemory,
        sourceLabel: "جدول الأسعار والعمولات",
      };
    }
    if (entries.length > 0) {
      return {
        reply: [
          `### عمولات المناديب المسجلة (${entries.length})`,
          "| المندوب | العمولة الافتراضية | مناطق مخصصة |",
          "| --- | --- | --- |",
          ...entries.slice(0, 25).map((e) => {
            const zCount = Object.keys(e.zoneRates || {}).length;
            return `| **${e.name}** | ${e.amount ? fmtMoney(parseNum(e.amount)) : "-"} | ${zCount} |`;
          }),
        ].join("\n"),
        suggestions: ["تقرير المناديب", "قائمة أسعار الشحن"],
        nextMemory,
        sourceLabel: "جدول الأسعار والعمولات",
      };
    }
  }

  // Ensure we have rows for data-dependent queries
  if (activeRows.length === 0) {
    return {
      reply:
        "لا توجد بيانات شحنات مفتوحة حالياً. اختر يومية من الشريط العلوي، أو اسألني مثلاً: **قائمة اليوميات** أو **ملخص يومية [الاسم]**.",
      suggestions: ["قائمة اليوميات", "ماذا تستطيع أن تفعل؟", "ازاي اعمل تحديث جماعي؟"],
      nextMemory,
    };
  }

  // 8. Smart Entity Detection across ALL loaded rows
  const allRepNames = Array.from(
    new Set(activeRows.map((r) => (r.rep || "").trim()).filter(Boolean))
  );
  const allSenderNames = Array.from(
    new Set(activeRows.map((r) => (r.sender || "").trim()).filter(Boolean))
  );
  const allZoneNames = Array.from(
    new Set(activeRows.map((r) => (r.zone || "").trim()).filter(Boolean))
  );

  const detectedRep = findMatchingEntity(nq, allRepNames);
  const detectedSender = findMatchingEntity(nq, allSenderNames);
  const detectedZone = findMatchingEntity(nq, allZoneNames);
  const detectedStatus = detectStatusInQuery(nq);

  // 9. Exact Shipment Lookup (Code or Phone >= 4 digits)
  const codeTokens = westernQ.match(/[a-z0-9]{4,}-[a-z0-9]{3,}/gi) || [];
  const digitTokens = (westernQ.match(/\d{4,}/g) || []).filter(
    (d) => !mentionedDaily || !toEnglishDigits(mentionedDaily.daily).includes(d)
  );
  const mentionsShipment = /(شحنه|شحنة|كود|هاتف|تليفون|موبايل|عميل|بيانات|تفاصيل|مع مين|حاله)/.test(nq);

  if (codeTokens.length > 0 || (digitTokens.length > 0 && !/(اعلي|أعلى|اقل|أقل|اكبر|أكبر|اصغر|أصغر)/.test(nq))) {
    const matched = activeRows.filter((r) => {
      const rCode = String(r.code || "").trim().toLowerCase();
      const rPhone = normDigits(r.phone);
      const rAlt = normDigits(r.altPhone);
      if (codeTokens.some((ct) => rCode.includes(ct.toLowerCase()))) return true;
      if (
        digitTokens.some(
          (dt) => rPhone.includes(dt) || rAlt.includes(dt) || rCode.includes(dt)
        )
      ) {
        return true;
      }
      return false;
    });

    if (matched.length > 0) {
      if (matched.length <= 5) {
        return {
          reply: [
            `تم العثور على **${fmtNum(matched.length)}** شحنة مطابقة في **${activeLabel}**:`,
            "",
            ...matched.map((r, i) => formatShipmentCard(r, i + 1)),
          ].join("\n\n"),
          suggestions: ["ملخص اليومية الكامل", "تقرير المناديب"],
          nextMemory,
          sourceLabel,
        };
      }
      return {
        reply: [
          `تم العثور على **${fmtNum(matched.length)}** شحنة مطابقة في **${activeLabel}**:`,
          "",
          formatShipmentsTable(matched, 15),
        ].join("\n"),
        suggestions: ["ملخص اليومية الكامل", "توزيع الحالات والمبالغ"],
        nextMemory,
        sourceLabel,
      };
    } else if (codeTokens.length > 0 || mentionsShipment) {
      return {
        reply: `لم يتم العثور على أي شحنة مطابقة لـ \`${[...codeTokens, ...digitTokens].join(", ")}\` داخل **${activeLabel}**.\nتأكد من فتح اليومية الصحيحة أو جرب كتابة: **قائمة اليوميات**.`,
        suggestions: ["قائمة اليوميات", "ملخص اليومية الكامل"],
        nextMemory,
        sourceLabel,
      };
    }
  }

  // 10. Specific Rep / Sender / Zone + optional Status filter
  if (detectedRep && !/(كل المناديب|تقرير المناديب|ترتيب المناديب|اعلي مندوب)/.test(nq)) {
    nextMemory.lastRep = detectedRep;
    nextMemory.lastSender = undefined;
    nextMemory.lastZone = undefined;
    if (detectedStatus) {
      const sub = activeRows.filter(
        (r) =>
          safeNorm(r.rep) === safeNorm(detectedRep) &&
          getRowStatus(r) === detectedStatus
      );
      const s = computeStats(sub);
      return {
        reply: [
          `### شحنات المندوب **${detectedRep}** بحالة **${detectedStatus}**`,
          `- العدد: **${fmtNum(sub.length)}** شحنة | إجمالي المبالغ: **${fmtMoney(s.totalAmount)}** | المدفوع: **${fmtMoney(s.totalPaid)}**`,
          sub.length > 0 ? "\n" + formatShipmentsTable(sub, 15) : "",
        ]
          .filter(Boolean)
          .join("\n"),
        suggestions: [`تقرير المندوب ${detectedRep}`, "تقرير المناديب"],
        nextMemory,
        sourceLabel,
      };
    }
    return {
      reply: buildRepReportReply(detectedRep, activeRows, ctx.repCommissionRates),
      suggestions: [`كم شحنة مؤجل مع ${detectedRep}؟`, `كم شحنة تم مع ${detectedRep}؟`, "تقرير المناديب"],
      nextMemory,
      sourceLabel,
    };
  }

  if (detectedSender && !/(كل الراسلين|تقرير الراسلين|اعلي راسل)/.test(nq)) {
    nextMemory.lastSender = detectedSender;
    nextMemory.lastRep = undefined;
    nextMemory.lastZone = undefined;
    return {
      reply: buildSenderReportReply(detectedSender, activeRows, ctx.senderShippingRates),
      suggestions: [`أسعار شحن ${detectedSender}`, "تقرير الراسلين", "ملخص اليومية الكامل"],
      nextMemory,
      sourceLabel,
    };
  }

  if (detectedZone && !/(توزيع المناطق|كل المناطق|اعلي منطق)/.test(nq)) {
    nextMemory.lastZone = detectedZone;
    nextMemory.lastRep = undefined;
    nextMemory.lastSender = undefined;
    return {
      reply: buildZoneReportReply(detectedZone, activeRows),
      suggestions: ["توزيع المناطق", "ملخص اليومية الكامل"],
      nextMemory,
      sourceLabel,
    };
  }

  // 11. Follow-up using memory (e.g. "كام واحدة مؤجل؟" right after asking about a rep/sender)
  if (
    detectedStatus &&
    (nextMemory.lastRep || nextMemory.lastSender) &&
    /(واحده|واحدة|منهم|معاه|عنده|ليه|لها|كام|كم)/.test(nq)
  ) {
    if (nextMemory.lastRep) {
      const sub = activeRows.filter(
        (r) =>
          safeNorm(r.rep) === safeNorm(nextMemory.lastRep!) &&
          getRowStatus(r) === detectedStatus
      );
      const s = computeStats(sub);
      return {
        reply: [
          `### شحنات المندوب **${nextMemory.lastRep}** بحالة **${detectedStatus}**`,
          `- العدد: **${fmtNum(sub.length)}** شحنة | المبالغ: **${fmtMoney(s.totalAmount)}** | المدفوع: **${fmtMoney(s.totalPaid)}**`,
          sub.length > 0 ? "\n" + formatShipmentsTable(sub, 15) : "",
        ]
          .filter(Boolean)
          .join("\n"),
        suggestions: [`تقرير المندوب ${nextMemory.lastRep}`, "ملخص اليومية الكامل"],
        nextMemory,
        sourceLabel,
      };
    }
    if (nextMemory.lastSender) {
      const sub = activeRows.filter(
        (r) =>
          safeNorm(r.sender) === safeNorm(nextMemory.lastSender!) &&
          getRowStatus(r) === detectedStatus
      );
      const s = computeStats(sub);
      return {
        reply: [
          `### شحنات الراسل **${nextMemory.lastSender}** بحالة **${detectedStatus}**`,
          `- العدد: **${fmtNum(sub.length)}** شحنة | المبالغ: **${fmtMoney(s.totalAmount)}** | المدفوع: **${fmtMoney(s.totalPaid)}**`,
          sub.length > 0 ? "\n" + formatShipmentsTable(sub, 15) : "",
        ]
          .filter(Boolean)
          .join("\n"),
        suggestions: [`تقرير الراسل ${nextMemory.lastSender}`, "ملخص اليومية الكامل"],
        nextMemory,
        sourceLabel,
      };
    }
  }

  // 12. Data quality & special filters
  if (/(بدون مندوب|مش معاه مندوب|غير مسند|بلا مندوب)/.test(nq)) {
    const sub = activeRows.filter((r) => !(r.rep || "").trim());
    const s = computeStats(sub);
    return {
      reply: [
        `### الشحنات بدون مندوب (${activeLabel})`,
        `- العدد: **${fmtNum(sub.length)}** شحنة | إجمالي المبالغ: **${fmtMoney(s.totalAmount)}**`,
        sub.length > 0 ? "\n" + formatShipmentsTable(sub, 15) : "رائع! كل الشحنات مسندة لمناديب.",
      ].join("\n"),
      suggestions: ["تقرير المناديب", "ملخص اليومية الكامل", "الشحنات بدون هاتف"],
      nextMemory,
      sourceLabel,
    };
  }

  if (/(بدون هاتف|بدون رقم|بلا هاتف|بلا رقم|ناقصه رقم|ناقصة رقم)/.test(nq)) {
    const sub = activeRows.filter((r) => !getRowHasPhone(r));
    return {
      reply: [
        `### الشحنات بدون رقم هاتف (${activeLabel})`,
        `- العدد: **${fmtNum(sub.length)}** شحنة`,
        sub.length > 0 ? "\n" + formatShipmentsTable(sub, 15) : "ممتاز! جميع الشحنات تحتوي على أرقام هواتف.",
      ].join("\n"),
      suggestions: ["الشحنات بدون مبلغ", "الهواتف المكررة", "ملخص اليومية الكامل"],
      nextMemory,
      sourceLabel,
    };
  }

  if (/(بدون مبلغ|صفر|بلا مبلغ|ناقصه مبلغ|ناقصة مبلغ)/.test(nq)) {
    const sub = activeRows.filter(
      (r) => !String(r.amount ?? "").trim() || parseNum(r.amount) === 0
    );
    return {
      reply: [
        `### الشحنات بدون مبلغ أو بمبلغ صفر (${activeLabel})`,
        `- العدد: **${fmtNum(sub.length)}** شحنة`,
        sub.length > 0 ? "\n" + formatShipmentsTable(sub, 15) : "ممتاز! جميع الشحنات تحتوي على مبالغ.",
      ].join("\n"),
      suggestions: ["أعلى 10 شحنات", "ملخص اليومية الكامل"],
      nextMemory,
      sourceLabel,
    };
  }

  if (/(مكرر|مكرره|مكررة|تكرار)/.test(nq)) {
    const s = computeStats(activeRows);
    if (/(كود|اكواد|أكواد)/.test(nq)) {
      const codeMap = new Map<string, InvoiceRow[]>();
      activeRows.forEach((r) => {
        const c = (r.code || "").trim();
        if (!c) return;
        const key = `${(r.daily || "").trim()}|||${c}`;
        const list = codeMap.get(key) || [];
        list.push(r);
        codeMap.set(key, list);
      });
      const dupRows: InvoiceRow[] = [];
      codeMap.forEach((list) => {
        if (list.length > 1) dupRows.push(...list);
      });
      return {
        reply: [
          `### الأكواد المكررة (${activeLabel})`,
          `- عدد الصفوف ذات الأكواد المكررة: **${fmtNum(dupRows.length)}**`,
          dupRows.length > 0 ? "\n" + formatShipmentsTable(dupRows, 15) : "لا توجد أكواد مكررة داخل نفس اليومية.",
        ].join("\n"),
        suggestions: ["الهواتف المكررة", "ملخص اليومية الكامل"],
        nextMemory,
        sourceLabel,
      };
    }

    const topDups = s.duplicatePhones
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15);
    return {
      reply: [
        `### فحص التكرارات (${activeLabel})`,
        `- أرقام هواتف مكررة: **${fmtNum(s.duplicatePhones.length)}** رقم`,
        `- صفوف بأكواد مكررة: **${fmtNum(s.duplicateCodeRows)}** صف`,
        topDups.length > 0
          ? "\n**أكثر الهواتف تكراراً:**\n" +
            topDups.map(([p, c], i) => `${i + 1}. \`${p}\` — **${c}** شحنات`).join("\n")
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
      suggestions: ["الأكواد المكررة", "ملخص اليومية الكامل"],
      nextMemory,
      sourceLabel,
    };
  }

  // 13. Top / Bottom N shipments by amount
  if (/(اعلي|أعلى|اكبر|أكبر|اغلي|أغلى|اقل|أقل|اصغر|أصغر).*(شحنه|شحنة|شحنات|مبلغ|مبالغ)/.test(nq)) {
    const isLowest = /(اقل|أقل|اصغر|أصغر)/.test(nq);
    const numMatch = westernQ.match(/\b(\d{1,2})\b/);
    const limit = numMatch ? Math.min(30, Math.max(1, Number(numMatch[1]))) : 10;
    const valid = activeRows.filter((r) => parseNum(r.amount) > 0);
    const sorted = [...valid].sort((a, b) =>
      isLowest
        ? parseNum(a.amount) - parseNum(b.amount)
        : parseNum(b.amount) - parseNum(a.amount)
    );
    return {
      reply: [
        `### ${isLowest ? "أقل" : "أعلى"} ${Math.min(limit, sorted.length)} شحنة حسب المبلغ (${activeLabel})`,
        formatShipmentsTable(sorted, limit),
      ].join("\n\n"),
      suggestions: [
        isLowest ? "أعلى 10 شحنات" : "أقل 10 شحنات",
        "ملخص اليومية الكامل",
      ],
      nextMemory,
      sourceLabel,
    };
  }

  // 14. Global Status / Reps / Senders / Zones / Products reports
  if (
    /(تقرير|توزيع|ترتيب|كل|جميع|اعلي|أعلى|افضل|أفضل|احصائيات|كم).*(مناديب|مندوب)/.test(nq) ||
    nq === "المناديب"
  ) {
    const s = computeStats(activeRows);
    const sorted = Array.from(s.repMap.entries()).sort((a, b) => b[1].count - a[1].count);
    const lines = [
      `### تقرير المناديب (${activeLabel})`,
      `إجمالي المناديب النشطين: **${fmtNum(sorted.filter(([k]) => k !== "بدون مندوب").length)}** مندوب`,
      "",
      "| # | المندوب | العدد | تم/معدل | مؤجل | إلغاء | المبلغ | المدفوع |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
      ...sorted.slice(0, 30).map(
        ([name, v], i) =>
          `| ${i + 1} | **${name}** | ${fmtNum(v.count)} | ${fmtNum(v.done + v.adjusted)} | ${fmtNum(v.deferred)} | ${fmtNum(v.canceled)} | ${fmtNum(v.amount)} | ${fmtNum(v.paid)} |`
      ),
    ];
    const firstRealRep = sorted.find(([k]) => k !== "بدون مندوب")?.[0];
    return {
      reply: lines.join("\n"),
      suggestions: [
        firstRealRep ? `تقرير المندوب ${firstRealRep}` : "ملخص اليومية الكامل",
        "الشحنات بدون مندوب",
        "توزيع الحالات والمبالغ",
      ],
      nextMemory,
      sourceLabel,
    };
  }

  if (
    /(تقرير|توزيع|ترتيب|كل|جميع|اعلي|أعلى|افضل|أفضل|كم).*(راسل|الراسلين|تجار|عملاء الشركة)/.test(nq) ||
    nq === "الراسلين"
  ) {
    const s = computeStats(activeRows);
    const sorted = Array.from(s.senderMap.entries()).sort((a, b) => b[1].count - a[1].count);
    const lines = [
      `### تقرير الراسلين (${activeLabel})`,
      `إجمالي الراسلين: **${fmtNum(sorted.length)}**`,
      "",
      "| # | الراسل | العدد | تم | إلغاء | مؤجل | المبلغ | المحصل |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
      ...sorted.slice(0, 25).map(
        ([name, v], i) =>
          `| ${i + 1} | **${name}** | ${fmtNum(v.count)} | ${fmtNum(v.done)} | ${fmtNum(v.canceled)} | ${fmtNum(v.deferred)} | ${fmtNum(v.amount)} | ${fmtNum(v.paid)} |`
      ),
    ];
    const firstSender = sorted[0]?.[0];
    return {
      reply: lines.join("\n"),
      suggestions: [
        firstSender ? `تقرير الراسل ${firstSender}` : "ملخص اليومية الكامل",
        "قائمة أسعار الشحن",
      ],
      nextMemory,
      sourceLabel,
    };
  }

  if (
    /(تقرير|توزيع|ترتيب|كل|جميع|اعلي|أعلى|اكثر|أكثر).*(مناطق|زون|منطقه|منطقة)/.test(nq) ||
    nq === "المناطق" ||
    nq === "الزونات"
  ) {
    const s = computeStats(activeRows);
    const sorted = Array.from(s.zoneMap.entries()).sort((a, b) => b[1].count - a[1].count);
    return {
      reply: [
        `### توزيع المناطق / الزون (${activeLabel})`,
        "| # | المنطقة | العدد | تم/معدل | المبلغ |",
        "| --- | --- | --- | --- | --- |",
        ...sorted.slice(0, 25).map(
          ([name, v], i) =>
            `| ${i + 1} | **${name}** | ${fmtNum(v.count)} | ${fmtNum(v.done)} | ${fmtNum(v.amount)} |`
        ),
      ].join("\n"),
      suggestions: ["ملخص اليومية الكامل", "تقرير المناديب"],
      nextMemory,
      sourceLabel,
    };
  }

  if (/(منتج|منتجات|اصناف|أصناف|بضاعه|بضاعة)/.test(nq)) {
    const s = computeStats(activeRows);
    const sorted = Array.from(s.productMap.entries()).sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) {
      return {
        reply: `لا توجد أسماء منتجات مسجلة في **${activeLabel}**.`,
        suggestions: ["ملخص اليومية الكامل"],
        nextMemory,
      };
    }
    return {
      reply: [
        `### أكثر المنتجات تكراراً (${activeLabel})`,
        ...sorted.slice(0, 20).map(([name, cnt], i) => `${i + 1}. **${name}** — ${fmtNum(cnt)} شحنة`),
      ].join("\n"),
      suggestions: ["تقرير الراسلين", "ملخص اليومية الكامل"],
      nextMemory,
      sourceLabel,
    };
  }

  // 15. Status breakdown or specific status listing
  if (
    /(توزيع|ملخص|كل|جميع).*(حالات|الحالات)/.test(nq) ||
    nq === "الحالات" ||
    nq === "توزيع الحالات والمبالغ"
  ) {
    return {
      reply: buildDailySummaryReply(activeLabel, activeRows, activeMode),
      suggestions: ["تقرير المناديب", "تقرير الراسلين", "الشحنات المؤجلة"],
      nextMemory,
      sourceLabel,
    };
  }

  if (detectedStatus) {
    const sub = activeRows.filter((r) => getRowStatus(r) === detectedStatus);
    const s = computeStats(sub);
    return {
      reply: [
        `### الشحنات بحالة **${detectedStatus}** (${activeLabel})`,
        `- العدد: **${fmtNum(sub.length)}** شحنة (${Math.round((sub.length / activeRows.length) * 100)}%)`,
        `- إجمالي المبالغ: **${fmtMoney(s.totalAmount)}** | المدفوع: **${fmtMoney(s.totalPaid)}**`,
        sub.length > 0 ? "\n" + formatShipmentsTable(sub, 15) : "",
      ]
        .filter(Boolean)
        .join("\n"),
      suggestions: ["ملخص اليومية الكامل", "تقرير المناديب", "توزيع الحالات والمبالغ"],
      nextMemory,
      sourceLabel,
    };
  }

  // 16. Financial totals / Summary query
  if (
    /(ملخص|اجمالي|إجمالي|مبلغ|مبالغ|مدفوع|محصل|تحصيل|صافي|متوسط|كام شحنه|كم شحنه|عدد الشحنات|كم عدد|احصائيات)/.test(nq)
  ) {
    return {
      reply: buildDailySummaryReply(activeLabel, activeRows, activeMode),
      suggestions: ["تقرير المناديب", "تقرير الراسلين", "أعلى 10 شحنات", "الشحنات بدون مندوب"],
      nextMemory,
      sourceLabel,
    };
  }

  // 17. Fuzzy full-text search across customer names, products, addresses, reasons, notes
  const stopWords = new Set([
    "عايز", "اريد", "أريد", "ممكن", "قولي", "قول", "اعرف", "معرفة", "هات", "اعرض",
    "ابحث", "بحث", "عن", "في", "من", "الي", "إلى", "على", "مع", "كام", "كم", "ايه",
    "إيه", "هو", "هي", "هل", "ال", "شحنة", "شحنه", "شحنات", "عميل", "اسم", "لو",
    "سمحت", "يا", "بس", "فين", "مين", "ليه", "كل", "جديد",
  ]);
  const tokens = nq
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length > 0) {
    const matched = activeRows.filter((r) => {
      const hay = safeNorm(
        `${r.customerName} ${r.code} ${r.phone} ${r.altPhone} ${r.address} ${r.zone} ${r.product} ${r.sender} ${r.rep} ${r.status} ${r.statusReason} ${r.notes || ""}`
      );
      return tokens.every((t) => hay.includes(t));
    });

    if (matched.length > 0) {
      if (matched.length <= 5) {
        return {
          reply: [
            `نتائج البحث داخل **${activeLabel}** (**${fmtNum(matched.length)}** شحنة):`,
            "",
            ...matched.map((r, i) => formatShipmentCard(r, i + 1)),
          ].join("\n\n"),
          suggestions: ["ملخص اليومية الكامل", "تقرير المناديب"],
          nextMemory,
          sourceLabel,
        };
      }
      return {
        reply: [
          `تم العثور على **${fmtNum(matched.length)}** شحنة مطابقة لـ **${tokens.join(" ")}** داخل **${activeLabel}**:`,
          "",
          formatShipmentsTable(matched, 15),
        ].join("\n"),
        suggestions: ["ملخص اليومية الكامل", "تقرير المناديب"],
        nextMemory,
        sourceLabel,
      };
    }

    // Check knowledge base even without "ازاي"
    for (const item of APP_KNOWLEDGE_BASE) {
      if (item.keywords.some((kw) => nq.includes(safeNorm(kw)))) {
        return {
          reply: `### ${item.title}\n${item.answer}`,
          suggestions: item.suggestions,
          nextMemory,
          sourceLabel: "دليل النظام المحلي",
        };
      }
    }
  }

  // Fallback with helpful guidance (no hallucinations!)
  return {
    reply: [
      `لم أجد نتيجة مطابقة تماماً لسؤالك **«${question}»** داخل **${activeLabel}**.`,
      "",
      "يمكنك سؤالي مباشرة عن أي من هذه البيانات بدقة فورية:",
      "- **كود شحنة** أو **4 أرقام من رقم هاتف** أو **اسم عميل**",
      "- **تقرير المندوب / الراسل / المنطقة** أو **قائمة اليوميات**",
      "- **حالات الشحنات** (تم، مؤجل، إلغاء، بدون مندوب، بدون هاتف، مكرر)",
      "- **الأسعار والعمولات** أو **آخر التعديلات** أو **حساب رقمي** مثل `15% من 2500`",
    ].join("\n"),
    suggestions: [
      "ملخص اليومية الكامل",
      "تقرير المناديب",
      "قائمة اليوميات",
      "ماذا تستطيع أن تفعل؟",
    ],
    nextMemory,
    sourceLabel,
  };
}
