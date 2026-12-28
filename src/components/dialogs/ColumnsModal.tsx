import React from "react";
import { Columns, ArrowUp, ArrowDown } from "lucide-react";
import { ColumnConfig } from "../../types";
import { ModalHeader } from "../ui/ModalShell";
import {
  UI_BTN,
  UI_BTN_CANCEL,
  UI_MODAL_BACKDROP,
  UI_MODAL_FOOTER,
  UI_MODAL_SHELL,
} from "../ui/surfaceStyles";

interface ColumnsModalProps {
  isOpen: boolean;
  onClose: () => void;
  colConfigs: ColumnConfig[];
  toggleColumnVisible: (key: string) => void;
  moveColumnOrder: (index: number, direction: number) => void;
  setColConfigs: (configs: ColumnConfig[]) => void;
}

export const ColumnsModal: React.FC<ColumnsModalProps> = ({
  isOpen,
  onClose,
  colConfigs,
  toggleColumnVisible,
  moveColumnOrder,
  setColConfigs,
}) => {
  if (!isOpen) return null;

  return (
    <div className={`${UI_MODAL_BACKDROP} z-50`} dir="rtl">
      <div className={`${UI_MODAL_SHELL} max-w-md max-h-[85vh]`} role="dialog" aria-modal="true">
        <ModalHeader
          icon={<Columns className="w-4 h-4" />}
          iconBoxClassName="bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
          title="تعديل وتنسيق الأعمدة"
          subtitle="اختر الأعمدة الظاهرة ورتبها لسهولة الاستعراض"
          onClose={onClose}
        />

        <div className="p-4 overflow-y-auto space-y-1.5 flex-1 max-h-[50vh]">
          {colConfigs.map((col, index) => (
            <div key={col.key} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-200/80 dark:border-slate-800">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={col.visible}
                  onChange={() => toggleColumnVisible(col.key)}
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{col.label}</span>
              </label>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveColumnOrder(index, -1)}
                  disabled={index === 0}
                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                  title="تحريك للأعلى"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveColumnOrder(index, 1)}
                  disabled={index === colConfigs.length - 1}
                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                  title="تحريك للأسفل"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className={UI_MODAL_FOOTER} dir="rtl">
          <button
            type="button"
            onClick={() => {
              const reset = colConfigs.map(c => ({ ...c, visible: true }));
              setColConfigs(reset);
            }}
            className={`${UI_BTN} bg-blue-600 hover:bg-blue-700 text-white`}
          >
            إظهار جميع الأعمدة
          </button>
          <button
            type="button"
            onClick={onClose}
            className={UI_BTN_CANCEL}
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
