import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { motion } from "motion/react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Layers,
  QrCode,
  Search,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import {
  HeaderPreviewRow,
  SheetMetadata,
  extractHeaderPreviewRows,
  parseWorksheetToInvoices,
} from "../../utils/excelImport";
import { InvoiceRow } from "../../types";
import { formatDefaultDailyName } from "../../utils/helpers";

export interface UnifiedImportConfirmPayload {
  sheetName: string;
  headerRowIndex: number;
  parsedInvoices: InvoiceRow[];
  dailyName: string;
  autoGenerateMissingCodes: boolean;
}

interface UnifiedImportModalProps {
  isOpen: boolean;
  workbook: XLSX.WorkBook | null;
  fileName: string;
  sheets: SheetMetadata[];
  onConfirm: (payload: UnifiedImportConfirmPayload) => void;
  onCancel: () => void;
}

export const UnifiedImportModal: React.FC<UnifiedImportModalProps> = ({
  isOpen,
  workbook,
  fileName,
  sheets,
  onConfirm,
  onCancel,
}) => {
  const defaultSheet = useMemo(() => {
    if (sheets.length === 0) return "";
    const sheet1 = sheets.find(
      (s) => s.name.toLowerCase() === "sheet1" && !s.isEmpty
    );
    if (sheet1) return sheet1.name;
    const firstNonEmpty = sheets.find((s) => !s.isEmpty);
    return firstNonEmpty ? firstNonEmpty.name : sheets[0].name;
  }, [sheets]);

  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [sheetSearch, setSheetSearch] = useState<string>("");
  const [headerRows, setHeaderRows] = useState<HeaderPreviewRow[]>([]);
  const [selectedHeaderRow, setSelectedHeaderRow] = useState<number>(0);
  const [dailyName, setDailyName] = useState<string>("");
  const [autoGenerateCodes, setAutoGenerateCodes] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize state whenever a new workbook is opened
  useEffect(() => {
    if (!isOpen || !workbook) return;
    setSelectedSheet(defaultSheet);
    setSheetSearch("");
    setDailyName(formatDefaultDailyName());
    setAutoGenerateCodes(true);
    setErrorMsg(null);
  }, [isOpen, workbook, defaultSheet]);

  // Extract header preview rows when sheet changes
  useEffect(() => {
    if (!isOpen || !workbook || !selectedSheet) {
      setHeaderRows([]);
      setSelectedHeaderRow(0);
      return;
    }
    try {
      const { rows, recommendedRowIndex } = extractHeaderPreviewRows(
        workbook,
        selectedSheet,
        20
      );
      setHeaderRows(rows);
      setSelectedHeaderRow(recommendedRowIndex);
      setErrorMsg(null);
    } catch (err: any) {
      setHeaderRows([]);
      setSelectedHeaderRow(0);
      setErrorMsg("تعذر قراءة صفوف الورقة المحددة: " + (err?.message || err));
    }
  }, [isOpen, workbook, selectedSheet]);

  // Live-parse the selected sheet + header row to detect total rows and missing codes
  const parsePreview = useMemo<{
    invoices: InvoiceRow[];
    missingCount: number;
    parseError: string | null;
  }>(() => {
    if (!isOpen || !workbook || !selectedSheet) {
      return { invoices: [], missingCount: 0, parseError: null };
    }
    const rowMeta = headerRows.find((r) => r.rowIndex === selectedHeaderRow);
    if (rowMeta?.beyondSheetEnd) {
      return { invoices: [], missingCount: 0, parseError: null };
    }
    try {
      const parsed = parseWorksheetToInvoices(
        workbook,
        selectedSheet,
        selectedHeaderRow
      );
      const missingCount = parsed.filter(
        (row) => !row.code || !row.code.trim()
      ).length;
      return { invoices: parsed, missingCount, parseError: null };
    } catch (err: any) {
      return {
        invoices: [],
        missingCount: 0,
        parseError: err?.message || "تعذر تحليل بيانات الورقة.",
      };
    }
  }, [isOpen, workbook, selectedSheet, selectedHeaderRow, headerRows]);

  const filteredSheets = useMemo(() => {
    const q = sheetSearch.trim().toLowerCase();
    if (!q) return sheets;
    return sheets.filter((s) => s.name.toLowerCase().includes(q));
  }, [sheets, sheetSearch]);

  const activeHeaderRow = headerRows.find(
    (r) => r.rowIndex === selectedHeaderRow
  );
  const validHeader = Boolean(activeHeaderRow && !activeHeaderRow.beyondSheetEnd);
  const requiresCodeApproval = parsePreview.missingCount > 0;
  const canConfirm =
    Boolean(selectedSheet) &&
    validHeader &&
    !parsePreview.parseError &&
    dailyName.trim().length > 0 &&
    (!requiresCodeApproval || autoGenerateCodes);

  const handleSubmit = () => {
    if (!selectedSheet) {
      setErrorMsg("يرجى اختيار ورقة العمل أولاً.");
      return;
    }
    if (!validHeader) {
      setErrorMsg("يرجى اختيار صف رأس جدول صالح.");
      return;
    }
    if (parsePreview.parseError) {
      setErrorMsg(parsePreview.parseError);
      return;
    }
    if (requiresCodeApproval && !autoGenerateCodes) {
      setErrorMsg("يرجى الموافقة على توليد الأكواد الفريدة للشحنات بدون أكواد للمتابعة.");
      return;
    }
    if (!dailyName.trim()) {
      setErrorMsg("يرجى إدخال اسم اليومية أولاً للمتابعة.");
      return;
    }

    setErrorMsg(null);
    onConfirm({
      sheetName: selectedSheet,
      headerRowIndex: selectedHeaderRow,
      parsedInvoices: parsePreview.invoices,
      dailyName: dailyName.trim(),
      autoGenerateMissingCodes: autoGenerateCodes,
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      } else if (e.key === "Enter") {
        const target = e.target as HTMLElement | null;
        if (target && target.tagName === "SELECT") return;
        if (canConfirm) {
          handleSubmit();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (!isOpen || !workbook) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[110] flex items-center justify-center p-3 sm:p-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.14 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
        dir="rtl"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base leading-tight">
                إعداد استيراد ملف الإكسل
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                <span className="truncate font-semibold" title={fileName}>
                  {fileName || "ملف إكسل"}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">
                  {sheets.length} {sheets.length === 1 ? "ورقة" : "أوراق"}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0 text-blue-600 dark:text-blue-400 font-bold">
                  {parsePreview.invoices.length.toLocaleString("en-US")} شحنة
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="اغلاق"
            title="اغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {errorMsg && (
            <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Section 1: Worksheet Selection */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                    1. اختيار ورقة العمل
                  </h4>
                </div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  {sheets.length}
                </span>
              </div>

              {sheets.length > 5 && (
                <div className="relative">
                  <input
                    type="text"
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    placeholder="ابحث عن اسم ورقة العمل..."
                    className="w-full pr-8 pl-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-white font-medium"
                  />
                  <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              )}

              <div className="space-y-1.5 max-h-56 lg:max-h-72 overflow-y-auto pl-0.5">
                {filteredSheets.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    لا توجد أوراق مطابقة للبحث.
                  </div>
                ) : (
                  filteredSheets.map((sheet) => {
                    const isSelected = selectedSheet === sheet.name;
                    return (
                      <button
                        key={sheet.name}
                        type="button"
                        onClick={() => setSelectedSheet(sheet.name)}
                        className={`w-full text-right px-3 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:bg-slate-100/70 dark:hover:bg-slate-800/60"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                              isSelected
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {String(sheet.index).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {sheet.name}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {sheet.isEmpty
                                ? "ورقة فارغة"
                                : `${sheet.rowCount.toLocaleString("en-US")} صف · ${sheet.columnCount} عمود`}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                            isSelected
                              ? "bg-blue-600 border-blue-600 text-white"
                              : "border-slate-300 dark:border-slate-700"
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Header Row + Missing Codes + Daily Name */}
            <div className="lg:col-span-7 flex flex-col gap-3.5">
              {/* Section 2: Header Row Selection */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Table2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <label
                      htmlFor="unified-header-row-select"
                      className="text-xs font-black text-slate-800 dark:text-slate-100"
                    >
                      2. اختيار صف رأس الجدول
                    </label>
                  </div>
                  {activeHeaderRow && !activeHeaderRow.beyondSheetEnd && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {activeHeaderRow.matchedHeadersCount > 0
                        ? `يطابق ${activeHeaderRow.matchedHeadersCount} عمود`
                        : `${activeHeaderRow.cells.length} خلية`}
                    </span>
                  )}
                </div>

                <div className="relative">
                  <select
                    id="unified-header-row-select"
                    value={selectedHeaderRow}
                    onChange={(e) => setSelectedHeaderRow(Number(e.target.value))}
                    className="w-full appearance-none pl-9 pr-3 py-2.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer tabular-nums"
                  >
                    {headerRows.map((row) => {
                      const preview = row.cells.slice(0, 4).join(" | ");
                      const suffix = row.beyondSheetEnd
                        ? "خارج نطاق الملف"
                        : row.isEmpty
                        ? "صف فارغ"
                        : `${preview}${row.cells.length > 4 ? " ..." : ""}`;
                      const matchLabel =
                        row.matchedHeadersCount > 0
                          ? ` · يطابق ${row.matchedHeadersCount} عمود`
                          : "";
                      return (
                        <option
                          key={row.rowNumber}
                          value={row.rowIndex}
                          disabled={row.beyondSheetEnd}
                        >
                          {`صف ${row.rowNumber} — ${suffix}${matchLabel}`}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
                </div>

                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-3 py-2 min-h-[40px] max-h-20 overflow-y-auto">
                  {activeHeaderRow &&
                  !activeHeaderRow.beyondSheetEnd &&
                  !activeHeaderRow.isEmpty ? (
                    <div className="flex flex-wrap gap-x-1.5 gap-y-1 text-[11px] text-slate-700 dark:text-slate-200 leading-snug">
                      {activeHeaderRow.cells.map((cell, idx) => (
                        <React.Fragment key={`${activeHeaderRow.rowNumber}-${idx}`}>
                          {idx > 0 && (
                            <span
                              className="text-slate-300 dark:text-slate-700"
                              aria-hidden="true"
                            >
                              |
                            </span>
                          )}
                          <span className="font-semibold break-words">{cell}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      {activeHeaderRow?.beyondSheetEnd
                        ? "هذا الصف خارج نطاق بيانات الورقة المحددة."
                        : "لا توجد خلايا نصية في هذا الصف."}
                    </p>
                  )}
                </div>
              </div>

              {/* Section 3: Missing Codes Detection */}
              {parsePreview.parseError ? (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 p-3.5 text-xs text-rose-700 dark:text-rose-300 font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{parsePreview.parseError}</span>
                </div>
              ) : parsePreview.missingCount > 0 ? (
                <div className="rounded-2xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/25 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <h4 className="text-xs font-black text-amber-900 dark:text-amber-200">
                        3. رصد شحنات بدون أكواد
                      </h4>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 text-[11px] font-mono font-black tabular-nums">
                      {parsePreview.missingCount.toLocaleString("en-US")} شحنة
                    </span>
                  </div>

                  <p className="text-[11px] text-amber-900/85 dark:text-amber-200/85 leading-relaxed">
                    تم اكتشاف{" "}
                    <strong className="font-mono">
                      {parsePreview.missingCount.toLocaleString("en-US")}
                    </strong>{" "}
                    شحنة بدون كود فريد من إجمالي{" "}
                    <strong className="font-mono">
                      {parsePreview.invoices.length.toLocaleString("en-US")}
                    </strong>{" "}
                    شحنة. يلزم توليد أكواد تلقائية لتفادي تداخل البيانات.
                  </p>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={autoGenerateCodes}
                      onChange={(e) => setAutoGenerateCodes(e.target.checked)}
                      className="w-4 h-4 rounded accent-amber-600 cursor-pointer shrink-0"
                    />
                    <span className="text-xs font-bold text-amber-950 dark:text-amber-100 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>الموافقة على توليد أكواد فريدة تلقائياً للشحنات الناقصة</span>
                    </span>
                  </label>
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/20 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-black">
                      3. رصد الأكواد: جميع الشحنات تحتوي على أكواد
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {parsePreview.invoices.length.toLocaleString("en-US")}
                  </span>
                </div>
              )}

              {/* Section 4: Daily Name */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-2">
                <label
                  htmlFor="unified-daily-name-input"
                  className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100"
                >
                  <FileSpreadsheet className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>4. تحديد اسم اليومية للملف</span>
                </label>
                <input
                  id="unified-daily-name-input"
                  type="text"
                  dir="rtl"
                  value={dailyName}
                  onChange={(e) => {
                    setDailyName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="مثال: الثلاثاء 22-12-2026"
                  className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white font-bold placeholder:text-slate-400 outline-none"
                />
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  سيتم تطبيق اسم اليومية على جميع شحنات الملف في عمود <strong>"اليومية"</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            {selectedSheet && (
              <span>
                الورقة: <strong className="text-slate-700 dark:text-slate-200">{selectedSheet}</strong>
                {" · "}
                صف العناوين: <strong className="text-slate-700 dark:text-slate-200">{selectedHeaderRow + 1}</strong>
                {parsePreview.missingCount > 0 && (
                  <>
                    {" · "}
                    <strong className="text-amber-600 dark:text-amber-400">
                      بدون أكواد: {parsePreview.missingCount.toLocaleString("en-US")}
                    </strong>
                  </>
                )}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black shadow-lg shadow-blue-500/15 cursor-pointer transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 tabular-nums"
          >
            <Check className="w-4 h-4" />
            <span>
              {parsePreview.missingCount > 0
                ? `توليد الأكواد واستيراد (${parsePreview.invoices.length.toLocaleString("en-US")})`
                : `استيراد الملف (${parsePreview.invoices.length.toLocaleString("en-US")})`}
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
