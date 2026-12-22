import React from "react";
import { motion } from "motion/react";
import { UserCheck, X } from "lucide-react";

interface SupervisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  tempSupervisorName: string;
  setTempSupervisorName: (name: string) => void;
  setEmployeeName: (name: string) => void;
  supervisorNameRef: React.MutableRefObject<string>;
  supervisorPendingAction: (() => void) | null;
  setSupervisorPendingAction: (action: (() => void) | null) => void;
}

export const SupervisorModal: React.FC<SupervisorModalProps> = ({
  isOpen,
  onClose,
  tempSupervisorName,
  setTempSupervisorName,
  setEmployeeName,
  supervisorNameRef,
  supervisorPendingAction,
  setSupervisorPendingAction,
}) => {
  if (!isOpen) return null;

  const handleConfirm = () => {
    const trimmed = tempSupervisorName.trim();
    if (!trimmed) {
      alert("برجاء إدخال اسم المشرف للمتابعة.");
      return;
    }
    setEmployeeName(trimmed);
    localStorage.setItem("fatori_employee_name", trimmed);
    supervisorNameRef.current = trimmed;
    onClose();
    if (supervisorPendingAction) {
      setSupervisorPendingAction(null);
      supervisorPendingAction();
    }
  };

  const handleCancel = () => {
    onClose();
    setSupervisorPendingAction(null);
  };

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur shadow-2xl z-[55] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.12 }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col"
      >
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
          <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-500 shrink-0" />
            مطلوب اسم المشرف لإتمام العملية
          </h3>
          <button
            type="button"
            aria-label="اغلاق"
            title="اغلاق"
            onClick={handleCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        
        <div className="p-6 space-y-4 text-right" dir="rtl">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            هذه العملية تتطلب إدخال اسم المشرف لحرصنا على حفظ سجل الفواتير والمعدلين بشكل دقيق. يرجى إدخال اسمك الكريم للمتابعة:
          </p>
          
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">اسم المشرف الثنائي أو الثلاثي:</label>
            <input 
              type="text" 
              value={tempSupervisorName}
              onChange={(e) => setTempSupervisorName(e.target.value)}
              placeholder="مثال: أحمد محمد"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-s text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-bold text-right"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleConfirm();
                }
              }}
            />
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-end gap-2.5" dir="rtl">
          <button
            onClick={handleConfirm}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black shadow-lg shadow-blue-500/15 transition-all border-0 cursor-pointer"
          >
            حفظ وإتمام العملية
          </button>
        </div>
      </motion.div>
    </div>
  );
};
