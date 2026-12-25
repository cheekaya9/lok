import React, { useEffect } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Check, PaintBucket, PenLine, Type, X } from "lucide-react";

export interface EditConfirmChangeItem {
  rowId: number;
  label: string;
  fieldLabel: string;
  beforeValue: string;
  afterValue: string;
  kind: "text" | "bgColor" | "textColor";
}

export interface PendingTableEditConfirm {
  title: string;
  subtitle?: string;
  items: EditConfirmChangeItem[];
  onConfirm: () => void;
  onCancel?: () => void;
}

interface EditConfirmModalProps {
  pending: PendingTableEditConfirm | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const EditConfirmModal: React.FC<EditConfirmModalProps> = ({
  pending,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!pending) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      } else if (e.key === "Enter") {
        e.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pending, onConfirm, onCancel]);

  if (!pending) return null;

  const firstKind = pending.items[0]?.kind || "text";
  const HeaderIcon =
    firstKind === "bgColor"
      ? PaintBucket
      : firstKind === "textColor"
      ? Type
      : PenLine;
  const visibleItems = pending.items.slice(0, 60);
  const remainingCount = Math.max(0, pending.items.length - visibleItems.length);

  const renderValueBadge = (
    val: string,
    kind: EditConfirmChangeItem["kind"],
    side: "before" | "after"
  ) => {
    if (kind === "bgColor") {
      if (!val) {
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            بدون لون
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
          <span
            className="w-3.5 h-3.5 rounded-sm border border-slate-400/70 shrink-0"
            style={{ backgroundColor: val }}
          />
          <span dir="ltr">{val}</span>
        </span>
      );
    }

    if (kind === "textColor") {
      if (!val) {
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            تلقائي
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
          <span
            className="w-4 h-4 rounded-sm border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-xs font-black bg-slate-50 dark:bg-slate-950"
            style={{ color: val }}
          >
            أ
          </span>
          <span dir="ltr">{val}</span>
        </span>
      );
    }

    return (
      <span
        className={`inline-block px-2 py-0.5 rounded-md text-[11.5px] font-semibold max-w-[160px] truncate ${
          side === "before"
            ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 line-through decoration-slate-400/60"
            : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70"
        }`}
        title={val || "فارغ"}
      >
        {val || "فارغ"}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[128] bg-slate-950/65 flex items-center justify-center p-4"
      onClick={onCancel}
      dir="rtl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.12 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <HeaderIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                {pending.title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold truncate">
                {pending.subtitle ||
                  `عدد التعديلات المقترحة: ${pending.items.length} · اضغط Enter للتأكيد السريع`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="اغلاق"
            title="اغلاق"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Before / After List */}
        <div className="p-3 overflow-y-auto flex-1">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <table className="w-full text-right border-collapse text-xs">
              <thead className="bg-emerald-600 dark:bg-emerald-700 text-white font-bold sticky top-0">
                <tr>
                  <th className="px-2 py-2 w-10 text-center">#</th>
                  <th className="px-3 py-2 w-44">الشحنة</th>
                  <th className="px-3 py-2 w-28">العمود</th>
                  <th className="px-3 py-2">قبل التعديل</th>
                  <th className="px-1 py-2 w-7 text-center" aria-hidden="true" />
                  <th className="px-3 py-2">بعد التعديل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900/50">
                {visibleItems.map((item, idx) => (
                  <tr
                    key={`${item.rowId}-${item.fieldLabel}-${idx}`}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-2 py-2 text-center font-mono font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]" title={item.label}>
                      {item.label}
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                      {item.fieldLabel}
                    </td>
                    <td className="px-3 py-2">
                      {renderValueBadge(item.beforeValue, item.kind, "before")}
                    </td>
                    <td className="px-1 py-2 text-center text-slate-400">
                      <ArrowLeft className="w-3.5 h-3.5 mx-auto" />
                    </td>
                    <td className="px-3 py-2">
                      {renderValueBadge(item.afterValue, item.kind, "after")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {remainingCount > 0 && (
            <p className="mt-2 text-center text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              + {remainingCount} تعديل إضافي سيتم تطبيقه بنفس الطريقة
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            إجمالي التعديلات: {pending.items.length}
          </span>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm shadow-emerald-600/20 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>تأكيد التعديل</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
