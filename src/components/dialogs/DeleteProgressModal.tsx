import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { InvoiceRow } from "../../types";
import { ModalHeader } from "../ui/ModalShell";
import {
  UI_BTN,
  UI_BTN_CANCEL,
  UI_MODAL_BACKDROP,
  UI_MODAL_SHELL,
} from "../ui/surfaceStyles";

export type DeleteProgressPhase =
  | "fetching"
  | "deleting"
  | "verifying"
  | "success"
  | "error";

export interface DeleteProgressState {
  isOpen: boolean;
  phase: DeleteProgressPhase;
  total: number;
  processed: number;
  deletedCount: number;
  failedCount: number;
  statusText: string;
  errors: string[];
  remainingRows: InvoiceRow[];
}

interface DeleteProgressModalProps {
  state: DeleteProgressState;
  onClose: () => void;
  onRetryRemaining: () => void;
}

export const DeleteProgressModal: React.FC<DeleteProgressModalProps> = ({
  state,
  onClose,
  onRetryRemaining,
}) => {
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const isRunning =
    state.phase === "fetching" ||
    state.phase === "deleting" ||
    state.phase === "verifying";

  // Reset confirmation prompt when modal opens/closes or succeeds
  useEffect(() => {
    if (!state.isOpen || state.phase === "success") {
      setShowCloseConfirm(false);
    }
  }, [state.isOpen, state.phase]);

  // Warn before closing/reloading browser tab while deletion is in progress
  useEffect(() => {
    if (!state.isOpen || !isRunning) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [state.isOpen, isRunning]);

  // Escape closes immediately after confirmed deletion; otherwise shows confirmation/protection banner
  useEffect(() => {
    if (!state.isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (state.phase === "success") {
          setShowCloseConfirm(false);
          onClose();
        } else {
          setShowCloseConfirm(true);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state.isOpen, state.phase, onClose]);

  if (!state.isOpen) return null;

  const progressPct = (() => {
    if (state.phase === "success") return 100;
    if (state.total <= 0) return 0;
    if (state.phase === "fetching") {
      return Math.min(25, Math.round((state.processed / state.total) * 25));
    }
    if (state.phase === "deleting") {
      return Math.min(90, 25 + Math.round((state.processed / state.total) * 65));
    }
    if (state.phase === "verifying") {
      return 95;
    }
    return Math.min(100, Math.round((state.deletedCount / state.total) * 100));
  })();

  const handleRequestClose = () => {
    if (state.phase === "success") {
      setShowCloseConfirm(false);
      onClose();
      return;
    }
    setShowCloseConfirm(true);
  };

  const confirmCloseAllowed = !isRunning;

  return (
    <div
      className={`${UI_MODAL_BACKDROP} z-[140]`}
      dir="rtl"
    >
      <div
        className={`${UI_MODAL_SHELL} max-w-lg text-right`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <ModalHeader
          icon={
            state.phase === "success" ? (
              <ShieldCheck className="w-5 h-5" />
            ) : state.phase === "error" ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <Loader2 className="w-5 h-5 animate-spin" />
            )
          }
          iconBoxClassName={
            state.phase === "success"
              ? "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300"
              : state.phase === "error"
              ? "bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300"
              : "bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300"
          }
          title={
            state.phase === "success"
              ? "تم الحذف والتحقق بأمان"
              : state.phase === "error"
              ? "تعذر إتمام أو تأكيد الحذف"
              : "جاري الحذف والتحقق من قاعدة البيانات"
          }
          subtitle={state.statusText}
          onClose={handleRequestClose}
          closeLabel="إغلاق النافذة"
          className={
            state.phase === "success"
              ? "bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70"
              : state.phase === "error"
              ? "bg-rose-50/80 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70"
              : ""
          }
        />

        {/* Body */}
        <div className="p-4 space-y-4">
          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-blue-500" />
                <span>
                  {state.phase === "fetching" && "المرحلة 1/3: تحضير النسخة الاحتياطية"}
                  {state.phase === "deleting" && "المرحلة 2/3: تنفيذ الحذف في القاعدة"}
                  {state.phase === "verifying" && "المرحلة 3/3: التحقق النهائي من القاعدة"}
                  {state.phase === "success" && "اكتمل التحقق من قاعدة البيانات"}
                  {state.phase === "error" && "توقفت العملية مع وجود ملاحظات"}
                </span>
              </span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                {progressPct.toLocaleString("en-US")}%
              </span>
            </div>

            <div className="w-full h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  state.phase === "success"
                    ? "bg-emerald-500"
                    : state.phase === "error"
                    ? "bg-rose-500"
                    : state.phase === "verifying"
                    ? "bg-indigo-500"
                    : "bg-blue-600"
                }`}
                style={{ width: `${Math.max(isRunning ? 4 : 0, progressPct)}%` }}
              />
            </div>
          </div>

          {/* Counters */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <span className="block text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                الإجمالي
              </span>
              <span className="block text-base font-black text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                {state.total.toLocaleString("en-US")}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60">
              <span className="block text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                تم الحذف والتأكيد
              </span>
              <span className="block text-base font-black text-emerald-700 dark:text-emerald-300 font-mono tabular-nums mt-0.5">
                {state.deletedCount.toLocaleString("en-US")}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/60">
              <span className="block text-[10.5px] font-bold text-rose-700 dark:text-rose-300">
                متبقي / خطأ
              </span>
              <span className="block text-base font-black text-rose-700 dark:text-rose-300 font-mono tabular-nums mt-0.5">
                {state.failedCount.toLocaleString("en-US")}
              </span>
            </div>
          </div>

          {/* Running Notice */}
          {isRunning && (
            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-[11.5px] font-bold text-amber-800 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                يرجى عدم إغلاق أو تحديث الصفحة. لن تُغلق هذه النافذة ولن تُزال الشحنات من الجدول إلا بعد التأكد من حذفها بأمان من قاعدة البيانات.
              </span>
            </div>
          )}

          {/* Success Banner */}
          {state.phase === "success" && (
            <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                تم التحقق مباشرة من قاعدة البيانات: جميع الشحنات المحددة (
                <span className="font-mono">{state.deletedCount.toLocaleString("en-US")}</span>
                ) حُذفت بالكامل ولا توجد لها بقايا في اليومية.
              </span>
            </div>
          )}

          {/* Error Details */}
          {state.errors.length > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-rose-700 dark:text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>تفاصيل الأخطاء ({state.errors.length.toLocaleString("en-US")})</span>
              </div>
              <ul className="space-y-1 max-h-36 overflow-y-auto text-[11px] font-semibold text-rose-700 dark:text-rose-200 list-disc pr-4 leading-relaxed">
                {state.errors.map((err, idx) => (
                  <li key={idx} className="break-words">
                    {err}
                  </li>
                ))}
              </ul>
              {state.remainingRows.length > 0 && (
                <p className="text-[11px] font-bold text-rose-800 dark:text-rose-300 pt-1 border-t border-rose-200/70 dark:border-rose-800/60">
                  تم الإبقاء على{" "}
                  <span className="font-mono">
                    {state.remainingRows.length.toLocaleString("en-US")}
                  </span>{" "}
                  شحنة داخل الجدول لأن حذفها لم يُؤكّد بعد في قاعدة البيانات.
                </p>
              )}
            </div>
          )}

          {/* Close Confirmation Banner */}
          {showCloseConfirm && (
            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-600 space-y-2.5">
              <div className="flex items-start gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  {isRunning
                    ? "عملية الحذف والتحقق من قاعدة البيانات لا تزال جارية الآن. لا يمكن إغلاق النافذة قبل التأكد من الحذف بأمان لحماية بياناتك."
                    : state.phase === "error"
                    ? "هل أنت متأكد من إغلاق هذه النافذة؟ الشحنات التي لم يُؤكّد حذفها ستبقى موجودة في الجدول ولن تُفقد."
                    : "هل أنت متأكد من إغلاق نافذة تأكيد الحذف؟"}
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                {confirmCloseAllowed && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowCloseConfirm(false);
                      onClose();
                    }}
                    className={`${UI_BTN} bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90`}
                  >
                    تأكيد الإغلاق
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCloseConfirm(false)}
                  className={UI_BTN_CANCEL}
                >
                  {isRunning ? "متابعة الانتظار" : "إلغاء"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-end gap-2 shrink-0">
          {state.phase === "error" && state.remainingRows.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setShowCloseConfirm(false);
                onRetryRemaining();
              }}
              className={`${UI_BTN} bg-rose-600 hover:bg-rose-700 text-white shadow-sm`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                إعادة محاولة المتبقي ({state.remainingRows.length.toLocaleString("en-US")})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRequestClose}
            className={`${UI_BTN} ${
              state.phase === "success"
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                : isRunning
                ? "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700"
                : "bg-slate-800 hover:bg-slate-900 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 shadow-sm"
            }`}
          >
            <X className="w-3.5 h-3.5" />
            <span>إغلاق</span>
          </button>
        </div>
      </div>
    </div>
  );
};
