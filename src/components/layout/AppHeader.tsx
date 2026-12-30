import { WifiOff, Package, History, Users, Banknote, Sparkles, Wifi, User, Sun, Moon, LogOut, RefreshCw, BarChart3, ChevronUp, ChevronDown } from "lucide-react";
import { LightShippingLogo } from "../ui/LightShippingLogo";
import { DailyFilterBar } from "../filters/DailyFilterBar";
import React from "react";
import { InvoiceRow, ActionHistoryEntry } from "../../types";
import { AppUserProfile } from "../../utils/supabaseClient";
import { DailyArchiveMode, DailySummaries } from "../../utils/invoicesApi";

export interface AppHeaderProps {
  isOnline: boolean;
  setActivePage: React.Dispatch<React.SetStateAction<"shipments" | "history" | "accounts" | "senders">>;
  activePage: "shipments" | "history" | "accounts" | "senders";
  history: ActionHistoryEntry[];
  setIsAiModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  authUser: AppUserProfile | null;
  employeeName: string;
  toggleDarkMode: () => void;
  darkMode: boolean;
  handleLogout: () => Promise<void>;
  dailyMode: DailyArchiveMode;
  dailySummaries: DailySummaries;
  selectedDailies: string[];
  isSummariesLoading: boolean;
  handleDailyModeChange: any;
  handleApplyDailies: any;
  isDataLoading: boolean;
  minutesSinceRefresh: number;
  handleRefresh: any;
  setIsStatCardsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setIsChartsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  invoices: InvoiceRow[];
  toggleStatsExpanded: () => void;
  isStatsExpanded: boolean;
}

export function AppHeader({
  isOnline,
  setActivePage,
  activePage,
  history,
  setIsAiModalOpen,
  authUser,
  employeeName,
  toggleDarkMode,
  darkMode,
  handleLogout,
  dailyMode,
  dailySummaries,
  selectedDailies,
  isSummariesLoading,
  handleDailyModeChange,
  handleApplyDailies,
  isDataLoading,
  minutesSinceRefresh,
  handleRefresh,
  setIsStatCardsModalOpen,
  setIsChartsModalOpen,
  invoices,
  toggleStatsExpanded,
  isStatsExpanded,
}: AppHeaderProps) {
  return (
    <div className="sticky top-0 z-40">
      {!isOnline && (
        <div
          role="alert"
          className="bg-rose-600 text-white text-xs font-extrabold px-4 py-1.5 flex items-center justify-center gap-2 shadow-sm"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>لا يوجد اتصال بالإنترنت — قد لا يتم حفظ التعديلات حتى يعود الاتصال</span>
        </div>
      )}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm px-4 py-2 flex items-center justify-between gap-2">
      <div className="flex items-center gap-3 min-w-0">
        <LightShippingLogo />
        <nav
          className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shrink-0"
          aria-label="التنقل الرئيسي"
        >
          <button
            type="button"
            onClick={() => setActivePage("shipments")}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activePage === "shipments"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
            }`}
          >
            <Package className="w-3.5 h-3.5 shrink-0" />
            <span>تسكين الشحنات</span>
          </button>
          <button
            type="button"
            onClick={() => setActivePage("history")}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activePage === "history"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>سجل التغييرات</span>
            {history.length > 0 && (
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center font-mono tabular-nums ${
                  activePage === "history"
                    ? "bg-white/25 text-white"
                    : "bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300"
                }`}
              >
                {history.length > 99 ? "99+" : history.length.toLocaleString("en-US")}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActivePage("accounts")}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activePage === "accounts"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>إدارة الحسابات</span>
          </button>
          <button
            type="button"
            onClick={() => setActivePage("senders")}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activePage === "senders"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
            }`}
          >
            <Banknote className="w-3.5 h-3.5 shrink-0" />
            <span>الأسعار والعمولات</span>
          </button>
        </nav>
      </div>
    
      {/* Global Action Tools */}
      <div className="flex items-center gap-2 shrink-0">
        {/* AI Assistant Trigger Button */}
        <button
          type="button"
          onClick={() => setIsAiModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="المساعد الذكي — اسأل عن أي شيء"
          aria-label="فتح المساعد الذكي"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">المساعد الذكي</span>
        </button>
    
        {/* Internet Connection Status Indicator */}
        <div
          role="status"
          aria-live="polite"
          title={isOnline ? "الجهاز متصل بالإنترنت" : "الجهاز غير متصل بالإنترنت"}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-extrabold whitespace-nowrap select-none transition-colors ${
            isOnline
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 animate-pulse"
          }`}
        >
          {isOnline ? (
            <Wifi className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="hidden sm:inline">{isOnline ? "متصل" : "غير متصل"}</span>
        </div>
    
        {/* Authenticated Account Owner Name (shown across all pages, name only) */}
        <div
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs"
          title={authUser ? `${authUser.username} (${authUser.role})` : ""}
        >
          <User className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span className="font-extrabold text-slate-800 dark:text-slate-100 truncate max-w-[140px]">
            {employeeName}
          </span>
        </div>
    
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          title="تبديل المظهر"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
    
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg border border-rose-200/60 dark:border-rose-900/40 bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
          title="تسجيل الخروج"
          aria-label="تسجيل الخروج"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
      </header>
    
      {/* Unified Single Header Row: active/archived, daily picker, search, clear filters, and tools */}
      {activePage === "shipments" && (
        <div className="px-4 py-1.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200/60 dark:border-slate-800/60">
          <DailyFilterBar
            mode={dailyMode}
            summaries={dailySummaries}
            selectedDailies={selectedDailies}
            isLoadingSummaries={isSummariesLoading}
            onModeChange={handleDailyModeChange}
            onApplyDailies={handleApplyDailies}
            middle={(() => {
              const isRefreshing = isDataLoading || isSummariesLoading;
              const isStale = !isRefreshing && minutesSinceRefresh >= 1;
              const isVeryStale = !isRefreshing && minutesSinceRefresh >= 5;
              const minuteLabel =
                minutesSinceRefresh === 1
                  ? "دقيقة واحدة"
                  : minutesSinceRefresh === 2
                  ? "دقيقتين"
                  : minutesSinceRefresh >= 3 && minutesSinceRefresh <= 10
                  ? `${minutesSinceRefresh} دقائق`
                  : `${minutesSinceRefresh} دقيقة`;
    
              return (
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className={`relative p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
                    isVeryStale
                      ? "border-rose-400 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60"
                      : isStale
                      ? "border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                  title={
                    isStale
                      ? `آخر تحديث منذ ${minuteLabel} — اضغط لتحديث الشحنات وقائمة اليوميات`
                      : "تحديث الشحنات وقائمة اليوميات من قاعدة البيانات"
                  }
                  aria-label={isStale ? `تحديث (مضى ${minuteLabel})` : "تحديث"}
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-blue-600" : ""}`}
                  />
                  {isStale && (
                    <span
                      className="absolute -top-2 -left-2 flex h-4 min-w-[16px] items-center justify-center pointer-events-none"
                      aria-hidden="true"
                    >
                      <span
                        className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                          isVeryStale ? "bg-rose-400" : "bg-amber-400"
                        }`}
                      />
                      <span
                        className={`relative inline-flex items-center justify-center rounded-full px-1 h-4 min-w-[16px] text-[9px] font-black font-mono tabular-nums text-white shadow-sm leading-none ${
                          isVeryStale ? "bg-rose-600" : "bg-amber-500"
                        }`}
                      >
                        {minutesSinceRefresh > 99 ? "99+" : minutesSinceRefresh}
                      </span>
                    </span>
                  )}
                </button>
              );
            })()}
            actions={
              <>
    
                <button
                  type="button"
                  onClick={() => setIsStatCardsModalOpen(true)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  title="خيارات ترتيب وعرض كروت الإحصائيات"
                  aria-label="خيارات ترتيب وعرض كروت الإحصائيات"
                >
                  <BarChart3 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </button>
    
                <button
                  type="button"
                  onClick={() => setIsChartsModalOpen(true)}
                  disabled={invoices.length === 0}
                  className="p-1.5 rounded-lg border border-blue-200/60 dark:border-blue-900/40 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 hover:bg-blue-100 disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
                  title="لوحة التحليلات"
                  aria-label="لوحة التحليلات"
                >
                  <BarChart3 className="w-4 h-4" />
                </button>
    
                <button
                  type="button"
                  onClick={toggleStatsExpanded}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  title={isStatsExpanded ? "طي إحصائيات الحالات والماليات" : "عرض إحصائيات الحالات والماليات"}
                  aria-label={isStatsExpanded ? "طي إحصائيات الحالات والماليات" : "عرض إحصائيات الحالات والماليات"}
                >
                  {isStatsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </>
            }
          />
        </div>
      )}
    </div>
  );
}
