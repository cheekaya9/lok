import { UI_MODAL_BACKDROP, UI_MODAL_SHELL } from "../ui/surfaceStyles";
import { ModalHeader } from "../ui/ModalShell";
import { RefreshCw, User, ChevronDown, X, Loader2, AlertCircle, Hash, Phone, Columns, Plus, Check } from "lucide-react";
import { DailyFilterBar } from "../filters/DailyFilterBar";
import { MIN_BULK_PHONE_DIGITS, BULK_MODAL_INITIAL_VISIBLE_ROWS } from "../../constants/tableConfig";
import { getUnifiedStatus, getEffectivePaidAmount, formatCurrency } from "../../utils/helpers";
import { AnimatePresence, motion } from "motion/react";
import { RepAccountDropdown } from "../ui/RepAccountDropdown";
import { StatusDropdown } from "../ui/StatusDropdown";
import { ColumnValueControl, type ColumnOption } from "../ui/ColumnValueControl";
import React from "react";
import type { useBulkUpdate } from "../../hooks/useBulkUpdate";
import { renderHighlightedPhoneFast } from "../../utils/renderHighlightedPhone";
import { ColumnConfig } from "../../types";
import { UserAccountRow } from "../../utils/accountsApi";
import { DailySummaries } from "../../utils/invoicesApi";

export interface BulkUpdateModalProps {
  bulk: ReturnType<typeof useBulkUpdate>;
  setIsBulkUpdateModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  dailySummaries: DailySummaries;
  isSummariesLoading: boolean;
  colConfigs: ColumnConfig[];
  dbRepAccounts: UserAccountRow[];
  isLoadingDbRepAccounts: boolean;
  dbRepAccountsError: string;
  loadDbRepAccounts: () => void | Promise<void>;
  canCreateRepAccount: boolean;
  setCreateRepModalTarget: React.Dispatch<React.SetStateAction<{
    target: "main" | "modal" | "qr";
    initialName: string;
  } | null>>;
  editableColumnOptions: ColumnOption[];
  openBulkConfirmPreview: (target: "main" | "modal" | "qr", rawRepName: string, rawStatusName: string, rawCustomCol?: string, rawCustomVal?: string) => void;
}

export function BulkUpdateModal({
  bulk,
  setIsBulkUpdateModalOpen,
  dailySummaries,
  isSummariesLoading,
  colConfigs,
  dbRepAccounts,
  isLoadingDbRepAccounts,
  dbRepAccountsError,
  loadDbRepAccounts,
  canCreateRepAccount,
  setCreateRepModalTarget,
  editableColumnOptions,
  openBulkConfirmPreview,
}: BulkUpdateModalProps) {
  const {
    clearBulkUpdateSearch,
    bulkDailyMode,
    bulkSelectedDailies,
    setBulkDailyMode,
    setBulkRepFilter,
    setBulkDailiesError,
    setBulkSelectedDailies,
    bulkRepFilter,
    isBulkDailiesLoading,
    bulkSourceInvoices,
    bulkAvailableReps,
    bulkDailiesError,
    setBulkUpdateMode,
    setBulkUpdateSearchField,
    bulkUpdateMode,
    bulkPhoneInputRef,
    bulkUpdateSearchField,
    bulkPhoneCurrentInput,
    setBulkPhoneCurrentInput,
    bulkPhoneInputHint,
    setBulkPhoneInputHint,
    addBulkPhoneSearchTerms,
    bulkPhoneSearchTerms,
    setBulkPhoneSearchTerms,
    bulkPhoneCurrentDigitsCount,
    bulkUpdateParsedValues,
    bulkUpdateMatchedInvoices,
    bulkUpdateInputText,
    setBulkUpdateInputText,
    bulkUpdateActiveField,
    bulkModalSelectedIds,
    setBulkModalSelectedIds,
    bulkUpdateVisibleInvoices,
    bulkPhoneHighlightTerms,
    setBulkModalVisibleLimit,
    bulkModalSelectedRepInput,
    bulkModalSelectedStatusInput,
    bulkModalCustomCol,
    bulkModalCustomVal,
    setBulkModalSelectedRepInput,
    setBulkModalSelectedStatusInput,
    setBulkModalCustomCol,
    setBulkModalCustomVal,
  } = bulk;

  return (
    <div className={`${UI_MODAL_BACKDROP} z-50`}>
      <div className={`${UI_MODAL_SHELL} max-w-5xl h-[85vh]`}>
        <ModalHeader
          icon={<RefreshCw className="w-4 h-4 animate-spin-slow" />}
          iconBoxClassName="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400"
          title="شاشة التحديث الجماعي للشحنات"
          subtitle="اختر اليوميات وحدد الشحنات للتحديث الجماعي"
          onClose={() => {
            setIsBulkUpdateModalOpen(false);
            clearBulkUpdateSearch();
          }}
        />
    
        {/* Content Container (Top Controls, Bottom Full-Width Table) */}
        <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-4 h-full">
          {/* Daily Scope Bar (Active/Archived + Multi-Daily Picker + Rep Filter) using existing DailyFilterBar design */}
          <div className="relative z-30 shrink-0 max-w-4xl mx-auto w-full space-y-2">
            <DailyFilterBar
              mode={bulkDailyMode}
              summaries={dailySummaries}
              selectedDailies={bulkSelectedDailies}
              isLoadingSummaries={isSummariesLoading}
              onModeChange={(nextMode) => {
                setBulkDailyMode(nextMode);
                setBulkRepFilter("");
                setBulkDailiesError("");
                if (nextMode === "active" && dailySummaries.active.length > 0) {
                  setBulkSelectedDailies([dailySummaries.active[0].daily]);
                } else {
                  setBulkSelectedDailies([]);
                }
              }}
              onApplyDailies={(nextDailies) => {
                const cleaned = Array.from(
                  new Set(nextDailies.map((d) => d.trim()).filter(Boolean))
                );
                setBulkSelectedDailies(cleaned);
              }}
              middle={
                <div className="flex items-center gap-2 w-full min-w-[180px]">
                  <div className="relative flex-1 min-w-[170px]">
                    <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                    <select
                      aria-label="تصفية حسب المندوب"
                      value={bulkRepFilter}
                      onChange={(e) => setBulkRepFilter(e.target.value)}
                      disabled={bulkSelectedDailies.length === 0 || isBulkDailiesLoading}
                      className={`w-full appearance-none pr-8 pl-7 py-1.5 text-xs font-extrabold rounded-lg border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/25 disabled:opacity-50 ${
                        bulkRepFilter
                          ? "bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200"
                          : "bg-slate-50 dark:bg-slate-950/60 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                      }`}
                      dir="rtl"
                    >
                      <option value="">
                        كل المناديب ({bulkSourceInvoices.length.toLocaleString("en-US")})
                      </option>
                      {bulkAvailableReps.withoutRepCount > 0 && (
                        <option value="__EMPTY__">
                          بدون مندوب ({bulkAvailableReps.withoutRepCount.toLocaleString("en-US")})
                        </option>
                      )}
                      {bulkAvailableReps.items.map((item) => (
                        <option key={item.name} value={item.name}>
                          {item.name} ({item.count.toLocaleString("en-US")})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute left-2 top-1/2 -translate-y-1/2" />
                  </div>
                  {bulkRepFilter && (
                    <button
                      type="button"
                      onClick={() => setBulkRepFilter("")}
                      className="p-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer shrink-0"
                      title="إعادة إلى كل المناديب"
                      aria-label="إعادة إلى كل المناديب"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              }
              actions={
                isBulkDailiesLoading ? (
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>جاري التحميل...</span>
                  </div>
                ) : undefined
              }
            />
    
            {bulkDailiesError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bulkDailiesError}</span>
              </div>
            )}
          </div>
    
          {/* Top Row: Mode Switcher + Search Area */}
          <div className="bg-slate-50/55 dark:bg-slate-950/20 p-4 border border-slate-150 dark:border-slate-805 rounded-xl shrink-0 max-w-4xl mx-auto w-full">
            {/* Mode Tabs: Shipment Code vs Phone / Alt Phone vs Other Column */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <button
                type="button"
                onClick={() => {
                  setBulkUpdateMode("code");
                  setBulkUpdateSearchField("code");
                }}
                className={`flex-1 min-w-[140px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  bulkUpdateMode === "code"
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30"
                }`}
              >
                <Hash className="w-3.5 h-3.5 shrink-0" />
                <span>حسب كود الشحنة</span>
              </button>
    
              <button
                type="button"
                onClick={() => {
                  setBulkUpdateMode("phone_any");
                  setTimeout(() => bulkPhoneInputRef.current?.focus(), 20);
                }}
                className={`flex-1 min-w-[165px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  bulkUpdateMode === "phone_any"
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-300 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30"
                }`}
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>حسب الهاتف / هاتف بديل</span>
              </button>
    
              <button
                type="button"
                onClick={() => {
                  setBulkUpdateMode("other");
                  if (bulkUpdateSearchField === "code") {
                    setBulkUpdateSearchField("customerName");
                  }
                }}
                className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  bulkUpdateMode === "other"
                    ? "bg-slate-800 dark:bg-slate-200 border-slate-800 dark:border-slate-200 text-white dark:text-slate-900 shadow-sm"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400"
                }`}
              >
                <Columns className="w-3.5 h-3.5 shrink-0" />
                <span>عمود آخر</span>
              </button>
            </div>
    
            {/* Mode Content */}
            {bulkUpdateMode === "phone_any" ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-emerald-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      ref={bulkPhoneInputRef}
                      type="text"
                      value={bulkPhoneCurrentInput}
                      onChange={(e) => {
                        setBulkPhoneCurrentInput(e.target.value);
                        if (bulkPhoneInputHint) setBulkPhoneInputHint("");
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData("text");
                        if (/[\n,\s\t]/.test(pasted)) {
                          e.preventDefault();
                          if (addBulkPhoneSearchTerms(pasted)) {
                            setBulkPhoneCurrentInput("");
                          }
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (bulkPhoneCurrentInput.trim()) {
                            if (addBulkPhoneSearchTerms(bulkPhoneCurrentInput)) {
                              setBulkPhoneCurrentInput("");
                            }
                          }
                        } else if (
                          e.key === "Backspace" &&
                          !bulkPhoneCurrentInput &&
                          bulkPhoneSearchTerms.length > 0
                        ) {
                          setBulkPhoneSearchTerms((prev) => prev.slice(0, -1));
                        }
                      }}
                      placeholder="اكتب 4 أرقام على الأقل من الهاتف أو البديل ثم Enter..."
                      dir="ltr"
                      className="w-full pr-9 pl-3 py-2.5 text-xs font-mono font-bold bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 border border-emerald-300 dark:border-emerald-700/80 rounded-xl placeholder:text-right placeholder:font-sans placeholder:font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (bulkPhoneCurrentInput.trim()) {
                        if (addBulkPhoneSearchTerms(bulkPhoneCurrentInput)) {
                          setBulkPhoneCurrentInput("");
                        }
                      }
                      bulkPhoneInputRef.current?.focus();
                    }}
                    disabled={bulkPhoneCurrentDigitsCount < MIN_BULK_PHONE_DIGITS}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-black flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    title="إضافة الرقم للبحث عن رقم آخر"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة</span>
                  </button>
                </div>
    
                {bulkPhoneInputHint ? (
                  <p className="text-[10.5px] font-bold text-amber-700 dark:text-amber-400">
                    {bulkPhoneInputHint}
                  </p>
                ) : bulkPhoneCurrentDigitsCount > 0 &&
                  bulkPhoneCurrentDigitsCount < MIN_BULK_PHONE_DIGITS ? (
                  <p className="text-[10.5px] font-bold text-amber-600 dark:text-amber-400">
                    اكتب {MIN_BULK_PHONE_DIGITS - bulkPhoneCurrentDigitsCount} أرقام أخرى لتظهر النتائج فوراً (الحد الأدنى {MIN_BULK_PHONE_DIGITS} أرقام لتسريع البحث).
                  </p>
                ) : (
                  <p className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                    تظهر النتائج تلقائياً بعد كتابة {MIN_BULK_PHONE_DIGITS} أرقام من الهاتف أو الهاتف البديل. اضغط Enter لإضافة الرقم والبحث عن رقم آخر.
                  </p>
                )}
    
                {bulkPhoneSearchTerms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                    {bulkPhoneSearchTerms.map((term, idx) => (
                      <span
                        key={`${term}-${idx}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-mono font-bold"
                      >
                        <span>{term}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setBulkPhoneSearchTerms((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={`إزالة ${term}`}
                          className="text-emerald-600 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setBulkPhoneSearchTerms([]);
                        setBulkPhoneCurrentInput("");
                        bulkPhoneInputRef.current?.focus();
                      }}
                      className="mr-auto text-[10px] font-black text-rose-600 dark:text-rose-400 hover:underline px-1.5 cursor-pointer"
                    >
                      مسح الكل
                    </button>
                  </div>
                )}
    
                <div className="mt-0.5 flex justify-between text-[10px] text-slate-450 dark:text-slate-500 font-bold font-sans">
                  <span>الأرقام المبحوث عنها: {bulkUpdateParsedValues.length}</span>
                  <span>الشحنات المتطابقة: {bulkUpdateMatchedInvoices.length}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {bulkUpdateMode === "other" && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                    <label
                      htmlFor="bulk-update-column-select"
                      className="text-xs font-extrabold text-slate-700 dark:text-slate-200 shrink-0"
                    >
                      المطابقة حسب العمود:
                    </label>
                    <div className="relative flex-1">
                      <select
                        id="bulk-update-column-select"
                        value={bulkUpdateSearchField}
                        onChange={(e) => setBulkUpdateSearchField(e.target.value)}
                        className="w-full appearance-none pl-8 pr-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition cursor-pointer"
                        dir="rtl"
                      >
                        {colConfigs
                          .filter((col) => col.key !== "quickRep")
                          .map((col) => (
                            <option key={col.key} value={col.key}>
                              {col.key === "m" ? "مُعرّف الشحنة (m)" : col.label}
                            </option>
                          ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                )}
    
                <div className="flex-1 flex flex-col min-h-[90px]">
                  <textarea
                    rows={3}
                    value={bulkUpdateInputText}
                    onChange={(e) => setBulkUpdateInputText(e.target.value)}
                    placeholder={
                      bulkUpdateActiveField === "code"
                        ? "أمثلة الأكواد:\nTR-2342-99\nTR-1192-23\nTR-4475-10"
                        : bulkUpdateActiveField === "m"
                        ? "أمثلة الأرقام:\n1\n2\n3"
                        : `الصق قيم "${
                            colConfigs.find((c) => c.key === bulkUpdateActiveField)?.label ||
                            bulkUpdateActiveField
                          }" (كل قيمة في سطر أو مفصولة بفاصلة)`
                    }
                    className="w-full h-24 p-2.5 text-xs font-mono bg-white border border-slate-200 dark:bg-slate-950 dark:border-slate-800 rounded-xl leading-relaxed text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-505 font-semibold"
                    dir={
                      bulkUpdateActiveField === "code" ||
                      bulkUpdateActiveField === "m" ||
                      bulkUpdateActiveField === "phone" ||
                      bulkUpdateActiveField === "altPhone"
                        ? "ltr"
                        : "rtl"
                    }
                  />
                  <div className="mt-1 flex justify-between text-[10px] text-slate-450 dark:text-slate-500 font-bold font-sans">
                    <span>المدخلات الفريدة المقروءة: {bulkUpdateParsedValues.length}</span>
                    <span>الشحنات المتطابقة: {bulkUpdateMatchedInvoices.length}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
    
          {/* Statistics Cards Row */}
          <div className="grid grid-cols-1 gap-4 max-w-3xl mx-auto w-full shrink-0">
            {/* Shipment Counter Card */}
            <div className="p-4 bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl flex items-center gap-3">
              <div className="p-2.5 bg-indigo-100 dark:bg-indigo-900/40 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Hash className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold block">عداد الشحنات المتطابقة</h4>
                <span className="text-lg font-black text-slate-800 dark:text-white font-mono tabular-nums">
                  {bulkUpdateMatchedInvoices.length.toLocaleString("en-US")}
                </span>
              </div>
            </div>
          </div>
          {/* Bottom Section: Matched Invoices Table (Full-Width) */}
          <div className="flex-1 min-h-[250px] flex flex-col border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950/20 overflow-hidden relative">
            <div className="p-3 bg-slate-100 dark:bg-slate-900 border-b border-slate-150 dark:border-slate-800 flex justify-between items-center shrink-0">
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                جدول الشحنات المتطابقة: ({bulkUpdateMatchedInvoices.length})
              </span>
              {(bulkUpdateMatchedInvoices.length > 0 || bulkPhoneSearchTerms.length > 0 || bulkUpdateInputText.length > 0) && (
                <button
                  type="button"
                  onClick={clearBulkUpdateSearch}
                  className="text-[10px] font-black text-red-650 dark:text-red-400 hover:underline cursor-pointer"
                >
                  مسح الجدول والبيانات
                </button>
              )}
            </div>
    
            <div className="flex-1 overflow-auto p-2 pb-16">
              {isBulkDailiesLoading ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-indigo-600 dark:text-indigo-400">
                  <Loader2 className="w-7 h-7 animate-spin mb-2" />
                  <p className="text-xs font-black">جاري تحميل شحنات اليوميات المحددة...</p>
                </div>
              ) : bulkSelectedDailies.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
                  <AlertCircle className="w-8 h-8 opacity-40 mb-2" />
                  <p className="text-xs font-black">لم يتم اختيار أي يومية.</p>
                  <p className="text-[10px] mt-1 text-slate-400">
                    اختر يومية واحدة أو أكثر من قائمة اليوميات في الأعلى ({bulkDailyMode === "archived" ? "مؤرشفة" : "نشطة"}).
                  </p>
                </div>
              ) : bulkUpdateMatchedInvoices.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
                  <RefreshCw className="w-8 h-8 opacity-20 mb-2 animate-pulse" />
                  <p className="text-xs font-black">الجدول فارغ حالياً.</p>
                  <p className="text-[10px] mt-1 text-slate-400">
                    {bulkUpdateMode === "phone_any"
                      ? bulkPhoneCurrentDigitsCount > 0 &&
                        bulkPhoneCurrentDigitsCount < MIN_BULK_PHONE_DIGITS
                        ? `تم إدخال ${bulkPhoneCurrentDigitsCount} أرقام — اكتب ${MIN_BULK_PHONE_DIGITS - bulkPhoneCurrentDigitsCount} أرقام إضافية لإظهار النتائج بسرعة.`
                        : `اكتب ${MIN_BULK_PHONE_DIGITS} أرقام على الأقل من الهاتف أو الهاتف البديل واضغط Enter لإضافة رقم آخر، أو اختر مندوباً محدداً.`
                      : "قم بلصق قيم العمود المحدد في الأعلى أو اختر مندوباً محدداً لعرض الشحنات هنا."}
                  </p>
                </div>
              ) : (
                <table className="w-full text-right border-collapse text-xs">
                  <thead className="bg-emerald-600 dark:bg-emerald-700 text-white font-bold sticky top-0 border-b border-emerald-500/60 dark:border-emerald-600/60 z-10">
                    <tr>
                      <th
                        onClick={() => {
                          const allSelected = bulkUpdateMatchedInvoices.length > 0 && bulkUpdateMatchedInvoices.every(inv => bulkModalSelectedIds.has(inv._id));
                          if (allSelected) {
                            setBulkModalSelectedIds(new Set());
                          } else {
                            setBulkModalSelectedIds(new Set(bulkUpdateMatchedInvoices.map((inv) => inv._id)));
                          }
                        }}
                        className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-14 cursor-pointer"
                        title="تحديد / إلغاء تحديد الكل"
                      >
                        <input
                          type="checkbox"
                          checked={bulkUpdateMatchedInvoices.length > 0 && bulkUpdateMatchedInvoices.every(inv => bulkModalSelectedIds.has(inv._id))}
                          onChange={() => {
                            const allSelected = bulkUpdateMatchedInvoices.length > 0 && bulkUpdateMatchedInvoices.every(inv => bulkModalSelectedIds.has(inv._id));
                            if (allSelected) {
                              setBulkModalSelectedIds(new Set());
                            } else {
                              setBulkModalSelectedIds(new Set(bulkUpdateMatchedInvoices.map((inv) => inv._id)));
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-5 h-5 rounded-md accent-white cursor-pointer align-middle"
                        />
                      </th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-10">#</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-12">m</th>
                      {bulkSelectedDailies.length > 1 && (
                        <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">اليومية</th>
                      )}
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">اسم العميل</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الزون</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المنتج</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الهاتف</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">هاتف بديل</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المبلغ</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الراسل</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">كود الشحنة</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المندوب</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الحالة</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">سبب الحالة</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المدفوع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40">
                    {bulkUpdateVisibleInvoices.map((inv, rowIdx) => {
                      const paidRaw = String(inv.adjustedPrice ?? "").trim();
                      const unified = getUnifiedStatus(inv.status);
                      const effectivePaid =
                        paidRaw !== ""
                          ? paidRaw
                          : unified === "تم"
                          ? String(getEffectivePaidAmount(inv) || "")
                          : "";
                      return (
                      <tr
                        key={inv._id}
                        className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 font-medium ${
                          bulkModalSelectedIds.has(inv._id) ? "bg-indigo-50/25 dark:bg-indigo-950/20" : ""
                        }`}
                      >
                        <td
                          onClick={() => {
                            setBulkModalSelectedIds((prev) => {
                              const copy = new Set(prev);
                              if (copy.has(inv._id)) {
                                copy.delete(inv._id);
                              } else {
                                copy.add(inv._id);
                              }
                              return copy;
                            });
                          }}
                          className="p-2 text-center w-14 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={bulkModalSelectedIds.has(inv._id)}
                            onChange={() => {
                              setBulkModalSelectedIds((prev) => {
                                const copy = new Set(prev);
                                if (copy.has(inv._id)) {
                                  copy.delete(inv._id);
                                } else {
                                  copy.add(inv._id);
                                }
                                return copy;
                              });
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-5 h-5 rounded-md accent-indigo-600 focus:ring-2 focus:ring-indigo-500/40 cursor-pointer align-middle"
                          />
                        </td>
                        <td className="p-2 text-center text-slate-400 dark:text-slate-500 font-mono font-bold tabular-nums">
                          {rowIdx + 1}
                        </td>
                        <td className="p-2 text-center text-slate-500 font-mono font-bold tabular-nums">{inv.m}</td>
                        {bulkSelectedDailies.length > 1 && (
                          <td className="p-2 whitespace-nowrap">
                            <span
                              className={`px-1.5 py-0.5 rounded-lg text-[11px] font-bold ${
                                bulkDailyMode === "archived"
                                  ? "bg-red-50 dark:bg-red-950/35 text-red-700 dark:text-red-300"
                                  : "bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300"
                              }`}
                            >
                              {inv.daily || "-"}
                            </span>
                          </td>
                        )}
                        <td className="p-2 font-bold max-w-[140px] truncate" title={inv.customerName}>
                          {inv.customerName || "-"}
                        </td>
                        <td className="p-2 max-w-[120px] truncate text-slate-700 dark:text-slate-200" title={inv.zone}>
                          {inv.zone || <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-2 max-w-[140px] truncate text-slate-700 dark:text-slate-200" title={inv.product}>
                          {inv.product || <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                          {bulkUpdateMode === "phone_any"
                            ? renderHighlightedPhoneFast(inv.phone, bulkPhoneHighlightTerms)
                            : inv.phone || <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                          {bulkUpdateMode === "phone_any"
                            ? renderHighlightedPhoneFast(inv.altPhone, bulkPhoneHighlightTerms)
                            : inv.altPhone || <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap tabular-nums">
                          {inv.amount ? formatCurrency(inv.amount) : <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-2 max-w-[120px] truncate font-semibold text-blue-700 dark:text-blue-300" title={inv.sender}>
                          {inv.sender || <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {inv.code || "-"}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          {inv.rep ? (
                            <span className="px-1.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                              {inv.rep}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">-</span>
                          )}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          {(() => {
                            const badgeClass =
                              unified === "تم" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-450" :
                              unified === "تعديل سعر" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-450" :
                              unified === "شحن" ? "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/30 dark:text-cyan-455" :
                              unified === "الغاء" ? "bg-rose-100 text-rose-800 dark:bg-rose-950/30 dark:text-rose-455" :
                              unified === "مؤجل" ? "bg-purple-100 text-purple-800 dark:bg-purple-950/30 dark:text-purple-450" :
                              unified === "قيد التوصيل" ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-455" :
                              "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
                            return (
                              <span className={`px-1.5 py-0.5 rounded-lg text-[11px] font-black ${badgeClass}`}>
                                {unified || inv.status || "غير محدد"}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="p-2 max-w-[140px] truncate text-slate-600 dark:text-slate-300" title={inv.statusReason}>
                          {inv.statusReason || <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                          {effectivePaid ? formatCurrency(effectivePaid) : <span className="text-slate-400">-</span>}
                        </td>
                      </tr>
                      );
                    })}
                    {bulkUpdateMatchedInvoices.length > bulkUpdateVisibleInvoices.length && (
                      <tr>
                        <td colSpan={bulkSelectedDailies.length > 1 ? 16 : 15} className="p-3 text-center bg-slate-50/80 dark:bg-slate-900/60">
                          <button
                            type="button"
                            onClick={() =>
                              setBulkModalVisibleLimit((prev) => prev + BULK_MODAL_INITIAL_VISIBLE_ROWS)
                            }
                            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer transition-colors"
                          >
                            عرض المزيد ({(bulkUpdateMatchedInvoices.length - bulkUpdateVisibleInvoices.length).toLocaleString("en-US")} شحنة متبقية)
                          </button>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
    
            {/* Floating Selection Bar inside the Bulk Update Modal */}
            <AnimatePresence>
              {bulkModalSelectedIds.size > 0 && (() => {
                const hasModalPendingChange =
                  bulkModalSelectedRepInput.trim() !== "" ||
                  bulkModalSelectedStatusInput !== "" ||
                  (bulkModalCustomCol !== "" && bulkModalCustomVal.trim() !== "");
                return (
                  <div className="absolute bottom-3 inset-x-0 z-30 flex justify-center px-3 pointer-events-none">
                    <motion.div
                      initial={{ y: 50, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 50, opacity: 0 }}
                      transition={{ duration: 0.12 }}
                      className="pointer-events-auto w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.16)] dark:shadow-[0_10px_34px_rgba(0,0,0,0.55)] px-3.5 py-2.5 flex flex-col lg:flex-row items-center justify-between gap-2.5 text-slate-800 dark:text-slate-100 font-sans"
                      dir="rtl"
                    >
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="min-w-7 h-7 px-2 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs tabular-nums">
                        {bulkModalSelectedIds.size}
                      </div>
                      <div className="leading-tight">
                        <h4 className="text-xs font-black text-slate-900 dark:text-white">شحنات محددة للتحديث</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">اختر مندوب أو حالة أو عمود وقيمة ثم اضغط تنفيذ</p>
                      </div>
                    </div>
    
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {/* تعديل المندوب الجماعي للشحنات المحددة (حسابات قاعدة البيانات فقط) */}
                      <div className="flex items-center gap-1 font-sans">
                        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-bold">المندوب:</span>
                        <RepAccountDropdown
                          value={bulkModalSelectedRepInput}
                          onChange={setBulkModalSelectedRepInput}
                          repAccounts={dbRepAccounts}
                          isLoading={isLoadingDbRepAccounts}
                          error={dbRepAccountsError}
                          onRefresh={loadDbRepAccounts}
                          canCreateRep={canCreateRepAccount}
                          onOpenCreate={(initialName) =>
                            setCreateRepModalTarget({ target: "modal", initialName })
                          }
                          accent="indigo"
                          compact
                        />
                      </div>
    
                      <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />
    
                      {/* تعديل الحالة الجماعي للشحنات المحددة */}
                      <div className="flex items-center gap-1 font-sans">
                        <span className="text-[10.5px] text-slate-600 dark:text-slate-300 font-bold">الحالة:</span>
                        <StatusDropdown
                          value={bulkModalSelectedStatusInput}
                          onChange={setBulkModalSelectedStatusInput}
                          accent="indigo"
                          compact
                        />
                      </div>
    
                      <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />
    
                      {/* اختيار رأس عمود وكتابة قيمة للتحديث الجماعي */}
                      <ColumnValueControl
                        columns={editableColumnOptions}
                        selectedColumn={bulkModalCustomCol}
                        onColumnChange={setBulkModalCustomCol}
                        value={bulkModalCustomVal}
                        onValueChange={setBulkModalCustomVal}
                        accent="indigo"
                        compact
                      />
    
                      {/* زر التنفيذ يظهر عند اختيار مندوب أو حالة أو كتابة قيمة لعمود */}
                      <AnimatePresence>
                        {hasModalPendingChange && (
                          <motion.button
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ duration: 0.1 }}
                            type="button"
                            onClick={() =>
                              openBulkConfirmPreview(
                                "modal",
                                bulkModalSelectedRepInput,
                                bulkModalSelectedStatusInput,
                                bulkModalCustomCol,
                                bulkModalCustomVal
                              )
                            }
                            className="px-3.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black rounded-lg shadow-sm shadow-emerald-600/20 transition-all flex items-center gap-1 cursor-pointer"
                            title="معاينة التعديلات قبل وبعد وتنفيذها"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>تنفيذ</span>
                          </motion.button>
                        )}
                      </AnimatePresence>
    
                      <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />
    
                      <button
                        type="button"
                        onClick={() => setBulkModalSelectedIds(new Set())}
                        aria-label="الغاء التحديد"
                        title="الغاء التحديد"
                        className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                  </div>
                );
              })()}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
