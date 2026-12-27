import React, { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Check, ArrowLeft, Layers } from "lucide-react";

export interface BulkChangeFieldDiff {
  field: string;
  before: string;
  after: string;
}

export interface BulkChangePreviewItem {
  id: number;
  m: string;
  code: string;
  customerName: string;
  changes: BulkChangeFieldDiff[];
}

interface BulkConfirmModalProps {
  isOpen: boolean;
  title?: string;
  items: BulkChangePreviewItem[];
  pendingRep?: string;
  pendingStatus?: string;
  pendingCustomColLabel?: string;
  pendingCustomValue?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const BulkConfirmModal: React.FC<BulkConfirmModalProps> = ({
  isOpen,
  title = "تأكيد التعديلات الجماعية",
  items,
  pendingRep,
  pendingStatus,
  pendingCustomColLabel,
  pendingCustomValue,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      } else if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (items.length > 0) {
          onConfirm();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, items.length, onConfirm, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/65"
          onClick={onCancel}
          dir="rtl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[82vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-right"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    مراجعة سريعة للتغييرات (قبل ← بعد) قبل التطبيق
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="إغلاق"
                title="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary Badges */}
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 flex flex-wrap items-center gap-2 text-xs shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold tabular-nums">
                الشحنات المتأثرة: {items.length.toLocaleString("en-US")}
              </span>
              {pendingRep && pendingRep.trim() && (
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200/70 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 font-bold">
                  المندوب الجديد: {pendingRep.trim()}
                </span>
              )}
              {pendingStatus && pendingStatus.trim() && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 font-bold">
                  الحالة الجديدة: {pendingStatus.trim()}
                </span>
              )}
              {pendingCustomColLabel && pendingCustomValue && pendingCustomValue.trim() && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 font-bold">
                  {pendingCustomColLabel}: {pendingCustomValue.trim()}
                </span>
              )}
            </div>

            {/* Before / After Diff Table */}
            <div className="flex-1 overflow-y-auto p-3 bg-slate-50/50 dark:bg-slate-950/30">
              {items.length === 0 ? (
                <div className="py-10 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                  لا توجد تغييرات فعلية لتطبيقها (القيم الجديدة مطابقة للقيم الحالية).
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                  <table className="w-full text-right border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-2 py-2 font-bold text-center w-10">#</th>
                        <th className="px-2.5 py-2 font-bold text-center w-12">m</th>
                        <th className="px-2.5 py-2 font-bold w-28">الكود</th>
                        <th className="px-2.5 py-2 font-bold w-36">العميل</th>
                        <th className="px-2.5 py-2 font-bold">التغييرات (قبل ← بعد)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((item, rowIdx) => (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="px-2 py-2 text-center font-mono font-bold text-slate-400 dark:text-slate-500 align-top tabular-nums">
                            {rowIdx + 1}
                          </td>
                          <td className="px-2.5 py-2 text-center font-mono font-bold text-slate-500 dark:text-slate-400 align-top">
                            {item.m || "-"}
                          </td>
                          <td className="px-2.5 py-2 font-mono font-semibold text-slate-700 dark:text-slate-300 align-top truncate max-w-[120px]" title={item.code}>
                            {item.code || "-"}
                          </td>
                          <td className="px-2.5 py-2 font-bold text-slate-800 dark:text-slate-100 align-top truncate max-w-[150px]" title={item.customerName}>
                            {item.customerName || "غير محدد"}
                          </td>
                          <td className="px-2.5 py-2 align-top">
                            <div className="flex flex-col gap-1">
                              {item.changes.map((chg, idx) => (
                                <div
                                  key={`${item.id}-${chg.field}-${idx}`}
                                  className="flex flex-wrap items-center gap-1.5 text-[11px]"
                                >
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold shrink-0">
                                    {chg.field}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/60 ${
                                      chg.before ? "line-through decoration-rose-400/80" : "italic opacity-75"
                                    }`}
                                  >
                                    {chg.before || "فارغ"}
                                  </span>
                                  <ArrowLeft className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span
                                    className={`px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/60 font-bold ${
                                      chg.after ? "" : "italic opacity-75"
                                    }`}
                                  >
                                    {chg.after || "فارغ"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                اضغط <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]">Enter</kbd> للتأكيد السريع أو <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]">Esc</kbd> للالغاء
              </span>
              <div className="flex items-center gap-2 mr-auto">
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={items.length === 0}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-black shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>تأكيد وتنفيذ ({items.length})</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
