import { InvoiceRow } from "../types";

export interface PdfColumnDef {
  key: string;
  label: string;
}

export interface PdfExportOptions {
  rows: InvoiceRow[];
  columns: PdfColumnDef[];
  title?: string;
  subtitle?: string;
}

const LTR_MONO_KEYS = new Set(["phone", "altPhone", "code", "date"]);
const NUMERIC_SUM_KEYS = new Set(["amount", "adjustedPrice", "shipping", "net", "repCommission"]);

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseLooseNum(val: unknown): number {
  const cleaned = String(val ?? "")
    .replace(/[^\d.-]/g, "")
    .trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function formatNum(val: number): string {
  return val.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function buildStatusBadgeClass(status: string): string {
  const s = status.trim();
  if (s === "تم") return "st-done";
  if (s === "الغاء" || s === "إلغاء") return "st-cancel";
  if (s === "شحن") return "st-ship";
  if (s === "مؤجل") return "st-post";
  if (s === "تعديل سعر") return "st-price";
  if (s === "قيد التوصيل") return "st-prog";
  if (s === "معلق") return "st-hold";
  return "";
}

/**
 * Generates a crisp RTL Arabic PDF report via a hidden print iframe
 * (uses native browser HarfBuzz shaping so Arabic letters connect properly,
 * repeats styled table headers on every page, and avoids popup blockers).
 */
export async function exportShipmentsToPdf({
  rows,
  columns,
  title = "تقرير الشحنات الظاهرة",
  subtitle = "",
}: PdfExportOptions): Promise<void> {
  if (rows.length === 0 || columns.length === 0) return;

  const now = new Date();
  const exportDate = now.toLocaleDateString("en-GB");
  const exportTime = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  let totalAmount = 0;
  let totalPaid = 0;
  let totalShipping = 0;
  for (const r of rows) {
    totalAmount += parseLooseNum(r.amount);
    totalPaid += parseLooseNum(r.adjustedPrice);
    totalShipping += parseLooseNum(r.shipping);
  }

  const headerCells = [
    `<th class="idx-col">#</th>`,
    ...columns.map((c) => `<th>${escapeHtml(c.label)}</th>`),
  ].join("");

  const bodyRows = rows
    .map((r, idx) => {
      const tds = columns
        .map((c) => {
          const rawVal = String((r as Record<string, any>)[c.key] ?? "").trim();
          if (c.key === "status" && rawVal) {
            const cls = buildStatusBadgeClass(rawVal);
            return `<td class="status-cell"><span class="st-badge ${cls}">${escapeHtml(rawVal)}</span></td>`;
          }
          if (LTR_MONO_KEYS.has(c.key)) {
            return `<td class="mono ltr">${escapeHtml(rawVal || "-")}</td>`;
          }
          if (NUMERIC_SUM_KEYS.has(c.key)) {
            return `<td class="mono num">${escapeHtml(rawVal || "-")}</td>`;
          }
          return `<td>${escapeHtml(rawVal || "-")}</td>`;
        })
        .join("");

      return `<tr><td class="idx-col mono">${idx + 1}</td>${tds}</tr>`;
    })
    .join("");

  const safeDocTitle = escapeHtml(
    subtitle ? `${title} - ${subtitle}` : `${title} - ${exportDate}`
  );

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${safeDocTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Noto+Kufi+Arabic:wght@600;700;800&family=Tajawal:wght@400;500;700;800&display=swap');

    @page {
      size: A4 landscape;
      margin: 10mm 8mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
      direction: rtl;
      font-size: 9.5px;
      line-height: 1.35;
    }

    .report-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 14px;
      margin-bottom: 10px;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-right: 5px solid #1d4ed8;
    }

    .brand-block h1 {
      margin: 0;
      font-family: 'Noto Kufi Arabic', 'Tajawal', sans-serif;
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
    }

    .brand-block p {
      margin: 2px 0 0;
      font-size: 10px;
      color: #475569;
      font-weight: 700;
    }

    .meta-block {
      text-align: left;
      font-size: 9.5px;
      color: #334155;
      font-weight: 600;
      white-space: nowrap;
    }

    .kpi-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 10px;
    }

    .kpi {
      flex: 1 1 120px;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .kpi-label {
      font-size: 9.5px;
      font-weight: 700;
      color: #475569;
    }

    .kpi-val {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: #0f172a;
      font-variant-numeric: tabular-nums;
    }

    .kpi.accent {
      background: #eff6ff;
      border-color: #bfdbfe;
    }

    .kpi.accent .kpi-val {
      color: #1d4ed8;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: auto;
      font-size: 8.5px;
    }

    thead {
      display: table-header-group;
    }

    tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    th {
      background: #1d4ed8;
      color: #ffffff;
      font-family: 'Noto Kufi Arabic', 'Tajawal', sans-serif;
      font-weight: 700;
      font-size: 8.5px;
      padding: 6px 5px;
      border: 1px solid #1e40af;
      text-align: center;
      white-space: nowrap;
    }

    td {
      padding: 4px 5px;
      border: 1px solid #cbd5e1;
      text-align: right;
      vertical-align: middle;
      color: #0f172a;
      word-break: break-word;
    }

    tbody tr:nth-child(even) td {
      background: #f8fafc;
    }

    .idx-col {
      width: 28px;
      text-align: center;
      color: #64748b;
      font-weight: 700;
    }

    .mono {
      font-family: 'JetBrains Mono', monospace;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .ltr {
      direction: ltr;
      text-align: center;
    }

    .num {
      text-align: center;
      font-weight: 700;
    }

    .status-cell {
      text-align: center;
      white-space: nowrap;
    }

    .st-badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 999px;
      font-size: 8px;
      font-weight: 700;
      background: #e2e8f0;
      color: #334155;
    }
    .st-done { background: #dcfce7; color: #166534; }
    .st-cancel { background: #ffe4e6; color: #9f1239; }
    .st-ship { background: #cffafe; color: #155e75; }
    .st-post { background: #f3e8ff; color: #6b21a8; }
    .st-price { background: #fef3c7; color: #92400e; }
    .st-prog { background: #e0e7ff; color: #3730a3; }
    .st-hold { background: #fef9c3; color: #854d0e; }

    .report-footer {
      margin-top: 8px;
      font-size: 8.5px;
      color: #64748b;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="report-header">
    <div class="brand-block">
      <h1>سيستم لايت شبينج — ${escapeHtml(title)}</h1>
      <p>${escapeHtml(subtitle || "الشحنات الظاهرة حسب الفلتر الحالي")}</p>
    </div>
    <div class="meta-block">
      <div>تاريخ التصدير: <span class="mono" dir="ltr">${exportDate}</span></div>
      <div>الوقت: <span class="mono" dir="ltr">${exportTime}</span></div>
    </div>
  </div>

  <div class="kpi-row">
    <div class="kpi accent">
      <span class="kpi-label">عدد الشحنات</span>
      <span class="kpi-val">${formatNum(rows.length)}</span>
    </div>
    <div class="kpi">
      <span class="kpi-label">إجمالي المبلغ</span>
      <span class="kpi-val">${formatNum(totalAmount)}</span>
    </div>
    <div class="kpi">
      <span class="kpi-label">إجمالي المدفوع</span>
      <span class="kpi-val">${formatNum(totalPaid)}</span>
    </div>
    <div class="kpi">
      <span class="kpi-label">إجمالي الشحن</span>
      <span class="kpi-val">${formatNum(totalShipping)}</span>
    </div>
  </div>

  <table>
    <thead>
      <tr>${headerCells}</tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>

  <div class="report-footer">
    تم إنشاء التقرير بواسطة سيستم لايت شبينج • إجمالي الصفوف: ${formatNum(rows.length)}
  </div>
</body>
</html>`;

  // Use a hidden iframe so popup blockers and iframes never block PDF generation
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  const iframeWin = iframe.contentWindow;
  if (!iframeDoc || !iframeWin) {
    document.body.removeChild(iframe);
    throw new Error("تعذر تجهيز نافذة تصدير الـ PDF.");
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  iframeWin.addEventListener("afterprint", cleanup, { once: true });

  // Wait briefly for Arabic web fonts to load before triggering print-to-PDF
  await Promise.race([
    (iframeDoc as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready ||
      Promise.resolve(),
    new Promise((resolve) => window.setTimeout(resolve, 1800)),
  ]);

  iframeWin.focus();
  iframeWin.print();

  // Safety cleanup in case browser doesn't emit afterprint
  window.setTimeout(cleanup, 60000);
}
