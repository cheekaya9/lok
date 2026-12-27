import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Columns3, RotateCcw, Search, X } from "lucide-react";

export interface ColumnOption {
  key: string;
  label: string;
}

interface ColumnValueControlProps {
  columns: ColumnOption[];
  selectedColumn: string;
  onColumnChange: (colKey: string) => void;
  value: string;
  onValueChange: (val: string) => void;
  accent?: "blue" | "indigo";
  compact?: boolean;
}

export const ColumnValueControl: React.FC<ColumnValueControlProps> = ({
  columns,
  selectedColumn,
  onColumnChange,
  value,
  onValueChange,
  accent = "blue",
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const valueInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      return;
    }
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const selectedLabel = useMemo(
    () => columns.find((c) => c.key === selectedColumn)?.label || "",
    [columns, selectedColumn]
  );

  const filteredColumns = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return columns;
    return columns.filter(
      (c) => c.label.toLowerCase().includes(q) || c.key.toLowerCase().includes(q)
    );
  }, [columns, search]);

  const focusRing =
    accent === "indigo"
      ? "border-indigo-500 ring-2 ring-indigo-500/20"
      : "border-blue-500 ring-2 ring-blue-500/20";

  const activeChip =
    accent === "indigo"
      ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300"
      : "bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800/70 text-blue-700 dark:text-blue-300";

  const activeOption =
    accent === "indigo"
      ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70"
      : "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/70";

  const handleSelectColumn = (colKey: string) => {
    onColumnChange(colKey);
    setIsOpen(false);
    if (!colKey) {
      onValueChange("");
      return;
    }
    window.setTimeout(() => {
      valueInputRef.current?.focus();
    }, 30);
  };

  const focusInputRing =
    accent === "indigo"
      ? "focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
      : "focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

  return (
    <div ref={containerRef} className="flex flex-wrap items-center gap-1.5 font-sans" dir="rtl">
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex items-center justify-between gap-2 rounded-xl border transition-all cursor-pointer font-semibold ${
            compact
              ? "min-w-[122px] max-w-[155px] px-2.5 py-1.5 text-[11.5px]"
              : "min-w-[140px] max-w-[175px] px-3 py-1.5 text-xs"
          } ${
            isOpen
              ? `${focusRing} bg-white dark:bg-slate-800`
              : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500"
          } ${
            selectedLabel ? activeChip : "text-slate-600 dark:text-slate-300"
          }`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          title="اختر العمود المراد تحديثه"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Columns3 className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span className="truncate">{selectedLabel || "اختر العمود..."}</span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-150 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isOpen && (
          <div
            role="listbox"
            className="absolute bottom-full mb-2 right-0 w-56 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-[0_14px_38px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.65)] z-50"
          >
            <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                اختر رأس العمود
              </span>
              {(selectedColumn || value) && (
                <button
                  type="button"
                  onClick={() => handleSelectColumn("")}
                  className="text-[10.5px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-0.5 cursor-pointer"
                  title="إزالة اختيار العمود"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>مسح</span>
                </button>
              )}
            </div>

            <div className="px-1.5 pb-1.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث باسم العمود..."
                  className="w-full pr-8 pl-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11.5px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
              {filteredColumns.length === 0 ? (
                <div className="py-4 text-center text-[11px] font-semibold text-slate-400">
                  لا يوجد عمود مطابق
                </div>
              ) : (
                filteredColumns.map((col) => {
                  const isSelected = selectedColumn === col.key;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectColumn(col.key)}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer text-right border ${
                        isSelected
                          ? activeOption
                          : "text-slate-700 dark:text-slate-200 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate">{col.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Empty text/value input box next to column header dropdown */}
      <div className="relative">
        <input
          ref={valueInputRef}
          type="text"
          value={value}
          disabled={!selectedColumn}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder={
            selectedColumn ? `اكتب قيمة ${selectedLabel}...` : "اختر عموداً أولاً"
          }
          title={
            selectedColumn
              ? `اكتب النص أو القيمة لتحديث عمود "${selectedLabel}"`
              : "اختر رأس العمود من القائمة أولاً"
          }
          className={`rounded-xl border transition-all font-medium focus:outline-none ${
            compact
              ? "w-36 px-2.5 py-1.5 pl-6 text-[11.5px]"
              : "w-44 px-3 py-1.5 pl-7 text-xs"
          } ${
            selectedColumn
              ? `bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-600 ${focusInputRing} placeholder:text-slate-400`
              : "bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 cursor-not-allowed placeholder:text-slate-400 dark:placeholder:text-slate-500"
          }`}
        />
        {selectedColumn && value !== "" && (
          <button
            type="button"
            onClick={() => {
              onValueChange("");
              valueInputRef.current?.focus();
            }}
            aria-label="مسح القيمة"
            title="مسح القيمة"
            className="absolute left-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
