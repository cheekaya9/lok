import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Check,
  Layers,
  List,
  X,
} from "lucide-react";
import {
  formatEnglishNumber,
  parseStrictNonNegativePrice,
  toEnglishDigits,
} from "../../utils/helpers";

export interface PriceInputModalItem {
  id: number;
  m: string;
  code: string;
  customerName: string;
  oldStatus: string;
  originalAmount: string;
  currentAdjusted: string;
  suggestedPrice: string;
}

export interface PendingPriceInputState {
  targetStatus: string;
  items: PriceInputModalItem[];
  onConfirm: (priceByRowId: Record<number, string>) => void;
  onCancel?: () => void;
}

interface PriceInputModalProps {
  pending: PendingPriceInputState | null;
  onConfirm: (priceByRowId: Record<number, string>, reason: string) => void;
  onCancel: () => void;
}

export const PriceInputModal: React.FC<PriceInputModalProps> = ({
  pending,
  onConfirm,
  onCancel,
}) => {
  const [mode, setMode] = useState<"individual" | "uniform">("individual");
  const [uniformPrice, setUniformPrice] = useState<string>("");
  const [rowPrices, setRowPrices] = useState<Record<number, string>>({});
  const [submittedAttempt, setSubmittedAttempt] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);
  const [reason, setReason] = useState<string>("");

  const isMulti = Boolean(pending && pending.items.length > 1);

  useEffect(() => {
    if (!pending) return;
    setMode("individual");
    setReason("");
    setSubmittedAttempt(false);
    const initialMap: Record<number, string> = {};
    pending.items.forEach((item) => {
      initialMap[item.id] = toEnglishDigits(item.suggestedPrice || "").trim();
    });
    setRowPrices(initialMap);
    setUniformPrice(toEnglishDigits(pending.items[0]?.suggestedPrice || "").trim());
  }, [pending]);

  // Convert Arabic digits/decimal separator (٫ -> .) while preserving leading minus
  // and commas so validation visibly rejects negative/ambiguous values instead of silently altering them.
  const sanitizeNumericInput = (raw: string): string => {
    const eng = toEnglishDigits(raw).replace(/[\u2212\u2013\u2014]/g, "-");
    let cleaned = eng.replace(/[^\d.,،-]/g, "");
    // Keep only a single leading minus sign
    const hasLeadingMinus = cleaned.startsWith("-");
    cleaned = cleaned.replace(/-/g, "");
    if (hasLeadingMinus) cleaned = "-" + cleaned;
    const firstDot = cleaned.indexOf(".");
    if (firstDot !== -1) {
      cleaned =
        cleaned.slice(0, firstDot + 1) +
        cleaned.slice(firstDot + 1).replace(/\./g, "");
    }
    return cleaned;
  };

  const validation = useMemo(() => {
    if (!pending) {
      return {
        isValid: false,
        uniformCheck: { valid: false, normalized: "", error: "" },
        rowChecks: {} as Record<number, { valid: boolean; normalized: string; error?: string }>,
        totalValue: 0,
        priceByRowId: {} as Record<number, string>,
      };
    }

    if (isMulti && mode === "uniform") {
      const uniformCheck = parseStrictNonNegativePrice(uniformPrice);
      const priceByRowId: Record<number, string> = {};
      if (uniformCheck.valid) {
        pending.items.forEach((item) => {
          priceByRowId[item.id] = uniformCheck.normalized;
        });
      }
      const totalValue = uniformCheck.valid
        ? Number(uniformCheck.normalized) * pending.items.length
        : 0;
      return {
        isValid: uniformCheck.valid,
        uniformCheck,
        rowChecks: {},
        totalValue,
        priceByRowId,
      };
    }

    const rowChecks: Record<number, { valid: boolean; normalized: string; error?: string }> = {};
    const priceByRowId: Record<number, string> = {};
    let allValid = true;
    let totalValue = 0;

    pending.items.forEach((item) => {
      const check = parseStrictNonNegativePrice(rowPrices[item.id] ?? "");
      rowChecks[item.id] = check;
      if (!check.valid) {
        allValid = false;
      } else {
        priceByRowId[item.id] = check.normalized;
        totalValue += Number(check.normalized);
      }
    });

    return {
      isValid: allValid && pending.items.length > 0,
      uniformCheck: { valid: true, normalized: "", error: "" },
      rowChecks,
      totalValue,
      priceByRowId,
    };
  }, [pending, isMulti, mode, uniformPrice, rowPrices]);

  const handleTriggerBlockedClose = () => {
    setShake(true);
    window.setTimeout(() => setShake(false), 260);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmittedAttempt(true);
    if (!pending || !validation.isValid) return;
    onConfirm(validation.priceByRowId, reason.trim());
  };

  // Block Escape closing silently — user must click explicit Cancel or X
  useEffect(() => {
    if (!pending) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        handleTriggerBlockedClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [pending]);

  const singleItem = pending && pending.items.length === 1 ? pending.items[0] : null;
  const invalidRowCount = useMemo(() => {
    if (!pending || !isMulti || mode !== "individual") return 0;
    return pending.items.filter((item) => !validation.rowChecks[item.id]?.valid).length;
  }, [pending, isMulti, mode, validation.rowChecks]);

  return (
    <AnimatePresence>
      {pending && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/65"
          dir="rtl"
          onClick={handleTriggerBlockedClose}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              x: shake ? [0, -6, 6, -4, 4, 0] : 0,
            }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: shake ? 0.24 : 0.12 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${
              isMulti ? "max-w-3xl" : "max-w-md"
            } max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-right`}
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Banknote className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                    إدخال المبلغ المدفوع ({pending.targetStatus})
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    إلزامي لحفظ الحالة — الإلغاء يتراجع عن تغيير الحالة بالكامل
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="إلغاء والتراجع"
                title="إلغاء والتراجع عن تغيير الحالة"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary Badges */}
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 flex flex-wrap items-center gap-2 text-xs shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold tabular-nums">
                عدد الشحنات: {formatEnglishNumber(pending.items.length)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 font-bold">
                الحالة الجديدة: {pending.targetStatus}
              </span>
              {validation.isValid && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 font-bold font-mono tabular-nums mr-auto">
                  إجمالي المدفوع: {formatEnglishNumber(validation.totalValue)}
                </span>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50 dark:bg-slate-950/30 space-y-3 text-xs">
              {singleItem ? (
                <>
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900 dark:text-white truncate">
                          {singleItem.customerName || "غير محدد"}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {singleItem.m && (
                            <span className="font-mono font-bold">m: {singleItem.m}</span>
                          )}
                          {singleItem.code && (
                            <span className="font-mono" dir="ltr">
                              {singleItem.code}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold font-mono tabular-nums shrink-0">
                        المبلغ الأصلي: {singleItem.originalAmount || "0"}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                        {singleItem.oldStatus || "فارغ"}
                      </span>
                      <ArrowLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 font-bold">
                        {pending.targetStatus}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="price-input-single"
                      className="block font-extrabold text-slate-800 dark:text-slate-100"
                    >
                      المبلغ المدفوع الجديد *
                    </label>
                    <input
                      id="price-input-single"
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      autoFocus
                      value={rowPrices[singleItem.id] ?? ""}
                      onChange={(e) => {
                        const sanitized = sanitizeNumericInput(e.target.value);
                        setRowPrices((prev) => ({
                          ...prev,
                          [singleItem.id]: sanitized,
                        }));
                      }}
                      placeholder="أدخل المبلغ الجديد (مثال: 150)"
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border text-sm font-mono font-black text-left text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                        (submittedAttempt || (rowPrices[singleItem.id] ?? "").trim() !== "") &&
                        !validation.rowChecks[singleItem.id]?.valid
                          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                          : "border-slate-300 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-500/20"
                      }`}
                    />
                    {(submittedAttempt || (rowPrices[singleItem.id] ?? "").trim() !== "") &&
                    !validation.rowChecks[singleItem.id]?.valid ? (
                      <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{validation.rowChecks[singleItem.id]?.error}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        يقبل أرقاماً غير سالبة فقط (0 مسموح). القيمة المكتوبة تُحفظ مباشرة في عمود «المدفوع».
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Mode Switcher: (ب) per shipment default, (أ) uniform price */}
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                    role="tablist"
                    aria-label="طريقة إدخال السعر"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "individual"}
                      onClick={() => setMode("individual")}
                      className={`px-3 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        mode === "individual"
                          ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm border border-slate-200/80 dark:border-slate-700"
                          : "text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50"
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>سعر لكل شحنة على حدة</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "uniform"}
                      onClick={() => setMode("uniform")}
                      className={`px-3 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        mode === "uniform"
                          ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm border border-slate-200/80 dark:border-slate-700"
                          : "text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50"
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>سعر موحد لكل الشحنات</span>
                    </button>
                  </div>

                  {mode === "uniform" ? (
                    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <label
                        htmlFor="price-input-uniform"
                        className="block font-extrabold text-slate-800 dark:text-slate-100"
                      >
                        السعر الموحد لجميع الشحنات المحددة ({formatEnglishNumber(pending.items.length)}) *
                      </label>
                      <input
                        id="price-input-uniform"
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        autoFocus
                        value={uniformPrice}
                        onChange={(e) => setUniformPrice(sanitizeNumericInput(e.target.value))}
                        placeholder="أدخل السعر الموحد (مثال: 50)"
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border text-sm font-mono font-black text-left text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                          (submittedAttempt || uniformPrice.trim() !== "") && !validation.uniformCheck.valid
                            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                            : "border-slate-300 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-500/20"
                        }`}
                      />
                      {(submittedAttempt || uniformPrice.trim() !== "") && !validation.uniformCheck.valid ? (
                        <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{validation.uniformCheck.error}</span>
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                          يقبل أرقاماً غير سالبة فقط (0 مسموح). سيُطبَّق على عمود «المدفوع» لجميع الشحنات المحددة.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {submittedAttempt && invalidRowCount > 0 && (
                        <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>
                            يوجد {formatEnglishNumber(invalidRowCount)} شحنة بمبلغ غير صالح أو فارغ. يرجى تصحيحها للمتابعة.
                          </span>
                        </div>
                      )}
                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                        <table className="w-full text-right border-collapse text-xs">
                          <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 z-10">
                            <tr>
                              <th className="px-2 py-2 font-bold text-center w-10">#</th>
                              <th className="px-2.5 py-2 font-bold text-center w-12">m</th>
                              <th className="px-2.5 py-2 font-bold w-28">الكود</th>
                              <th className="px-2.5 py-2 font-bold">العميل</th>
                              <th className="px-2.5 py-2 font-bold text-center w-24">الأصلي</th>
                              <th className="px-2.5 py-2 font-bold w-36">المدفوع الجديد *</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {pending.items.map((item, idx) => {
                              const check = validation.rowChecks[item.id];
                              const rawVal = rowPrices[item.id] ?? "";
                              const showErr = (submittedAttempt || rawVal.trim() !== "") && !check?.valid;
                              return (
                                <tr
                                  key={item.id}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                >
                                  <td className="px-2 py-2 text-center font-mono font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                                    {idx + 1}
                                  </td>
                                  <td className="px-2.5 py-2 text-center font-mono font-bold text-slate-500 dark:text-slate-400">
                                    {item.m || "-"}
                                  </td>
                                  <td
                                    className="px-2.5 py-2 font-mono font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[120px]"
                                    title={item.code}
                                    dir="ltr"
                                  >
                                    {item.code || "-"}
                                  </td>
                                  <td className="px-2.5 py-2 font-bold text-slate-800 dark:text-slate-100 truncate max-w-[180px]">
                                    {item.customerName || "غير محدد"}
                                  </td>
                                  <td className="px-2.5 py-2 text-center font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                                    {item.originalAmount || "0"}
                                  </td>
                                  <td className="px-2.5 py-1.5">
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      dir="ltr"
                                      autoFocus={idx === 0}
                                      value={rowPrices[item.id] ?? ""}
                                      onChange={(e) => {
                                        const sanitized = sanitizeNumericInput(e.target.value);
                                        setRowPrices((prev) => ({
                                          ...prev,
                                          [item.id]: sanitized,
                                        }));
                                      }}
                                      placeholder="0"
                                      title={showErr ? check?.error : undefined}
                                      className={`w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border font-mono font-bold text-xs text-left text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                                        showErr
                                          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                                          : "border-slate-300 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-500/20"
                                      }`}
                                    />
                                    {showErr && check?.error && (
                                      <p className="mt-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 leading-tight">
                                        {check.error}
                                      </p>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
              {/* Optional reason (saved to «سبب الحالة») */}
              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="price-reason"
                  className="block font-extrabold text-slate-800 dark:text-slate-100"
                >
                  السبب <span className="font-medium text-slate-500 dark:text-slate-400">(اختياري)</span>
                </label>
                <textarea
                  id="price-reason"
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="مثال: العميل دفع مسبقاً"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-500/20 resize-none"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  يُحفظ في عمود «سبب الحالة»{isMulti ? " لجميع الشحنات المحددة" : ""}.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                إلغاء وتراجع
              </button>
              <button
                type="submit"
                disabled={!validation.isValid}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>تأكيد وحفظ</span>
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
};
