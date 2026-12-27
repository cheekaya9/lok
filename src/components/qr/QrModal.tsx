import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ScanBarcode,
  X,
  Usb,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Check,
  Search,
  Trash2,
} from "lucide-react";
import { InvoiceRow } from "../../types";
import { RepAccountDropdown } from "../ui/RepAccountDropdown";
import { StatusDropdown } from "../ui/StatusDropdown";
import { ColumnValueControl, type ColumnOption } from "../ui/ColumnValueControl";
import { DailyFilterBar } from "../filters/DailyFilterBar";
import type { UserAccountRow } from "../../utils/accountsApi";
import type { DailyArchiveMode, DailySummaries } from "../../utils/invoicesApi";
import {
  formatCurrency,
  getEffectivePaidAmount,
  getUnifiedStatus,
} from "../../utils/helpers";

interface QrModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Daily scope (mirrors Bulk Update modal)
  dailyMode: DailyArchiveMode;
  dailySummaries: DailySummaries;
  selectedDailies: string[];
  isLoadingSummaries: boolean;
  isLoadingDailies: boolean;
  dailiesError: string;
  loadedInvoicesCount: number;
  onDailyModeChange: (nextMode: DailyArchiveMode) => void;
  onApplyDailies: (nextDailies: string[]) => void;
  // Scanning
  onScanCode: (codeVal: string) => {
    status: "added" | "duplicate" | "not_found" | "no_daily";
    count?: number;
  };
  qrError: string;
  setQrError: (error: string) => void;
  qrSuccess: string;
  setQrSuccess: (msg: string) => void;
  qrScannedRows: InvoiceRow[];
  onRemoveScannedRow: (id: number) => void;
  onClearScannedRows: () => void;
  // Selection & Bulk Actions (mirrors Bulk Update modal)
  selectedIds: Set<number>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  selectedRepInput: string;
  setSelectedRepInput: (val: string) => void;
  selectedStatusInput: string;
  setSelectedStatusInput: (val: string) => void;
  columnOptions: ColumnOption[];
  selectedCustomCol: string;
  setSelectedCustomCol: (val: string) => void;
  selectedCustomVal: string;
  setSelectedCustomVal: (val: string) => void;
  onExecuteSelection: () => void;
  // Rep dropdown data (only used in floating selection action bar)
  repAccounts: UserAccountRow[];
  isLoadingRepAccounts: boolean;
  repAccountsError: string;
  onRefreshRepAccounts: () => void;
  canCreateRepAccount: boolean;
  onOpenCreateRep: (initialName: string) => void;
  // Pause global key capture when a confirmation/child modal is open
  pauseScannerKeys?: boolean;
}

function playScannerBeep(kind: "success" | "error") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.13);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.26);
    }

    osc.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // Ignore audio errors if blocked by browser policy
  }
}

export const QrModal: React.FC<QrModalProps> = ({
  isOpen,
  onClose,
  dailyMode,
  dailySummaries,
  selectedDailies,
  isLoadingSummaries,
  isLoadingDailies,
  dailiesError,
  loadedInvoicesCount,
  onDailyModeChange,
  onApplyDailies,
  onScanCode,
  qrError,
  setQrError,
  qrSuccess,
  setQrSuccess,
  qrScannedRows,
  onRemoveScannedRow,
  onClearScannedRows,
  selectedIds,
  setSelectedIds,
  selectedRepInput,
  setSelectedRepInput,
  selectedStatusInput,
  setSelectedStatusInput,
  columnOptions,
  selectedCustomCol,
  setSelectedCustomCol,
  selectedCustomVal,
  setSelectedCustomVal,
  onExecuteSelection,
  repAccounts,
  isLoadingRepAccounts,
  repAccountsError,
  onRefreshRepAccounts,
  canCreateRepAccount,
  onOpenCreateRep,
  pauseScannerKeys = false,
}) => {
  const scannerInputRef = useRef<HTMLInputElement | null>(null);
  const [scanValue, setScanValue] = useState<string>("");
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem("fatori_scanner_sound") !== "false";
    } catch {
      return true;
    }
  });

  const focusScannerInput = () => {
    window.setTimeout(() => {
      scannerInputRef.current?.focus();
    }, 30);
  };

  useEffect(() => {
    if (!isOpen || pauseScannerKeys) return;
    focusScannerInput();
  }, [isOpen, pauseScannerKeys]);

  // Capture hardware USB/Bluetooth barcode scanner bursts automatically
  useEffect(() => {
    if (!isOpen || pauseScannerKeys) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const active = document.activeElement as HTMLElement | null;
      if (active === scannerInputRef.current) return;

      const tag = active?.tagName?.toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active?.isContentEditable) {
        return;
      }

      if (e.key.length === 1) {
        e.preventDefault();
        setScanValue((prev) => prev + e.key);
        scannerInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [isOpen, pauseScannerKeys]);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("fatori_scanner_sound", String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    focusScannerInput();
  };

  if (!isOpen) return null;

  const handleClose = () => {
    setScanValue("");
    setQrError("");
    setQrSuccess("");
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = scanValue.trim();
    if (!cleaned) {
      focusScannerInput();
      return;
    }
    const result = onScanCode(cleaned);
    if (soundEnabled) {
      if (result.status === "added" || result.status === "duplicate") {
        playScannerBeep("success");
      } else {
        playScannerBeep("error");
      }
    }
    setScanValue("");
    focusScannerInput();
  };

  const allSelected =
    qrScannedRows.length > 0 && qrScannedRows.every((inv) => selectedIds.has(inv._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(qrScannedRows.map((inv) => inv._id)));
    }
  };

  const toggleRowSelection = (id: number) => {
    setSelectedIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
      } else {
        copy.add(id);
      }
      return copy;
    });
  };

  const hasPendingChange =
    selectedRepInput.trim() !== "" ||
    selectedStatusInput !== "" ||
    (selectedCustomCol !== "" && selectedCustomVal.trim() !== "");

  return (
    <div
      className="fixed inset-0 bg-black/68 z-50 flex items-center justify-center p-3 sm:p-4"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-6xl h-[90vh] max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div
          data-modal-drag-header="true"
          className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/50 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
              <ScanBarcode className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                مسح الباركود و QR
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                اختر اليومية ثم امسح الشحنات مباشرة وحدد ما تريد تحديثه جماعياً
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={focusScannerInput}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                isInputFocused
                  ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300"
              }`}
              title="اضغط لتفعيل استقبال المسح من الاسكانر"
            >
              <Usb className="w-3.5 h-3.5" />
              <span>{isInputFocused ? "جاهز للمسح" : "اضغط للتفعيل"}</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? "كتم صوت المسح" : "تشغيل صوت المسح"}
              aria-label={soundEnabled ? "كتم صوت المسح" : "تشغيل صوت المسح"}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="إغلاق"
              title="إغلاق"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 flex-1 overflow-y-auto flex flex-col gap-3.5 min-h-0">
          {/* Daily Scope Bar (Active/Archived + Multi-Daily Picker) */}
          <div className="relative z-30 shrink-0 max-w-4xl mx-auto w-full space-y-2">
            <DailyFilterBar
              mode={dailyMode}
              summaries={dailySummaries}
              selectedDailies={selectedDailies}
              isLoadingSummaries={isLoadingSummaries}
              onModeChange={onDailyModeChange}
              onApplyDailies={onApplyDailies}
              middle={
                <div className="flex items-center justify-between gap-2 w-full px-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <span className="truncate">
                    {selectedDailies.length === 0
                      ? "لم يتم اختيار يومية بعد"
                      : isLoadingDailies
                      ? "جاري تحميل شحنات اليوميات..."
                      : `عدد شحنات النطاق: ${loadedInvoicesCount.toLocaleString("en-US")}`}
                  </span>
                </div>
              }
              actions={
                isLoadingDailies ? (
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>جاري التحميل...</span>
                  </div>
                ) : undefined
              }
            />

            {dailiesError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{dailiesError}</span>
              </div>
            )}
          </div>

          {/* Scanner Input Area */}
          <div className="bg-slate-50/70 dark:bg-slate-950/30 p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 rounded-xl shrink-0 max-w-4xl mx-auto w-full">
            <label
              htmlFor="pc-scanner-input"
              className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 mb-2"
            >
              <span className="flex items-center gap-1.5">
                <ScanBarcode className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                امسح بالاسكانر مباشرة (أو اكتب كود الشحنة / رقم الهاتف واضغط Enter)
              </span>
              <span className="font-mono text-[11px] font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                الممسوح: {qrScannedRows.length.toLocaleString("en-US")}
              </span>
            </label>

            <form onSubmit={handleSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  id="pc-scanner-input"
                  ref={scannerInputRef}
                  type="text"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  value={scanValue}
                  onChange={(e) => setScanValue(e.target.value)}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  disabled={selectedDailies.length === 0 || isLoadingDailies}
                  placeholder={
                    selectedDailies.length === 0
                      ? "اختر يومية أولاً من الأعلى..."
                      : "جاهز لاستقبال القراءة من جهاز الباركود أو الكتابة اليدوية..."
                  }
                  className={`w-full pr-9 pl-3 py-2.5 text-sm font-mono bg-white dark:bg-slate-950 border-2 rounded-xl focus:outline-none dark:text-white transition disabled:opacity-60 ${
                    isInputFocused
                      ? "border-emerald-500 ring-2 ring-emerald-500/15"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={selectedDailies.length === 0 || isLoadingDailies}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold rounded-xl transition cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>إضافة</span>
              </button>
            </form>

            {qrError && (
              <div className="mt-2.5 text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{qrError}</span>
              </div>
            )}
            {qrSuccess && (
              <div className="mt-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{qrSuccess}</span>
              </div>
            )}
          </div>

          {/* Full-Width Scanned Shipments Table (Mirrors Bulk Update Modal Table & Selection Logic) */}
          <div className="flex-1 min-h-[260px] flex flex-col border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950/20 overflow-hidden relative">
            <div className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center gap-2 shrink-0">
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                الشحنات الممسوحة: ({qrScannedRows.length.toLocaleString("en-US")})
                {selectedIds.size > 0 && (
                  <span className="mr-2 text-indigo-600 dark:text-indigo-400">
                    • محدد: {selectedIds.size.toLocaleString("en-US")}
                  </span>
                )}
              </span>

              {qrScannedRows.length > 0 && (
                <button
                  type="button"
                  onClick={onClearScannedRows}
                  className="text-[11px] font-black text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح القائمة</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-auto p-2 pb-20">
              {isLoadingDailies ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-emerald-600 dark:text-emerald-400">
                  <Loader2 className="w-7 h-7 animate-spin mb-2" />
                  <p className="text-xs font-black">جاري تحميل شحنات اليوميات المحددة...</p>
                </div>
              ) : selectedDailies.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500">
                  <AlertCircle className="w-8 h-8 opacity-40 mb-2" />
                  <p className="text-xs font-black">لم يتم اختيار أي يومية.</p>
                  <p className="text-[11px] mt-1">
                    اختر يومية واحدة أو أكثر من قائمة اليوميات في الأعلى ({dailyMode === "archived" ? "مؤرشفة" : "نشطة"}).
                  </p>
                </div>
              ) : qrScannedRows.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500 gap-2">
                  <ScanBarcode className="w-10 h-10 opacity-30" />
                  <p className="text-xs font-black">لا توجد شحنات ممسوحة حتى الآن.</p>
                  <p className="text-[11px]">
                    وجّه قارئ الباركود نحو الشحنة أو اكتب الكود / رقم الهاتف في الأعلى لتظهر هنا.
                  </p>
                </div>
              ) : (
                <table className="w-full text-right border-collapse text-xs">
                  <thead className="bg-emerald-600 dark:bg-emerald-700 text-white font-bold sticky top-0 border-b border-emerald-500/60 dark:border-emerald-600/60 z-10">
                    <tr>
                      <th
                        onClick={toggleSelectAll}
                        className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-14 cursor-pointer"
                        title="تحديد / إلغاء تحديد الكل"
                      >
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleSelectAll}
                          onClick={(e) => e.stopPropagation()}
                          className="w-5 h-5 rounded-md accent-white cursor-pointer align-middle"
                        />
                      </th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-10">#</th>
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-12">m</th>
                      {selectedDailies.length > 1 && (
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
                      <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-10">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40">
                    {qrScannedRows.map((inv, rowIdx) => {
                      const paidRaw = String(inv.adjustedPrice ?? "").trim();
                      const unified = getUnifiedStatus(inv.status);
                      const effectivePaid =
                        paidRaw !== ""
                          ? paidRaw
                          : unified === "تم"
                          ? String(getEffectivePaidAmount(inv) || "")
                          : "";
                      const isSelected = selectedIds.has(inv._id);
                      const badgeClass =
                        unified === "تم"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400"
                          : unified === "تعديل سعر"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400"
                          : unified === "شحن"
                          ? "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/30 dark:text-cyan-400"
                          : unified === "الغاء"
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950/30 dark:text-rose-400"
                          : unified === "مؤجل"
                          ? "bg-purple-100 text-purple-800 dark:bg-purple-950/30 dark:text-purple-400"
                          : unified === "قيد التوصيل"
                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-400"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

                      return (
                        <tr
                          key={inv._id}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 font-medium ${
                            isSelected ? "bg-indigo-50/30 dark:bg-indigo-950/20" : ""
                          }`}
                        >
                          <td
                            onClick={() => toggleRowSelection(inv._id)}
                            className="p-2 text-center w-14 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleRowSelection(inv._id)}
                              onClick={(e) => e.stopPropagation()}
                              className="w-5 h-5 rounded-md accent-indigo-600 focus:ring-2 focus:ring-indigo-500/40 cursor-pointer align-middle"
                            />
                          </td>
                          <td className="p-2 text-center text-slate-400 dark:text-slate-500 font-mono font-bold tabular-nums">
                            {rowIdx + 1}
                          </td>
                          <td className="p-2 text-center text-slate-500 font-mono font-bold tabular-nums">
                            {inv.m}
                          </td>
                          {selectedDailies.length > 1 && (
                            <td className="p-2 whitespace-nowrap">
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                                  dailyMode === "archived"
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
                            {inv.phone || <span className="text-slate-400">-</span>}
                          </td>
                          <td className="p-2 font-mono font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                            {inv.altPhone || <span className="text-slate-400">-</span>}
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
                              <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                                {inv.rep}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[10px]">-</span>
                            )}
                          </td>
                          <td className="p-2 whitespace-nowrap">
                            <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${badgeClass}`}>
                              {unified || inv.status || "غير محدد"}
                            </span>
                          </td>
                          <td className="p-2 max-w-[140px] truncate text-slate-600 dark:text-slate-300" title={inv.statusReason}>
                            {inv.statusReason || <span className="text-slate-400">-</span>}
                          </td>
                          <td className="p-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                            {effectivePaid ? formatCurrency(effectivePaid) : <span className="text-slate-400">-</span>}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => onRemoveScannedRow(inv._id)}
                              title="إزالة من القائمة"
                              aria-label="إزالة من القائمة"
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Floating Selection Bar inside the Barcode Modal (same logic as Bulk Update) */}
            <AnimatePresence>
              {selectedIds.size > 0 && (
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
                        {selectedIds.size}
                      </div>
                      <div className="leading-tight">
                        <h4 className="text-xs font-black text-slate-900 dark:text-white">
                          شحنات محددة للتحديث
                        </h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          اختر مندوب أو حالة أو عمود وقيمة ثم اضغط تنفيذ
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <div className="flex items-center gap-1 font-sans">
                        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-bold">
                          المندوب:
                        </span>
                        <RepAccountDropdown
                          value={selectedRepInput}
                          onChange={setSelectedRepInput}
                          repAccounts={repAccounts}
                          isLoading={isLoadingRepAccounts}
                          error={repAccountsError}
                          onRefresh={onRefreshRepAccounts}
                          canCreateRep={canCreateRepAccount}
                          onOpenCreate={onOpenCreateRep}
                          accent="indigo"
                          compact
                        />
                      </div>

                      <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                      <div className="flex items-center gap-1 font-sans">
                        <span className="text-[10.5px] text-slate-600 dark:text-slate-300 font-bold">
                          الحالة:
                        </span>
                        <StatusDropdown
                          value={selectedStatusInput}
                          onChange={setSelectedStatusInput}
                          accent="indigo"
                          compact
                        />
                      </div>

                      <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                      <ColumnValueControl
                        columns={columnOptions}
                        selectedColumn={selectedCustomCol}
                        onColumnChange={setSelectedCustomCol}
                        value={selectedCustomVal}
                        onValueChange={setSelectedCustomVal}
                        accent="indigo"
                        compact
                      />

                      <AnimatePresence>
                        {hasPendingChange && (
                          <motion.button
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ duration: 0.1 }}
                            type="button"
                            onClick={onExecuteSelection}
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
                        onClick={() => setSelectedIds(new Set())}
                        aria-label="الغاء التحديد"
                        title="الغاء التحديد"
                        className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};
