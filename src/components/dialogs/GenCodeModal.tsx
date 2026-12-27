import React from "react";
import { motion } from "motion/react";
import { CheckCircle, Sparkles, X } from "lucide-react";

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
    <div className="fixed inset-0 bg-black/72 z-[105] flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col"
        dir="rtl"
      >
        {isGenCodeAlert ? (
          // Alert View (Success or Information)
          <>
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                  <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                    {genCodeSuccessCount > 0 ? "اكتمل توليد الأكواد بنجاح" : "حالة أكواد الشحنات"}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">تقرير حالة الأكواد الفريدة والتسلسل</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="اغلاق"
                title="اغلاق"
                onClick={() => {
                  onClose();
                  setGenCodeSuccessCount(0);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 text-right font-sans space-y-3.5">
              {genCodeSuccessCount > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-semibold">
                    تم بنجاح توليد <span className="font-mono text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">{genCodeSuccessCount}</span> كود شحن فريد ومميز للشحنات التي تفتقده في الجدول الحالي.
                  </p>
                  <p className="text-[11px] text-emerald-700/90 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 p-3 rounded-xl leading-relaxed">
                    ✓ تم حفظ التعديلات وتحديث قاعدة البيانات المحلية بنجاح لمنع حدوث التكرار!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-semibold">
                    كل الشحنات والفواتير الحالية مجهزة بكود شحن فريد وتملك تسلسلاً خاصاً بها بالفعل!
                  </p>
                  <p className="text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-850 p-3 rounded-xl leading-relaxed">
                    💡 لا توجد شحنات خالية من الأكواد بالجدول لتوليد أكواد لها.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-150 dark:border-slate-850/50 flex items-center justify-end" dir="rtl">
              <button
                onClick={() => {
                  onClose();
                  setGenCodeSuccessCount(0);
                }}
                className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-black shadow-lg cursor-pointer border-0"
              >
                موافق، فهمت
              </button>
            </div>
          </>
        ) : (
          // Confirmation View (To actually run code generation)
          <>
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-blue-50/40 dark:bg-blue-950/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">توليد أكواد شحنات تلقائية</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">توليد تسلسلات فريدة للشحنات الخالية من الكود</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="اغلاق"
                title="اغلاق"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 text-right font-sans space-y-3.5">
              <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-semibold">
                أنت على وشك توليد أكواد شحنات تلقائية فريدة ومميزة لـ <span className="font-mono text-blue-600 dark:text-blue-400 font-extrabold text-sm">{genCodeTargetCount}</span> شحنة لا تحتوي على كود في الجدول الحالي.
              </p>
              <p className="text-[11px] text-blue-800 dark:text-blue-455 bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100 dark:border-blue-900/30 p-3 rounded-xl leading-relaxed">
                ⚙️ <strong>كيف تعمل هذه الميزة؟</strong> يتم تعيين مفتاح <strong>id</strong> الخاص بكل شحنة في قاعدة البيانات ليكون هو كود الشحنة الفريد الخاص بها تلقائياً لمنع التكرار وتسهيل البحث والمسح والطباعة.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-150 dark:border-slate-850/50 flex items-center justify-end gap-3" dir="rtl">
              <button
                onClick={executeCodeGeneration}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black shadow-lg shadow-blue-550/15 cursor-pointer border-0 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>تأكيد توليد الأكواد الآن</span>
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};
