import { UI_MODAL_BACKDROP, UI_MODAL_SHELL } from "../ui/surfaceStyles";
import { ModalHeader } from "../ui/ModalShell";
import { RefreshCw, QrCode } from "lucide-react";
import React from "react";

export interface BulkActionChooserModalProps {
  setIsBulkActionChooserOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setIsQrModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBulkUpdateModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function BulkActionChooserModal({
  setIsBulkActionChooserOpen,
  setIsQrModalOpen,
  setIsBulkUpdateModalOpen,
}: BulkActionChooserModalProps) {
  return (
    <div
      className={`${UI_MODAL_BACKDROP} z-50`}
      onClick={() => setIsBulkActionChooserOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="اختيار إجراء التحديث الجماعي أو QR"
    >
      <div
        className={`${UI_MODAL_SHELL} max-w-md`}
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        <ModalHeader
          icon={<RefreshCw className="w-4 h-4" />}
          iconBoxClassName="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400"
          title="اختر طريقة التحديث"
          subtitle="مسح الباركود أو التحديث الجماعي للشحنات"
          onClose={() => setIsBulkActionChooserOpen(false)}
        />
    
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setIsBulkActionChooserOpen(false);
              setIsQrModalOpen(true);
            }}
            className="group p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 disabled:opacity-50 disabled:pointer-events-none transition-all flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-black text-emerald-800 dark:text-emerald-200">QR</div>
              <div className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-300/80 mt-0.5">
                مسح الشحنات بالموبايل
              </div>
            </div>
          </button>
    
          <button
            type="button"
            onClick={() => {
              setIsBulkActionChooserOpen(false);
              setIsBulkUpdateModalOpen(true);
            }}
            className="group p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/40 transition-all flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <RefreshCw className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-black text-indigo-800 dark:text-indigo-200">تحديث جماعي</div>
              <div className="text-[11px] font-medium text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                لصق القيم وتحديث الشحنات
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
