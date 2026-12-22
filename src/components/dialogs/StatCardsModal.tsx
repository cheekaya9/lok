import React from "react";
import { X, BarChart3, ArrowUp, ArrowDown } from "lucide-react";
import { StatCardConfig } from "../../types";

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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-b border-zinc-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800 dark:text-white flex items-center gap-1.5 font-mono">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              خيارات ترتيب وعرض كروت الإحصائيات
            </h3>
            <p className="text-[10px] text-slate-500 font-bold">تحكّم في ظهور وترتيب كروت الإحصائيات (الماليات، الحالات وكل الكروت)</p>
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
          {statCardsConfig.map((card, index) => (
            <div key={card.key} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-850/50">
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
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{card.label}</span>
              </label>

              <div className="flex items-center gap-1">
                <button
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
                  className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-colors"
                  title="تحريك للأعلى"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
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
              setStatCardsConfig(initialStatCards);
              localStorage.setItem("fatori_stat_cards_config", JSON.stringify(initialStatCards));
            }}
            className="text-xs text-blue-600 hover:underline font-bold"
          >
            إعادة ضبط الافتراضي
          </button>
        </div>
      </div>
    </div>
  );
};
