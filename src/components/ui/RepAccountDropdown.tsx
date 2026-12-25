import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import { normalizeArabic } from "../../utils/helpers";
import type { UserAccountRow } from "../../utils/accountsApi";

interface RepAccountDropdownProps {
  value: string;
  onChange: (value: string) => void;
  repAccounts: UserAccountRow[];
  isLoading: boolean;
  error: string;
  onRefresh: () => void;
  canCreateRep: boolean;
  onOpenCreate: (initialName: string) => void;
  placeholder?: string;
  accent?: "blue" | "indigo" | "emerald";
  compact?: boolean;
  placement?: "top" | "bottom";
  fullWidth?: boolean;
  disabled?: boolean;
}

export const RepAccountDropdown: React.FC<RepAccountDropdownProps> = ({
  value,
  onChange,
  repAccounts,
  isLoading,
  error,
  onRefresh,
  canCreateRep,
  onOpenCreate,
  placeholder = "اختر مندوب...",
  accent = "blue",
  compact = false,
  placement = "top",
  fullWidth = false,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (disabled && isOpen) {
      setIsOpen(false);
    }
  }, [disabled, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen]);

  const trimmedQuery = query.trim();

  const filteredReps = useMemo(() => {
    if (!trimmedQuery) return repAccounts;
    const normQ = normalizeArabic(trimmedQuery);
    return repAccounts.filter((acc) => {
      const normName = normalizeArabic(acc.username || "");
      const phone = String(acc.phone || "").replace(/\s+/g, "");
      return normName.includes(normQ) || phone.includes(trimmedQuery.replace(/\s+/g, ""));
    });
  }, [repAccounts, trimmedQuery]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return false;
    const normQ = normalizeArabic(trimmedQuery);
    return repAccounts.some((acc) => normalizeArabic(acc.username || "") === normQ);
  }, [repAccounts, trimmedQuery]);

  const selectedAccount = useMemo(() => {
    if (!value) return null;
    return repAccounts.find((acc) => acc.username === value) || null;
  }, [repAccounts, value]);

  const focusRing =
    accent === "indigo"
      ? "border-indigo-500 ring-2 ring-indigo-500/20"
      : accent === "emerald"
      ? "border-emerald-500 ring-2 ring-emerald-500/20"
      : "border-blue-500 ring-2 ring-blue-500/20";

  const activeItemClass =
    accent === "indigo"
      ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70"
      : accent === "emerald"
      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
      : "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/70";

  const addBtnClass =
    accent === "indigo"
      ? "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 dark:text-indigo-300 dark:border-indigo-800/70"
      : accent === "emerald"
      ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-300 dark:border-emerald-800/70"
      : "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 dark:text-blue-300 dark:border-blue-800/70";

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (!trimmedQuery) return;
      const exact = repAccounts.find(
        (acc) => normalizeArabic(acc.username || "") === normalizeArabic(trimmedQuery)
      );
      if (exact) {
        onChange(exact.username);
        setIsOpen(false);
        return;
      }
      if (filteredReps.length === 1) {
        onChange(filteredReps[0].username);
        setIsOpen(false);
        return;
      }
      if (canCreateRep) {
        setIsOpen(false);
        onOpenCreate(trimmedQuery);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? "w-full" : ""}`} dir="rtl">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`flex items-center justify-between gap-2 rounded-xl border transition-all font-semibold ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        } ${
          fullWidth
            ? "w-full px-3 py-2 text-xs"
            : compact
            ? "min-w-[140px] max-w-[180px] px-2.5 py-1.5 text-[11.5px]"
            : "min-w-[162px] max-w-[210px] px-3 py-1.5 text-xs"
        } ${
          isOpen
            ? `${focusRing} bg-white dark:bg-slate-800`
            : value
            ? activeItemClass
            : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500 text-slate-600 dark:text-slate-300"
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="flex items-center gap-2 truncate">
          {value ? (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                selectedAccount && !selectedAccount.approved
                  ? "bg-amber-500"
                  : "bg-emerald-500"
              }`}
            />
          ) : (
            <Users className="w-3.5 h-3.5 shrink-0 opacity-70" />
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
          className={`absolute ${
            placement === "bottom" ? "top-full mt-2" : "bottom-full mb-2"
          } right-0 ${
            fullWidth ? "w-full min-w-[260px]" : "w-72"
          } rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-[0_14px_38px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.65)] z-50 overflow-hidden`}
        >
          {/* Header */}
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">
                حسابات المندوبين المسجلين
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-600 dark:text-slate-300 tabular-nums">
                {repAccounts.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
                title="تحديث قائمة المندوبين من قاعدة البيانات"
              >
                <RefreshCw className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`} />
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setIsOpen(false);
                  }}
                  className="text-[10.5px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-0.5 cursor-pointer"
                  title="إزالة اختيار المندوب"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>مسح</span>
                </button>
              )}
            </div>
          </div>

          {/* Search / type box */}
          <div className="p-2 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={
                  canCreateRep ? "ابحث أو اكتب اسم مندوب جديد..." : "ابحث عن مندوب..."
                }
                className="w-full pr-8 pl-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                dir="rtl"
              />
            </div>
          </div>

          {/* Rep accounts list */}
          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {isLoading && repAccounts.length === 0 ? (
              <div className="py-6 flex flex-col items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                <span>جاري تحميل حسابات المندوبين...</span>
              </div>
            ) : error ? (
              <div className="p-3 text-center space-y-2">
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 transition cursor-pointer"
                >
                  إعادة المحاولة
                </button>
              </div>
            ) : filteredReps.length === 0 ? (
              <div className="py-5 px-3 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {trimmedQuery
                  ? "لا يوجد حساب مندوب مطابق في قاعدة البيانات"
                  : "لا توجد حسابات مندوبين مسجلة في قاعدة البيانات"}
              </div>
            ) : (
              filteredReps.map((acc) => {
                const isSelected = value === acc.username;
                return (
                  <button
                    key={String(acc.id)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(acc.username);
                      setIsOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer text-right border ${
                      isSelected
                        ? activeItemClass
                        : "border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          acc.approved ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                        title={acc.approved ? "حساب مفعّل" : "حساب معطّل"}
                      />
                      <div className="min-w-0 text-right">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate font-bold">{acc.username}</span>
                          {!acc.approved && (
                            <span className="shrink-0 px-1 py-0.2 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 text-[9px] font-bold">
                              معطّل
                            </span>
                          )}
                        </div>
                        {acc.phone && (
                          <div
                            className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate tabular-nums text-right"
                            dir="ltr"
                          >
                            {acc.phone}
                          </div>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Add new rep account action */}
          {canCreateRep && (
            <div className="p-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenCreate(hasExactMatch ? "" : trimmedQuery);
                }}
                className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${addBtnClass}`}
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {trimmedQuery && !hasExactMatch
                    ? `إضافة "${trimmedQuery}" كمندوب جديد`
                    : "إضافة حساب مندوب جديد"}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
