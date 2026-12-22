import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, RotateCcw } from "lucide-react";
import { UNIFIED_STATUSES } from "../../utils/helpers";

interface StatusMeta {
  dot: string;
  activeBg: string;
  activeText: string;
  hoverBg: string;
}

const STATUS_META: Record<string, StatusMeta> = {
  "تم": {
    dot: "bg-emerald-500",
    activeBg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70",
    activeText: "text-emerald-700 dark:text-emerald-300",
    hoverBg: "hover:bg-emerald-50/70 dark:hover:bg-emerald-950/35",
  },
  "تعديل سعر": {
    dot: "bg-amber-500",
    activeBg: "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70",
    activeText: "text-amber-700 dark:text-amber-300",
    hoverBg: "hover:bg-amber-50/70 dark:hover:bg-amber-950/35",
  },
  "شحن": {
    dot: "bg-cyan-500",
    activeBg: "bg-cyan-50 dark:bg-cyan-950/50 border-cyan-200 dark:border-cyan-800/70",
    activeText: "text-cyan-700 dark:text-cyan-300",
    hoverBg: "hover:bg-cyan-50/70 dark:hover:bg-cyan-950/35",
  },
  "الغاء": {
    dot: "bg-rose-500",
    activeBg: "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70",
    activeText: "text-rose-700 dark:text-rose-300",
    hoverBg: "hover:bg-rose-50/70 dark:hover:bg-rose-950/35",
  },
  "مؤجل": {
    dot: "bg-purple-500",
    activeBg: "bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800/70",
    activeText: "text-purple-700 dark:text-purple-300",
    hoverBg: "hover:bg-purple-50/70 dark:hover:bg-purple-950/35",
  },
  "قيد التوصيل": {
    dot: "bg-indigo-500",
    activeBg: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/70",
    activeText: "text-indigo-700 dark:text-indigo-300",
    hoverBg: "hover:bg-indigo-50/70 dark:hover:bg-indigo-950/35",
  },
  "مجاش": {
    dot: "bg-orange-500",
    activeBg: "bg-orange-50 dark:bg-orange-950/50 border-orange-200 dark:border-orange-800/70",
    activeText: "text-orange-700 dark:text-orange-300",
    hoverBg: "hover:bg-orange-50/70 dark:hover:bg-orange-950/35",
  },
  "معلق": {
    dot: "bg-yellow-500",
    activeBg: "bg-yellow-50 dark:bg-yellow-950/50 border-yellow-200 dark:border-yellow-800/70",
    activeText: "text-yellow-800 dark:text-yellow-300",
    hoverBg: "hover:bg-yellow-50/70 dark:hover:bg-yellow-950/35",
  },
};

const DEFAULT_META: StatusMeta = {
  dot: "bg-slate-400",
  activeBg: "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700",
  activeText: "text-slate-700 dark:text-slate-200",
  hoverBg: "hover:bg-slate-100 dark:hover:bg-slate-800",
};

interface StatusDropdownProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  accent?: "blue" | "indigo";
  compact?: boolean;
}

export const StatusDropdown: React.FC<StatusDropdownProps> = ({
  value,
  onChange,
  placeholder = "اختر الحالة...",
  accent = "blue",
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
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
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const currentMeta = value ? STATUS_META[value] || DEFAULT_META : null;
  const focusRing =
    accent === "indigo"
      ? "border-indigo-500 ring-2 ring-indigo-500/20"
      : "border-blue-500 ring-2 ring-blue-500/20";

  return (
    <div ref={containerRef} className="relative" dir="rtl">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center justify-between gap-2 rounded-xl border transition-all cursor-pointer font-semibold ${
          compact ? "min-w-[128px] px-2.5 py-1.5 text-[11.5px]" : "min-w-[148px] px-3 py-1.5 text-xs"
        } ${
          isOpen
            ? `${focusRing} bg-white dark:bg-slate-800`
            : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500"
        } ${
          currentMeta
            ? `${currentMeta.activeBg} ${currentMeta.activeText}`
            : "text-slate-600 dark:text-slate-300"
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="flex items-center gap-2 truncate">
          {currentMeta ? (
            <span className={`w-2 h-2 rounded-full shrink-0 ${currentMeta.dot}`} />
          ) : (
            <span className="w-2 h-2 rounded-full shrink-0 border border-dashed border-slate-400 dark:border-slate-500" />
          )}
          <span className="truncate">{value || placeholder}</span>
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
          className="absolute bottom-full mb-2 right-0 w-48 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-[0_14px_38px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.65)] z-50"
        >
          <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              تحديث الحالة إلى
            </span>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setIsOpen(false);
                }}
                className="text-[10.5px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-0.5 cursor-pointer"
                title="إزالة اختيار الحالة"
              >
                <RotateCcw className="w-3 h-3" />
                <span>مسح</span>
              </button>
            )}
          </div>

          <div className="space-y-0.5">
            {UNIFIED_STATUSES.map((st) => {
              const meta = STATUS_META[st] || DEFAULT_META;
              const isSelected = value === st;
              return (
                <button
                  key={st}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(st);
                    setIsOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer text-right ${
                    isSelected
                      ? `${meta.activeBg} ${meta.activeText} border`
                      : `text-slate-700 dark:text-slate-200 border border-transparent ${meta.hoverBg}`
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dot} shadow-sm`} />
                    <span className="truncate">{st}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
