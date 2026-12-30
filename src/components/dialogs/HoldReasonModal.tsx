import { UI_MODAL_BACKDROP, UI_MODAL_SHELL, UI_MODAL_FOOTER, UI_BTN, UI_BTN_CANCEL } from "../ui/surfaceStyles";
import { ModalHeader } from "../ui/ModalShell";
import { PauseCircle, AlertCircle, Loader2 } from "lucide-react";
import React from "react";

export interface HoldReasonModalProps {
  isSubmittingHold: boolean;
  setIsHoldModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedRowIds: Set<number>;
  handleConfirmBulkHold: (e: React.FormEvent) => Promise<void>;
  holdReasonError: string;
  holdReasonInput: string;
  setHoldReasonInput: React.Dispatch<React.SetStateAction<string>>;
  setHoldReasonError: React.Dispatch<React.SetStateAction<string>>;
}

export function HoldReasonModal({
  isSubmittingHold,
  setIsHoldModalOpen,
  selectedRowIds,
  handleConfirmBulkHold,
  holdReasonError,
  holdReasonInput,
  setHoldReasonInput,
  setHoldReasonError,
}: HoldReasonModalProps) {
  return (
    <div
      className={`${UI_MODAL_BACKDROP} z-[115] font-sans`}
      dir="rtl"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSubmittingHold) {
          setIsHoldModalOpen(false);
        }
      }}
    >
      <div className={`${UI_MODAL_SHELL} max-w-md`}>
        <ModalHeader
          icon={<PauseCircle className="w-5 h-5" />}
          iconBoxClassName="bg-amber-500/15 text-amber-600 dark:text-amber-400"
          title="تحويل الشحنات إلى «معلق»"
          subtitle={`سيتم تعليق ${selectedRowIds.size.toLocaleString("en-US")} شحنة محددة وتسجيل السبب في سجل التغييرات`}
          closeDisabled={isSubmittingHold}
          onClose={() => setIsHoldModalOpen(false)}
        />
    
        <form onSubmit={handleConfirmBulkHold}>
          <div className="p-4 space-y-4">
            {holdReasonError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{holdReasonError}</span>
              </div>
            )}
    
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                سبب التعليق <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                autoFocus
                value={holdReasonInput}
                onChange={(e) => {
                  setHoldReasonInput(e.target.value);
                  if (holdReasonError) setHoldReasonError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && !isSubmittingHold) {
                    e.stopPropagation();
                    setIsHoldModalOpen(false);
                  }
                }}
                disabled={isSubmittingHold}
                placeholder="اكتب سبب تحويل الشحنات إلى معلق..."
                className="w-full px-3 py-2 rounded-xl text-sm font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none disabled:opacity-60"
              />
            </div>
          </div>
    
          <div className={UI_MODAL_FOOTER}>
            <button
              type="submit"
              disabled={isSubmittingHold}
              className={`${UI_BTN} bg-amber-600 hover:bg-amber-700 text-white shadow-sm`}
            >
              {isSubmittingHold ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-3.5 h-3.5" />
                  <span>تأكيد التعليق وتسجيل السبب</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsHoldModalOpen(false)}
              disabled={isSubmittingHold}
              className={UI_BTN_CANCEL}
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
