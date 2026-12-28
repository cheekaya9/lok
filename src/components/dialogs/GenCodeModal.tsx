import React from "react";
import { motion } from "motion/react";
import { CheckCircle, Sparkles } from "lucide-react";
import { ModalHeader } from "../ui/ModalShell";
import {
  UI_BTN,
  UI_BTN_CANCEL,
  UI_MODAL_BACKDROP,
  UI_MODAL_FOOTER,
  UI_MODAL_SHELL,
} from "../ui/surfaceStyles";

interface GenCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  isGenCodeAlert: boolean;
  genCodeSuccessCount: number;
  genCodeTargetCount: number;
  executeCodeGeneration: () => void;
  setGenCodeSuccessCount: (count: number) => void;
}

export const GenCodeModal: React.FC<GenCodeModalProps> = ({
  isOpen,
  onClose,
  isGenCodeAlert,
  genCodeSuccessCount,
  genCodeTargetCount,
  executeCodeGeneration,
  setGenCodeSuccessCount,
}) => {
  if (!isOpen) return null;

  return (
    <div className={`${UI_MODAL_BACKDROP} z-[105]`} dir="rtl">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`${UI_MODAL_SHELL} max-w-md`}
        role="dialog"
        aria-modal="true"
        dir="rtl"
      >
        {isGenCodeAlert ? (
          <>
            <ModalHeader
              icon={<CheckCircle className="w-4 h-4" />}
              iconBoxClassName="bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400"
              title={genCodeSuccessCount > 0 ? "اكتمل توليد الأكواد بنجاح" : "حالة أكواد الشحنات"}
              subtitle="تقرير حالة الأكواد الفريدة والتسلسل"
              onClose={() => {
                onClose();
                setGenCodeSuccessCount(0);
              }}
              className="bg-emerald-50/40 dark:bg-emerald-950/20"
            />

            <div className="p-4 text-right space-y-3">
              {genCodeSuccessCount > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                    تم بنجاح توليد <span className="font-mono text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">{genCodeSuccessCount}</span> كود شحن فريد ومميز للشحنات التي تفتقده في الجدول الحالي.
                  </p>
                  <p className="text-[11px] text-emerald-700/90 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/40 p-3 rounded-xl leading-relaxed">
                    ✓ تم حفظ التعديلات وتحديث قاعدة البيانات المحلية بنجاح لمنع حدوث التكرار!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                    كل الشحنات والفواتير الحالية مجهزة بكود شحن فريد وتملك تسلسلاً خاصاً بها بالفعل!
                  </p>
                  <p className="text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 p-3 rounded-xl leading-relaxed">
                    💡 لا توجد شحنات خالية من الأكواد بالجدول لتوليد أكواد لها.
                  </p>
                </div>
              )}
            </div>

            <div className={UI_MODAL_FOOTER} dir="rtl">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setGenCodeSuccessCount(0);
                }}
                className={`${UI_BTN} bg-slate-800 hover:bg-slate-700 text-white`}
              >
                موافق، فهمت
              </button>
            </div>
          </>
        ) : (
          <>
            <ModalHeader
              icon={<Sparkles className="w-4 h-4" />}
              iconBoxClassName="bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400"
              title="توليد أكواد شحنات تلقائية"
              subtitle="توليد تسلسلات فريدة للشحنات الخالية من الكود"
              onClose={onClose}
              className="bg-blue-50/40 dark:bg-blue-950/20"
            />

            <div className="p-4 text-right space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                أنت على وشك توليد أكواد شحنات تلقائية فريدة ومميزة لـ <span className="font-mono text-blue-600 dark:text-blue-400 font-extrabold text-sm">{genCodeTargetCount}</span> شحنة لا تحتوي على كود في الجدول الحالي.
              </p>
              <p className="text-[11px] text-blue-800 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/30 p-3 rounded-xl leading-relaxed">
                ⚙️ <strong>كيف تعمل هذه الميزة؟</strong> يتم تعيين مفتاح <strong>id</strong> الخاص بكل شحنة في قاعدة البيانات ليكون هو كود الشحنة الفريد الخاص بها تلقائياً لمنع التكرار وتسهيل البحث والمسح والطباعة.
              </p>
            </div>

            <div className={UI_MODAL_FOOTER} dir="rtl">
              <button
                type="button"
                onClick={executeCodeGeneration}
                className={`${UI_BTN} bg-blue-600 hover:bg-blue-500 text-white shadow-sm`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>تأكيد توليد الأكواد الآن</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className={UI_BTN_CANCEL}
              >
                إلغاء
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};
