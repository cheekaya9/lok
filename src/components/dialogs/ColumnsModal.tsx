import React from "react";
import { X, Columns, ArrowUp, ArrowDown } from "lucide-react";
import { ColumnConfig } from "../../types";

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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-b border-zinc-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800 dark:text-white flex items-center gap-1.5">
              <Columns className="w-4 h-4 text-blue-500" />
              تعديل وتنسيق الأعمدة
            </h3>
            <p className="text-[10px] text-slate-500">اختر الأعمدة الظاهرة ورتبها لسهولة الاستعراض</p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            title="إغلاق"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-1.5 flex-1 max-h-[50vh]">
          {colConfigs.map((col, index) => (
            <div key={col.key} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-850/50">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={col.visible}
                  onChange={() => toggleColumnVisible(col.key)}
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                />
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{col.label}</span>
              </label>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => moveColumnOrder(index, -1)}
                  disabled={index === 0}
                  className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-colors"
                  title="تحريك للأعلى"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => moveColumnOrder(index, 1)}
                  disabled={index === colConfigs.length - 1}
                  className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-colors"
                  title="تحريك للأسفل"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-start items-center bg-slate-50 dark:bg-slate-950/20">
          <button
            onClick={() => {
              const reset = colConfigs.map(c => ({ ...c, visible: true }));
              setColConfigs(reset);
            }}
            className="text-xs text-blue-600 hover:underline font-bold"
          >
            إظهار جميع الأعمدة
          </button>
        </div>
      </div>
    </div>
  );
};
