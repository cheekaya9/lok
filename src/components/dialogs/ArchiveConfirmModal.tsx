import { UI_MODAL_BACKDROP, UI_MODAL_SHELL, UI_MODAL_FOOTER, UI_BTN, UI_BTN_CANCEL } from "../ui/surfaceStyles";
import { motion } from "motion/react";
import { ModalHeader } from "../ui/ModalShell";
import { Archive, ArchiveRestore, AlertTriangle } from "lucide-react";
import React from "react";

export interface ArchiveConfirmModalProps {
  /** true = أرشفة الشحنات، false = إلغاء أرشفة (الاسترجاع من الأرشيف) */
  archiving: boolean;
  count: number;
  setIsArchiveConfirmOpen: React.Dispatch<React.SetStateAction<boolean>>;
  executeBulkArchive: () => Promise<void>;
}

export function ArchiveConfirmModal({
  archiving,
  count,
  setIsArchiveConfirmOpen,
  executeBulkArchive,
}: ArchiveConfirmModalProps) {
  const Icon = archiving ? Archive : ArchiveRestore;
  const n = count.toLocaleString("en-US");
  return (
    <div
      className={`${UI_MODAL_BACKDROP} z-[125]`}
      onClick={() => setIsArchiveConfirmOpen(false)}
      dir="rtl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.12 }}
        onClick={(e) => e.stopPropagation()}
        className={`${UI_MODAL_SHELL} max-w-md text-right`}
      >
        <ModalHeader
          icon={<Icon className="w-4 h-4" />}
          iconBoxClassName="bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300"
          title={archiving ? "تأكيد أرشفة الشحنات المحددة" : "تأكيد إلغاء أرشفة الشحنات المحددة"}
          subtitle={archiving ? "نقل الشحنات من اليوميات النشطة إلى الأرشيف" : "إرجاع الشحنات من الأرشيف إلى اليوميات النشطة"}
          closeLabel="اغلاق"
          onClose={() => setIsArchiveConfirmOpen(false)}
        />

        <div className="p-4 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <div
            role="alert"
            className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 text-[11.5px] font-bold"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {archiving
                ? "تحذير: ستختفي هذه الشحنات من اليوميات النشطة والإحصائيات والحسابات، وتظهر فقط عند اختيار «مؤرشفة» من أعلى الصفحة."
                : "تحذير: ستعود هذه الشحنات إلى اليوميات النشطة وتدخل من جديد في الإحصائيات والحسابات."}
            </span>
          </div>
          <p className="font-bold">
            {archiving ? "هل أنت متأكد من أرشفة " : "هل أنت متأكد من إلغاء أرشفة "}
            <span className="font-mono text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40">
              {n}
            </span>{" "}
            شحنة؟
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            الأرشفة لا تحذف أي بيانات، ويمكنك التراجع عنها في أي وقت من وضع «مؤرشفة».
          </p>
        </div>

        <div className={UI_MODAL_FOOTER}>
          <button
            type="button"
            onClick={() => executeBulkArchive()}
            className={`${UI_BTN} bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{archiving ? `تأكيد الأرشفة (${n})` : `تأكيد إلغاء الأرشفة (${n})`}</span>
          </button>
          <button type="button" onClick={() => setIsArchiveConfirmOpen(false)} className={UI_BTN_CANCEL}>
            إلغاء
          </button>
        </div>
      </motion.div>
    </div>
  );
}
