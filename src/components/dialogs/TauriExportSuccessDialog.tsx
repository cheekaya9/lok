import { UI_MODAL_BACKDROP, UI_MODAL_SHELL, UI_MODAL_FOOTER, UI_BTN, UI_BTN_CANCEL } from "../ui/surfaceStyles";
import { motion } from "motion/react";
import { ModalHeader } from "../ui/ModalShell";
import { FileSpreadsheet } from "lucide-react";
import { openExportFolder } from "../../utils/tauriExport";
import React from "react";

export interface TauriExportSuccessDialogProps {
  setShowTauriSuccessAlert: React.Dispatch<React.SetStateAction<boolean>>;
  tauriExportResult: any | null;
}

export function TauriExportSuccessDialog({
  setShowTauriSuccessAlert,
  tauriExportResult,
}: TauriExportSuccessDialogProps) {
  return (
    <div className={`${UI_MODAL_BACKDROP} z-50`}>
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className={`${UI_MODAL_SHELL} max-w-lg text-right leading-relaxed`}
        dir="rtl"
      >
        <ModalHeader
          icon={<FileSpreadsheet className="w-5 h-5" />}
          iconBoxClassName="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
          title="تم التصدير بنجاح"
          subtitle="تم حفظ وتصدير كافة ملفات الإكسل بكفاءة عالية على جهازك"
          onClose={() => setShowTauriSuccessAlert(false)}
        />
    
        <div className="p-4 space-y-4 text-xs font-sans">
          <div className="space-y-2 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-1">
              <span className="font-extrabold text-slate-700 dark:text-slate-300 min-w-[90px]">المجلد الداخلي:</span>
              <span className="text-slate-900 dark:text-slate-100 font-mono break-all text-left flex-1" dir="ltr">
                {tauriExportResult.export_folder_path}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-slate-700 dark:text-slate-300 min-w-[90px]">مسار سطح المكتب:</span>
              <span className="text-slate-900 dark:text-slate-100 font-mono break-all text-left flex-1" dir="ltr">
                {tauriExportResult.desktop_path}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-slate-700 dark:text-slate-300 min-w-[90px]">عدد الملفات:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {tauriExportResult.file_count} ملفات
              </span>
            </div>
          </div>
    
          <div>
            <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-2">الملفات التي تم تصديرها:</h4>
            <div className="max-h-36 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-950">
              {tauriExportResult.file_names.map((name: string, idx: number) => {
                const sizeKB = ((tauriExportResult.file_sizes[idx] || 0) / 1024).toFixed(1);
                return (
                  <div key={idx} className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800/40">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{name}</span>
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">{sizeKB} KB</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
    
        <div className={UI_MODAL_FOOTER}>
          <button
            type="button"
            onClick={() => {
              if (tauriExportResult?.export_folder_path) {
                openExportFolder(tauriExportResult.export_folder_path).catch((err) => {
                  alert("فشل فتح المجلد: " + err.message);
                });
              }
            }}
            className={`${UI_BTN} bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm`}
          >
            📁 فتح المجلد
          </button>
          <button
            type="button"
            onClick={() => setShowTauriSuccessAlert(false)}
            className={UI_BTN_CANCEL}
          >
            إغلاق
          </button>
        </div>
      </motion.div>
    </div>
  );
}
