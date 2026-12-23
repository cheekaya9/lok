import React, { useEffect, useMemo, useState } from "react";
import { Calendar, ChevronDown, Search, X, Check } from "lucide-react";
import { DailyArchiveMode, DailySummaries } from "../../utils/invoicesApi";
import { normalizeArabic } from "../../utils/helpers";

interface DailyFilterBarProps {
  mode: DailyArchiveMode;
  summaries: DailySummaries;
  selectedDailies: string[];
  isLoadingSummaries?: boolean;
  onModeChange: (nextMode: DailyArchiveMode) => void;
  onApplyDailies: (nextDailies: string[]) => void;
  actions?: React.ReactNode;
}

export const DailyFilterBar: React.FC<DailyFilterBarProps> = ({
  mode,
  summaries,
  selectedDailies,
  isLoadingSummaries = false,
  onModeChange,
  onApplyDailies,
  actions,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draftSelected, setDraftSelected] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const currentItems = mode === "archived" ? summaries.archived : summaries.active;
  const activeDailyCount = summaries.active.length;
  const archivedDailyCount = summaries.archived.length;

  const openModal = () => {
    setDraftSelected(selectedDailies);
    setSearchTerm("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isModalOpen]);

  const draftSet = useMemo(() => new Set(draftSelected), [draftSelected]);

  const filteredItems = useMemo(() => {
    if (currentItems.length <= 6) return currentItems;
    const q = normalizeArabic(searchTerm.trim());
    if (!q) return currentItems;
    return currentItems.filter((item) => normalizeArabic(item.daily).includes(q));
  }, [currentItems, searchTerm]);

  const toggleDaily = (daily: string) => {
    setDraftSelected((prev) => {
      if (prev.includes(daily)) return prev.filter((d) => d !== daily);
      return [...prev, daily];
    });
  };

  const handleSelectAll = () => {
    setDraftSelected(currentItems.map((item) => item.daily));
  };

  const handleClear = () => {
    setDraftSelected([]);
  };

  const handleApply = () => {
    onApplyDailies(draftSelected);
    setIsModalOpen(false);
  };

  const triggerLabel =
    selectedDailies.length === 0
      ? "اختر اليومية"
      : selectedDailies.length === 1
      ? selectedDailies[0]
      : `${selectedDailies.length} يوميات مختارة`;

  const hasNoSelection = selectedDailies.length === 0;

  return (
    <>
      <div
        className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
        dir="rtl"
      >
        {/* Attached segmented buttons: نشطة (ن) | مؤرشفة (م) */}
        <div
          className="inline-flex items-stretch rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
          role="group"
          aria-label="حالة أرشفة اليومية"
        >
          <button
            type="button"
            onClick={() => {
              if (mode !== "active") onModeChange("active");
            }}
            aria-pressed={mode === "active"}
            className={`px-3 py-2 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1 ${
              mode === "active"
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700"
            }`}
          >
            <span>نشطة</span>
            <span className="font-mono tabular-nums">({activeDailyCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (mode !== "archived") onModeChange("archived");
            }}
            aria-pressed={mode === "archived"}
            className={`px-3 py-2 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1 border-r border-slate-200/70 dark:border-slate-700 ${
              mode === "archived"
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700"
            }`}
          >
            <span>مؤرشفة</span>
            <span className="font-mono tabular-nums">({archivedDailyCount})</span>
          </button>
        </div>

        {/* Daily picker button taking the rest of the row */}
        <button
          type="button"
          onClick={openModal}
          className={`flex-1 min-w-[140px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
            hasNoSelection
              ? "bg-blue-50/70 dark:bg-blue-950/30 border-blue-400/70 dark:border-blue-500/60 text-blue-700 dark:text-blue-300 animate-daily-prompt"
              : mode === "archived"
              ? "bg-red-50/60 dark:bg-red-950/25 border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40"
              : "bg-slate-50 dark:bg-slate-950/60 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
          title={selectedDailies.length > 1 ? selectedDailies.join("، ") : triggerLabel}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Calendar
              className={`w-4 h-4 shrink-0 ${
                hasNoSelection
                  ? "text-blue-600 dark:text-blue-400"
                  : mode === "archived"
                  ? "text-red-600 dark:text-red-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            />
            <span className="truncate">{triggerLabel}</span>
          </span>
          <ChevronDown className="w-4 h-4 shrink-0 opacity-75" />
        </button>

        {actions && (
          <>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 shrink-0" />
            <div className="flex items-center gap-1.5 shrink-0">{actions}</div>
          </>
        )}
      </div>

      {/* Centered Multi-Select Daily Picker Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-[120] flex items-center justify-center p-4"
          dir="rtl"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[24rem] max-h-[75vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="daily-picker-modal-title"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Calendar
                  className={`w-4 h-4 shrink-0 ${
                    mode === "archived"
                      ? "text-red-600 dark:text-red-400"
                      : "text-blue-600 dark:text-blue-400"
                  }`}
                />
                <h3
                  id="daily-picker-modal-title"
                  className="text-sm font-extrabold text-slate-900 dark:text-white truncate"
                >
                  اليومية
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold shrink-0 ${
                    mode === "archived"
                      ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                      : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  }`}
                >
                  {mode === "archived" ? "مؤرشفة" : "نشطة"}
                </span>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="إغلاق"
                title="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search (only when options > 6) & Select All */}
            <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2 shrink-0">
              {currentItems.length > 6 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="ابحث عن اليومية..."
                    className="w-full pr-9 pl-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  disabled={currentItems.length === 0}
                  className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-extrabold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  تحديد الكل
                </button>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {currentItems.length} يومية
                </span>
              </div>
            </div>

            {/* Scrollable Options List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {isLoadingSummaries && currentItems.length === 0 ? (
                <div className="py-8 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                  جاري جلب قائمة اليوميات...
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-8 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                  {currentItems.length === 0
                    ? mode === "archived"
                      ? "لا توجد يوميات مؤرشفة"
                      : "لا توجد يوميات نشطة"
                    : "لا توجد نتائج مطابقة للبحث"}
                </div>
              ) : (
                filteredItems.map((item) => {
                  const checked = draftSet.has(item.daily);
                  return (
                    <label
                      key={item.daily}
                      className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer select-none transition-colors ${
                        checked
                          ? mode === "archived"
                            ? "bg-red-50/80 dark:bg-red-950/35 border-red-300 dark:border-red-800/80"
                            : "bg-blue-50/80 dark:bg-blue-950/35 border-blue-300 dark:border-blue-800/80"
                          : "bg-white dark:bg-slate-900 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDaily(item.daily)}
                          className="sr-only"
                        />
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                            checked
                              ? mode === "archived"
                                ? "bg-red-600 border-red-600 text-white"
                                : "bg-blue-600 border-blue-600 text-white"
                              : "bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-600"
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {item.daily}
                        </span>
                        {mode === "archived" && (
                          <span className="text-[10.5px] font-extrabold text-red-600 dark:text-red-400 shrink-0">
                            مؤرشفة
                          </span>
                        )}
                      </div>

                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-mono font-bold tabular-nums shrink-0">
                        {item.count.toLocaleString("en-US")}
                      </span>
                    </label>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                مختار: {draftSelected.length}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  مسح
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className={`px-4 py-1.5 rounded-xl text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer ${
                    mode === "archived"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  تطبيق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
