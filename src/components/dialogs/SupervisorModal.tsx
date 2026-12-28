import React from "react";
import { motion } from "motion/react";
import { UserCheck } from "lucide-react";
import { ModalHeader } from "../ui/ModalShell";
import {
  UI_BTN,
  UI_BTN_CANCEL,
  UI_INPUT,
  UI_MODAL_BACKDROP,
  UI_MODAL_FOOTER,
  UI_MODAL_SHELL,
} from "../ui/surfaceStyles";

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
    <div className={`${UI_MODAL_BACKDROP} z-[55]`} dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.12 }}
        className={`${UI_MODAL_SHELL} max-w-md`}
        role="dialog"
        aria-modal="true"
      >
        <ModalHeader
          icon={<UserCheck className="w-4 h-4" />}
          iconBoxClassName="bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
          title="مطلوب اسم المشرف لإتمام العملية"
          subtitle="لحفظ سجل الفواتير والتعديلات باسم المسؤول"
          onClose={handleCancel}
        />

        <div className="p-4 space-y-3 text-right" dir="rtl">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            هذه العملية تتطلب إدخال اسم المشرف لحرصنا على حفظ سجل الفواتير والمعدلين بشكل دقيق. يرجى إدخال اسمك الكريم للمتابعة:
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">اسم المشرف الثنائي أو الثلاثي:</label>
            <input
              type="text"
              value={tempSupervisorName}
              onChange={(e) => setTempSupervisorName(e.target.value)}
              placeholder="مثال: أحمد محمد"
              className={`${UI_INPUT} w-full font-bold text-right`}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleConfirm();
                }
              }}
            />
          </div>
        </div>

        <div className={UI_MODAL_FOOTER} dir="rtl">
          <button
            type="button"
            onClick={handleConfirm}
            className={`${UI_BTN} bg-blue-600 hover:bg-blue-500 text-white shadow-sm`}
          >
            حفظ وإتمام العملية
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className={UI_BTN_CANCEL}
          >
            إلغاء
          </button>
        </div>
      </motion.div>
    </div>
  );
};
