import { Activity, Settings, ChevronRight, Filter, Search } from "lucide-react";
import React from "react";
import { InvoiceRow } from "../../types";

export interface FilterSidebarProps {
  sidebarCollapsed: boolean;
  setIsSidebarConfigOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isSidebarConfigOpen: boolean;
  invoices: InvoiceRow[];
  sidebarTabsConfig: Array<{ key: string; label: string; visible: boolean }>;
  sidebarTab: string;
  sidebarTabItemsCount: any;
  sidebarSelectedFiltersCount: any;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarTabCounts: any;
  setSidebarTab: React.Dispatch<React.SetStateAction<string>>;
  setSidebarSearch: React.Dispatch<React.SetStateAction<string>>;
  sidebarSearch: string;
  sidebarDataList: any;
  selectedSenderFilters: string[];
  selectedRepFilters: string[];
  selectedStatusFilters: string[];
  colFilters: Record<string, string[]>;
  setSelectedSenderFilters: React.Dispatch<React.SetStateAction<string[]>>;
  setSelectedRepFilters: React.Dispatch<React.SetStateAction<string[]>>;
  setSelectedStatusFilters: React.Dispatch<React.SetStateAction<string[]>>;
  setColFilters: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  toggleColumnValueFilter: (colKey: string, value: string) => void;
}

export function FilterSidebar({
  sidebarCollapsed,
  setIsSidebarConfigOpen,
  isSidebarConfigOpen,
  invoices,
  sidebarTabsConfig,
  sidebarTab,
  sidebarTabItemsCount,
  sidebarSelectedFiltersCount,
  setSidebarCollapsed,
  sidebarTabCounts,
  setSidebarTab,
  setSidebarSearch,
  sidebarSearch,
  sidebarDataList,
  selectedSenderFilters,
  selectedRepFilters,
  selectedStatusFilters,
  colFilters,
  setSelectedSenderFilters,
  setSelectedRepFilters,
  setSelectedStatusFilters,
  setColFilters,
  setCurrentPage,
  toggleColumnValueFilter,
}: FilterSidebarProps) {
  return (
    <aside 
      className={`relative z-30 h-full min-h-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden transition-all duration-100 ${
        sidebarCollapsed ? "w-0 p-0 overflow-hidden opacity-0 border-none" : "w-80 shrink-0"
      }`}
    >
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between relative shrink-0">
        <h3 className="text-sm font-extrabold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-1.5 min-w-0">
          <Activity className="w-4 h-4 text-blue-500 shrink-0" />
          <span className="truncate">تصفية سريعة</span>
          
          {/* Gear Settings Button */}
          <div className="relative flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsSidebarConfigOpen(!isSidebarConfigOpen)}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 transition-all cursor-pointer flex items-center justify-center"
              title="تخصيص الفلاتر الجانبية"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
    
            {invoices.length > 0 && (
              <span 
                className="px-2 py-0.5 text-xs font-extrabold bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/65 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 rounded-lg shadow-sm select-none inline-flex items-center justify-center min-w-[32px] h-6 font-mono"
                title={`عدد القيم المتاحة في تصفية (${sidebarTabsConfig.find(t => t.key === sidebarTab)?.label || "الفلاتر الجانبية"}): ${sidebarTabItemsCount}`}
              >
                <span>{sidebarTabItemsCount}</span>
              </span>
            )}
    
            {sidebarSelectedFiltersCount > 0 && (
              <span 
                className="px-1.5 py-0.5 text-[10px] font-black bg-blue-500 text-white rounded-lg shadow-sm select-none inline-flex items-center justify-center min-w-[18px] h-5"
                title={`عدد الفلاتر الجانبية المفعلة: ${sidebarSelectedFiltersCount}`}
              >
                {sidebarSelectedFiltersCount}
              </span>
            )}
    
          </div>
        </h3>
        <button
          onClick={() => setSidebarCollapsed(true)}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    
      {/* Action buttons moved to the fixed bar above the invoice count to free vertical space for sidebar filters */}
    
      {/* Sidebar Tab Selectors */}
      {sidebarTabsConfig.filter(t => t.visible).length === 0 ? (
        <div className="p-3 text-center text-slate-400 text-[11px] border-b border-slate-200 dark:border-slate-805 font-bold bg-slate-50/50 dark:bg-slate-950/20">
          يرجى تفعيل تصنيفات في قائمة الترس ⚙️
        </div>
      ) : (() => {
        const visibleTabs = sidebarTabsConfig.filter((t) => t.visible);
        return (
          <div className="p-2.5 bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0">
            <div className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 px-0.5 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>أسماء الفلاتر الجانبية:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {visibleTabs.map((tab) => {
                const count = sidebarTabCounts[tab.key] || 0;
                const isActive = sidebarTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => { setSidebarTab(tab.key); setSidebarSearch(""); }}
                    className={`py-1.5 px-2.5 text-[12.5px] font-extrabold rounded-xl border text-center cursor-pointer flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                      isActive
                        ? "bg-blue-600 dark:bg-blue-600 text-white border-blue-600 dark:border-blue-500 shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/60 dark:hover:bg-slate-800"
                    }`}
                    title={`${tab.label} (${count})`}
                  >
                    <span>{tab.label}</span>
                    {invoices.length > 0 && (
                      <span
                        className={`text-[10.5px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${
                          isActive
                            ? "bg-blue-700/80 text-blue-50"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}
    
      {/* Sidebar Search In-List */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-850 shrink-0">
        <div className="relative">
          <input
            type="text"
            placeholder={`ابحث في قائمة ${sidebarTabsConfig.find(t => t.key === sidebarTab)?.label || "البنود"}...`}
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            className="w-full pl-3 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      </div>
    
      {/* Dynamic Sidebar Items (scrollable list parallel to shipments table) */}
      <div className="sidebar-filters-scroll flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {sidebarDataList.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs">لا يوجد بنود مطابقة</div>
        ) : (
          sidebarDataList.map((item) => {
            const isAllButton = item.name === "الكل";
            const isTabFiltered = sidebarTab === "sender"
              ? selectedSenderFilters.length > 0
              : sidebarTab === "rep"
                ? selectedRepFilters.length > 0
                : sidebarTab === "status"
                  ? selectedStatusFilters.length > 0
                  : colFilters[sidebarTab] !== undefined;
    
            const isActive = isAllButton
              ? !isTabFiltered
              : sidebarTab === "sender" 
                ? selectedSenderFilters.includes(item.name)
                : sidebarTab === "rep" 
                  ? selectedRepFilters.includes(item.name)
                  : sidebarTab === "status"
                    ? selectedStatusFilters.includes(item.name)
                    : (colFilters[sidebarTab] || []).includes(item.name);
    
            const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
              if (isAllButton) {
                if (sidebarTab === "sender") {
                  setSelectedSenderFilters([]);
                } else if (sidebarTab === "rep") {
                  setSelectedRepFilters([]);
                } else if (sidebarTab === "status") {
                  setSelectedStatusFilters([]);
                } else {
                  setColFilters((prev) => {
                    const copy = { ...prev };
                    delete copy[sidebarTab];
                    return copy;
                  });
                }
                setCurrentPage(1);
                return;
              }
    
              const isCtrl = e.ctrlKey || e.metaKey;
              if (sidebarTab === "sender") {
                setSelectedSenderFilters((prev) => {
                  if (isCtrl) {
                    return prev.includes(item.name) ? prev.filter(x => x !== item.name) : [...prev, item.name];
                  } else {
                    if (prev.length === 1 && prev.includes(item.name)) {
                      return [];
                    }
                    return [item.name];
                  }
                });
              } else if (sidebarTab === "rep") {
                setSelectedRepFilters((prev) => {
                  if (isCtrl) {
                    return prev.includes(item.name) ? prev.filter(x => x !== item.name) : [...prev, item.name];
                  } else {
                    if (prev.length === 1 && prev.includes(item.name)) {
                      return [];
                    }
                    return [item.name];
                  }
                });
              } else if (sidebarTab === "status") {
                setSelectedStatusFilters((prev) => {
                  if (isCtrl) {
                    return prev.includes(item.name) ? prev.filter(x => x !== item.name) : [...prev, item.name];
                  } else {
                    if (prev.length === 1 && prev.includes(item.name)) {
                      return [];
                    }
                    return [item.name];
                  }
                });
              } else {
                if (isCtrl) {
                  toggleColumnValueFilter(sidebarTab, item.name);
                } else {
                  setColFilters((prev) => {
                    const prevCol = prev[sidebarTab] || [];
                    if (prevCol.length === 1 && prevCol.includes(item.name)) {
                      const copy = { ...prev };
                      delete copy[sidebarTab];
                      return copy;
                    }
                    return { ...prev, [sidebarTab]: [item.name] };
                  });
                }
              }
              setCurrentPage(1);
            };
    
            return (
              <button
                key={item.name}
                onClick={handleToggle}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-[12.5px] font-bold rounded-xl transition-all cursor-pointer ${
                  isActive 
                    ? "bg-blue-600 dark:bg-blue-700 text-white border-r-4 border-blue-900 dark:border-blue-300 shadow-md scale-[1.01]" 
                    : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-transparent"
                }`}
                title={item.name}
              >
                <span className="text-right leading-snug break-words min-w-0 flex-1">{item.name}</span>
                <span className={`px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums rounded-md transition-all shrink-0 ${
                  isActive
                    ? "bg-blue-800/80 text-blue-50"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}>
                  {item.count}
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
