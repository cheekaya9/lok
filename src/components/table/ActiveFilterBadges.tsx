import { X } from "lucide-react";
import { INITIAL_STAT_CARDS } from "../../constants/tableConfig";
import React from "react";
import { ColumnConfig } from "../../types";

export interface ActiveFilterBadgesProps {
  sortConfig: {
    colKey: string;
    direction: "asc" | "desc";
  } | null;
  colConfigs: ColumnConfig[];
  setSortConfig: React.Dispatch<React.SetStateAction<{
    colKey: string;
    direction: "asc" | "desc";
  } | null>>;
  bgColorFilter: string | null;
  setBgColorFilter: React.Dispatch<React.SetStateAction<string | null>>;
  textColorFilter: string | null;
  setTextColorFilter: React.Dispatch<React.SetStateAction<string | null>>;
  activeStatTab: string;
  setActiveStatTab: React.Dispatch<React.SetStateAction<string>>;
  selectedSenderFilters: string[];
  setSelectedSenderFilters: React.Dispatch<React.SetStateAction<string[]>>;
  selectedRepFilters: string[];
  setSelectedRepFilters: React.Dispatch<React.SetStateAction<string[]>>;
  selectedStatusFilters: string[];
  setSelectedStatusFilters: React.Dispatch<React.SetStateAction<string[]>>;
  colFilters: Record<string, string[]>;
  setColFilters: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  toggleColumnValueFilter: (colKey: string, value: string) => void;
}

export function ActiveFilterBadges({
  sortConfig,
  colConfigs,
  setSortConfig,
  bgColorFilter,
  setBgColorFilter,
  textColorFilter,
  setTextColorFilter,
  activeStatTab,
  setActiveStatTab,
  selectedSenderFilters,
  setSelectedSenderFilters,
  selectedRepFilters,
  setSelectedRepFilters,
  selectedStatusFilters,
  setSelectedStatusFilters,
  colFilters,
  setColFilters,
  toggleColumnValueFilter,
}: ActiveFilterBadgesProps) {
  return (
    <div className="px-4 py-1.5 border-b border-slate-100 dark:border-slate-850 flex flex-wrap gap-1.5 items-center bg-slate-50/20 text-xs">
      <span className="font-bold text-slate-500">الفلاتر المطبقة:</span>
    
      {sortConfig !== null && (
        <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 font-bold flex items-center gap-1">
          ترتيب {colConfigs.find(c => c.key === sortConfig.colKey)?.label || sortConfig.colKey}: {sortConfig.direction === "asc" ? "تصاعدي" : "تنازلي"}
          <button onClick={() => setSortConfig(null)} className="hover:text-red-500 cursor-pointer" aria-label="الغاء الترتيب">
            <X className="w-3 h-3" />
          </button>
        </span>
      )}
    
      {bgColorFilter !== null && (
        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1.5">
          لون الخلية:
          {bgColorFilter === "__none__" ? (
            <span>بدون لون</span>
          ) : (
            <span
              className="w-3 h-3 rounded-sm border border-slate-400/70 inline-block"
              style={{ backgroundColor: bgColorFilter }}
            />
          )}
          <button onClick={() => setBgColorFilter(null)} className="hover:text-red-500 cursor-pointer" aria-label="مسح فلتر لون الخلية">
            <X className="w-3 h-3" />
          </button>
        </span>
      )}
    
      {textColorFilter !== null && (
        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1.5">
          لون الخط:
          {textColorFilter === "__none__" ? (
            <span>تلقائي</span>
          ) : (
            <span
              className="w-4 h-4 rounded-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-[10px] font-black"
              style={{ color: textColorFilter }}
            >
              أ
            </span>
          )}
          <button onClick={() => setTextColorFilter(null)} className="hover:text-red-500 cursor-pointer" aria-label="مسح فلتر لون الخط">
            <X className="w-3 h-3" />
          </button>
        </span>
      )}
      
      {activeStatTab !== "all" && (
        <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1">
          الحالة: {INITIAL_STAT_CARDS.find(c => c.key === activeStatTab)?.label || activeStatTab}
          <button onClick={() => setActiveStatTab("all")} className="hover:text-red-500">
            <X className="w-3 h-3" />
          </button>
        </span>
      )}
    
      {selectedSenderFilters.map((s) => (
        <span key={s} className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 font-bold flex items-center gap-1">
          الراسل: {s}
          <button onClick={() => setSelectedSenderFilters(prev => prev.filter(x => x !== s))} className="hover:text-red-500">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
    
      {selectedRepFilters.map((r) => (
        <span key={r} className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1">
          المندوب: {r}
          <button onClick={() => setSelectedRepFilters(prev => prev.filter(x => x !== r))} className="hover:text-red-500">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
    
      {selectedStatusFilters.map((st) => (
        <span key={st} className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1">
          الحالة: {st}
          <button onClick={() => setSelectedStatusFilters(prev => prev.filter(x => x !== st))} className="hover:text-red-500">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
    
      {(Object.entries(colFilters) as [string, string[]][]).map(([colKey, vals]) =>
        vals.length === 0 ? (
          <span key={colKey + "_none"} className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1">
            عمود {colConfigs.find(c => c.key === colKey)?.label}: لا شيء (0)
            <button
              onClick={() =>
                setColFilters((prev) => {
                  const copy = { ...prev };
                  delete copy[colKey];
                  return copy;
                })
              }
              className="hover:text-red-500 cursor-pointer"
              aria-label="إظهار الكل"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ) : (
          vals.map((v) => (
            <span key={colKey + v} className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1">
              عمود {colConfigs.find(c => c.key === colKey)?.label}: {v}
              <button onClick={() => toggleColumnValueFilter(colKey, v)} className="hover:text-red-500 cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))
        )
      )}
    </div>
  );
}
