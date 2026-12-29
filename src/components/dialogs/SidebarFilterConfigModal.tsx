import { UI_MODAL_BACKDROP, UI_MODAL_SHELL, UI_MODAL_FOOTER, UI_BTN } from "../ui/surfaceStyles";
import { ModalHeader } from "../ui/ModalShell";
import { Settings, ChevronUp, ChevronDown } from "lucide-react";
import React from "react";

export interface SidebarFilterConfigModalProps {
  setIsSidebarConfigOpen: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarTabsConfig: Array<{ key: string; label: string; visible: boolean }>;
  setSidebarTabsConfig: React.Dispatch<React.SetStateAction<Array<{ key: string; label: string; visible: boolean }>>>;
}

export function SidebarFilterConfigModal({
  setIsSidebarConfigOpen,
  sidebarTabsConfig,
  setSidebarTabsConfig,
}: SidebarFilterConfigModalProps) {
  return (
    <div
      className={`${UI_MODAL_BACKDROP} z-[120]`}
      dir="rtl"
      onClick={() => setIsSidebarConfigOpen(false)}
    >
      <div
        className={`${UI_MODAL_SHELL} max-w-sm text-right`}
        onClick={(e) => e.stopPropagation()}
      >
        <ModalHeader
          icon={<Settings className="w-4 h-4" />}
          iconBoxClassName="bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
          title="تخصيص الفلاتر الجانبية"
          subtitle="اختر الفلاتر الظاهرة ورتبها"
          onClose={() => setIsSidebarConfigOpen(false)}
        />
    
        <div className="p-4 space-y-1.5 max-h-[350px] overflow-y-auto">
          {sidebarTabsConfig.map((tab, idx) => (
            <div
              key={tab.key}
              className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-900 text-xs hover:border-slate-250 dark:hover:border-slate-800 transition-all"
            >
              <label className="flex items-center gap-2 cursor-pointer select-none font-bold text-slate-800 dark:text-slate-100 text-[13px]">
                <input
                  type="checkbox"
                  checked={tab.visible}
                  onChange={(e) => {
                    const copy = [...sidebarTabsConfig];
                    copy[idx].visible = e.target.checked;
                    setSidebarTabsConfig(copy);
                  }}
                  className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span>{tab.label}</span>
              </label>
    
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    const copy = [...sidebarTabsConfig];
                    const temp = copy[idx];
                    copy[idx] = copy[idx - 1];
                    copy[idx - 1] = temp;
                    setSidebarTabsConfig(copy);
                  }}
                  className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-550 disabled:opacity-30 cursor-pointer transition-all hover:scale-105 active:scale-95"
                  title="ترتيب لأعلى"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sidebarTabsConfig.length - 1}
                  onClick={() => {
                    const copy = [...sidebarTabsConfig];
                    const temp = copy[idx];
                    copy[idx] = copy[idx + 1];
                    copy[idx + 1] = temp;
                    setSidebarTabsConfig(copy);
                  }}
                  className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-550 disabled:opacity-30 cursor-pointer transition-all hover:scale-105 active:scale-95"
                  title="ترتيب لأسفل"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
    
        <div className={UI_MODAL_FOOTER}>
          <button
            type="button"
            onClick={() => setIsSidebarConfigOpen(false)}
            className={`${UI_BTN} bg-blue-600 hover:bg-blue-700 text-white`}
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
}
