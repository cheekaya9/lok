import React, { useEffect } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Check, PaintBucket, PenLine, Type } from "lucide-react";
import { ModalHeader } from "../ui/ModalShell";
import {
  UI_BTN,
  UI_BTN_CANCEL,
  UI_MODAL_BACKDROP,
  UI_MODAL_SHELL,
} from "../ui/surfaceStyles";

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
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            بدون لون
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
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
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            تلقائي
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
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
        className={`inline-block px-2 py-0.5 rounded-lg text-[11px] font-semibold max-w-[160px] truncate ${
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
      className={`${UI_MODAL_BACKDROP} z-[128]`}
      onClick={onCancel}
      dir="rtl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.12 }}
        onClick={(e) => e.stopPropagation()}
        className={`${UI_MODAL_SHELL} max-w-2xl max-h-[82vh]`}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <ModalHeader
          icon={<HeaderIcon className="w-4 h-4" />}
          iconBoxClassName="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
          title={pending.title}
          subtitle={
            pending.subtitle ||
            `عدد التعديلات المقترحة: ${pending.items.length} · اضغط Enter للتأكيد السريع`
          }
          onClose={onCancel}
        />

        {/* Before / After List */}
        <div className="p-4 overflow-y-auto flex-1">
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
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            إجمالي التعديلات: {pending.items.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onConfirm}
              className={`${UI_BTN} bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>تأكيد التعديل</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className={UI_BTN_CANCEL}
            >
              إلغاء
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
