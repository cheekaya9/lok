import React from "react";
import { BarChart3, ArrowUp, ArrowDown } from "lucide-react";
import { StatCardConfig } from "../../types";
import { ModalHeader } from "../ui/ModalShell";
import {
  UI_BTN,
  UI_BTN_CANCEL,
  UI_MODAL_BACKDROP,
  UI_MODAL_FOOTER,
  UI_MODAL_SHELL,
} from "../ui/surfaceStyles";

interface StatCardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  statCardsConfig: StatCardConfig[];
  setStatCardsConfig: (configs: StatCardConfig[]) => void;
  initialStatCards: StatCardConfig[];
}

export const StatCardsModal: React.FC<StatCardsModalProps> = ({
  isOpen,
  onClose,
  statCardsConfig,
  setStatCardsConfig,
  initialStatCards,
}) => {
  if (!isOpen) return null;

  return (
    <div className={`${UI_MODAL_BACKDROP} z-50`} dir="rtl">
      <div className={`${UI_MODAL_SHELL} max-w-md max-h-[85vh]`} role="dialog" aria-modal="true">
        <ModalHeader
          icon={<BarChart3 className="w-4 h-4" />}
          iconBoxClassName="bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
          title="خيارات ترتيب وعرض كروت الإحصائيات"
          subtitle="تحكّم في ظهور وترتيب كروت الإحصائيات"
          onClose={onClose}
        />

        <div className="p-4 overflow-y-auto space-y-1.5 flex-1 max-h-[50vh]">
          {statCardsConfig.map((card, index) => (
            <div key={card.key} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-200/80 dark:border-slate-800">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={card.visible}
                  onChange={() => {
                    const updated = statCardsConfig.map(c =>
                      c.key === card.key ? { ...c, visible: !c.visible } : c
                    );
                    setStatCardsConfig(updated);
                    localStorage.setItem("fatori_stat_cards_config", JSON.stringify(updated));
                  }}
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{card.label}</span>
              </label>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (index === 0) return;
                    const updated = [...statCardsConfig];
                    const temp = updated[index];
                    updated[index] = updated[index - 1];
                    updated[index - 1] = temp;
                    setStatCardsConfig(updated);
                    localStorage.setItem("fatori_stat_cards_config", JSON.stringify(updated));
                  }}
                  disabled={index === 0}
                  className="w-8 h-8 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                  title="تحريك للأعلى"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (index === statCardsConfig.length - 1) return;
                    const updated = [...statCardsConfig];
                    const temp = updated[index];
                    updated[index] = updated[index + 1];
                    updated[index + 1] = temp;
                    setStatCardsConfig(updated);
                    localStorage.setItem("fatori_stat_cards_config", JSON.stringify(updated));
                  }}
                  disabled={index === statCardsConfig.length - 1}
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
              setStatCardsConfig(initialStatCards);
              localStorage.setItem("fatori_stat_cards_config", JSON.stringify(initialStatCards));
            }}
            className={`${UI_BTN} bg-blue-600 hover:bg-blue-700 text-white`}
          >
            إعادة ضبط الافتراضي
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
