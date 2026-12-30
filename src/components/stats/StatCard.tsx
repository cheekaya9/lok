import { AlertCircle, CalendarCheck2, AlertTriangle, ArrowDownToLine, Banknote, CheckCircle, Clock, Coins, DollarSign, FileSpreadsheet, HelpCircle, PauseCircle, PhoneOff, Scale, Search, TrendingUp, Truck, UserCheck, UserMinus, UserX, XCircle } from "lucide-react";
import { formatCurrency } from "../../utils/helpers";
import type { StatCardConfig } from "../../types";

// بطاقة إحصائية واحدة في لوحة الإحصائيات. نُقلت حرفيًا من renderCardByConfig في App.tsx.
export interface StatCardProps {
  card: StatCardConfig;
  activeStatTab: any;
  pulsingStatCardKey: any;
  setActiveStatTab: any;
  setPulsingStatCardKey: any;
  invoiceStatistics: any;
  filteredInvoices: any;
  scopedStatCardsStats: any;
  filteredDeliveryStats: any;
  visibleStats: any;
}

export function StatCard({
  card,
  activeStatTab,
  pulsingStatCardKey,
  setActiveStatTab,
  setPulsingStatCardKey,
  invoiceStatistics,
  filteredInvoices,
  scopedStatCardsStats,
  filteredDeliveryStats,
  visibleStats,
}: StatCardProps) {
    const isSelected = activeStatTab === card.key;
    const isInfoPulsing = pulsingStatCardKey === card.key;
    const baseCardClass = "relative overflow-hidden px-3 py-2 rounded-2xl border transition-transform duration-100 select-none flex flex-col justify-between h-[58px] shadow-sm cursor-pointer active:scale-95";
    const staticCardClass = "relative overflow-hidden px-3 py-2 rounded-2xl border select-none flex flex-col justify-between h-[58px] shadow-sm cursor-default";
    const pulseClass = (colorClass: string, active: boolean) =>
      active ? `animate-stat-card-blink ${colorClass}` : "hover:-translate-y-0.5";

    const handleFilterCardClick = (key: string) => {
      if (activeStatTab === key) {
        setActiveStatTab("all");
        setPulsingStatCardKey(null);
      } else {
        setActiveStatTab(key);
        setPulsingStatCardKey(null);
      }
    };

    const handleInfoCardClick = (key: string) => {
      setPulsingStatCardKey((prev) => (prev === key ? null : key));
    };

    const isDistinct = true;
    const coreAccent = isDistinct ? "border-r-4 bg-white dark:bg-slate-900/90" : "";
    const statusAccent = isDistinct ? "border-t-[3px]" : "";

    switch (card.key) {
      case "total": {
        const isTotalActive = activeStatTab === "all";
        const isTotalPulsing = pulsingStatCardKey === "total" && isTotalActive;
        return (
          <div
            key="total"
            onClick={() => {
              setActiveStatTab("all");
              setPulsingStatCardKey((prev) => (prev === "total" ? null : "total"));
            }}
            className={`${baseCardClass} ${pulseClass("stat-pulse-blue", isTotalPulsing)} ${
              isTotalActive
                ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white border-blue-500 shadow-md shadow-blue-500/25"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-blue-600 dark:border-r-blue-500 text-blue-900 dark:text-blue-200 hover:bg-blue-50/70 dark:hover:bg-blue-950/40`
                : "bg-blue-50/90 dark:bg-blue-950/45 border-blue-200 dark:border-blue-800/80 text-blue-900 dark:text-blue-200 hover:bg-blue-100/90 dark:hover:bg-blue-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="إجمالي الشحنات">إجمالي الشحنات</span>
              <FileSpreadsheet className={`w-4 h-4 shrink-0 opacity-90 ${isTotalActive ? "text-white" : "text-blue-600 dark:text-blue-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isTotalActive ? "text-white" : "text-blue-950 dark:text-blue-100"}`}>{invoiceStatistics.total}</p>
          </div>
        );
      }

      case "filtered":
        return (
          <div
            key="filtered"
            onClick={() => handleInfoCardClick("filtered")}
            className={`${baseCardClass} ${pulseClass(isDistinct ? "stat-pulse-sky" : "stat-pulse-amber", isInfoPulsing)} ${
              isInfoPulsing
                ? isDistinct
                  ? "bg-gradient-to-br from-sky-500 to-sky-600 text-white border-sky-400 shadow-md shadow-sky-500/30"
                  : "bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-sky-500 dark:border-r-sky-400 text-sky-900 dark:text-sky-200 hover:bg-sky-50/70 dark:hover:bg-sky-950/40`
                : "bg-amber-50/90 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 hover:bg-amber-100/90 dark:hover:bg-amber-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="المطابق للبحث">المطابق للبحث</span>
              <Search className={`w-4 h-4 shrink-0 opacity-90 ${isInfoPulsing ? "text-white" : isDistinct ? "text-sky-600 dark:text-sky-400" : "text-amber-600 dark:text-amber-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isInfoPulsing ? "text-white" : isDistinct ? "text-sky-950 dark:text-sky-100" : "text-amber-950 dark:text-amber-100"}`}>{filteredInvoices.length}</p>
          </div>
        );

      case "withRep":
        return (
          <div
            key="withRep"
            onClick={() => handleFilterCardClick("withRep")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-teal", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-teal-600 to-teal-700 text-white border-teal-400 shadow-md shadow-teal-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-teal-600 dark:border-r-teal-500 text-teal-900 dark:text-teal-200 hover:bg-teal-50/70 dark:hover:bg-teal-950/40`
                : "bg-teal-50/90 dark:bg-teal-950/45 border-teal-200 dark:border-teal-800/80 text-teal-900 dark:text-teal-200 hover:bg-teal-100/90 dark:hover:bg-teal-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="بمندوب">بمندوب</span>
              <UserCheck className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-teal-600 dark:text-teal-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-teal-950 dark:text-teal-100"}`}>{scopedStatCardsStats.withRep}</p>
          </div>
        );

      case "withoutRep":
        return (
          <div
            key="withoutRep"
            onClick={() => handleFilterCardClick("withoutRep")}
            className={`${baseCardClass} ${pulseClass(isDistinct ? "stat-pulse-amber" : "stat-pulse-orange", isSelected)} ${
              isSelected
                ? isDistinct
                  ? "bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/30"
                  : "bg-gradient-to-br from-orange-500 to-orange-600 text-white border-orange-400 shadow-md shadow-orange-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-amber-500 dark:border-r-amber-400 text-amber-900 dark:text-amber-200 hover:bg-amber-50/70 dark:hover:bg-amber-950/40`
                : "bg-orange-50/90 dark:bg-orange-950/45 border-orange-200 dark:border-orange-800/80 text-orange-900 dark:text-orange-200 hover:bg-orange-100/90 dark:hover:bg-orange-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="بدون مندوب">بدون مندوب</span>
              <UserMinus className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : isDistinct ? "text-amber-600 dark:text-amber-400" : "text-orange-600 dark:text-orange-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : isDistinct ? "text-amber-950 dark:text-amber-100" : "text-orange-950 dark:text-orange-100"}`}>{scopedStatCardsStats.withoutRep}</p>
          </div>
        );

      case "duplicate":
        return (
          <div
            key="duplicate"
            onClick={() => handleFilterCardClick("duplicate")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-rose", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-rose-600 to-rose-700 text-white border-rose-400 shadow-md shadow-rose-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-rose-600 dark:border-r-rose-500 text-rose-900 dark:text-rose-200 hover:bg-rose-50/70 dark:hover:bg-rose-950/40`
                : "bg-rose-50/90 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/80 text-rose-900 dark:text-rose-200 hover:bg-rose-100/90 dark:hover:bg-rose-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="مكرر">مكرر</span>
              <AlertTriangle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-rose-600 dark:text-rose-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-rose-950 dark:text-rose-100"}`}>{scopedStatCardsStats.totalDuplicate}</p>
          </div>
        );

      case "withoutPhone":
        return (
          <div
            key="withoutPhone"
            onClick={() => handleFilterCardClick("withoutPhone")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-red", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-red-600 to-red-700 text-white border-red-400 shadow-md shadow-red-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-red-600 dark:border-r-red-500 text-red-900 dark:text-red-200 hover:bg-red-50/70 dark:hover:bg-red-950/40`
                : "bg-red-50/90 dark:bg-red-950/45 border-red-200 dark:border-red-800/80 text-red-900 dark:text-red-200 hover:bg-red-100/90 dark:hover:bg-red-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="بدون هاتف">بدون هاتف</span>
              <PhoneOff className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-red-600 dark:text-red-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-red-950 dark:text-red-100"}`}>{scopedStatCardsStats.withoutPhone}</p>
          </div>
        );

      case "withoutAmount":
        return (
          <div
            key="withoutAmount"
            onClick={() => handleFilterCardClick("withoutAmount")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-slate", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-slate-600 to-slate-700 text-white border-slate-400 shadow-md shadow-slate-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-slate-600 dark:border-r-slate-400 text-slate-800 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/70`
                : "bg-slate-100/95 dark:bg-slate-800/75 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-800"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="بدون مبلغ">بدون مبلغ</span>
              <AlertCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-slate-600 dark:text-slate-300"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-slate-900 dark:text-white"}`}>{scopedStatCardsStats.withoutAmount}</p>
          </div>
        );

      case "duplicateCode":
        return (
          <div
            key="duplicateCode"
            onClick={() => handleFilterCardClick("duplicateCode")}
            className={`${baseCardClass} ${
              isSelected
                ? `animate-stat-card-blink ${isDistinct ? "stat-pulse-purple" : "stat-pulse-rose"}`
                : scopedStatCardsStats.duplicateCodeCount > 0
                ? "animate-flash-rose"
                : "hover:-translate-y-0.5"
            } ${
              isSelected
                ? isDistinct
                  ? "bg-gradient-to-br from-fuchsia-600 to-purple-700 text-white border-fuchsia-400 shadow-md shadow-fuchsia-500/30"
                  : "bg-gradient-to-br from-rose-600 to-rose-700 text-white border-rose-400 shadow-md shadow-rose-500/30"
                : isDistinct
                ? scopedStatCardsStats.duplicateCodeCount > 0
                  ? `${coreAccent} border-fuchsia-400 dark:border-fuchsia-600 border-r-fuchsia-600 dark:border-r-fuchsia-500 bg-fuchsia-50/90 dark:bg-fuchsia-950/50 text-fuchsia-900 dark:text-fuchsia-200`
                  : `${coreAccent} border-slate-200 dark:border-slate-700 border-r-fuchsia-600 dark:border-r-fuchsia-500 text-fuchsia-900 dark:text-fuchsia-200 hover:bg-fuchsia-50/70 dark:hover:bg-fuchsia-950/40`
                : scopedStatCardsStats.duplicateCodeCount > 0
                ? "bg-rose-100/90 dark:bg-rose-950/60 border-rose-400 dark:border-rose-700 text-rose-900 dark:text-rose-200"
                : "bg-rose-50/75 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/70 text-rose-800 dark:text-rose-200 hover:bg-rose-100/85 dark:hover:bg-rose-900/50"
            }`}
            title="عرض الشحنات التي لها نفس الكود داخل نفس اليومية"
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="كود مكرر">كود مكرر</span>
              <AlertTriangle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : isDistinct ? "text-fuchsia-600 dark:text-fuchsia-400" : "text-rose-600 dark:text-rose-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : isDistinct ? "text-fuchsia-950 dark:text-fuchsia-100" : scopedStatCardsStats.duplicateCodeCount > 0 ? "text-rose-800 dark:text-rose-200" : "text-rose-950 dark:text-rose-100"}`}>{scopedStatCardsStats.duplicateCodeCount}</p>
          </div>
        );

      case "pendingDelivery":
        return (
          <div
            key="pendingDelivery"
            onClick={() => handleFilterCardClick("pendingDelivery")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-indigo", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white border-indigo-400 shadow-md shadow-indigo-500/30"
                : `${statusAccent} bg-indigo-50/90 dark:bg-indigo-950/45 border-indigo-200 dark:border-indigo-800/80 ${isDistinct ? "border-t-indigo-600 dark:border-t-indigo-400" : ""} text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/90 dark:hover:bg-indigo-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <div className="flex items-center gap-1.5 truncate">
                <span className={`w-2 h-2 rounded-full shrink-0 animate-pulse ${isSelected ? "bg-white" : "bg-indigo-500"}`} />
                <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="قيد التوصيل">قيد التوصيل</span>
              </div>
              <Clock className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-indigo-600 dark:text-indigo-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-indigo-950 dark:text-indigo-100"}`}>{filteredDeliveryStats.pendingDeliveryCount}</p>
          </div>
        );

      case "done":
        return (
          <div
            key="done"
            onClick={() => handleFilterCardClick("done")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-emerald", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-emerald-600 to-emerald-700 text-white border-emerald-400 shadow-md shadow-emerald-500/30"
                : `${statusAccent} bg-emerald-50/90 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/80 ${isDistinct ? "border-t-emerald-600 dark:border-t-emerald-400" : ""} text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/90 dark:hover:bg-emerald-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="تم">تم</span>
              <CheckCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-emerald-600 dark:text-emerald-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-emerald-950 dark:text-emerald-100"}`}>{filteredDeliveryStats.doneCount}</p>
          </div>
        );

      case "adjusted":
        return (
          <div
            key="adjusted"
            onClick={() => handleFilterCardClick("adjusted")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-amber", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/30"
                : `${statusAccent} bg-amber-50/90 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/80 ${isDistinct ? "border-t-amber-500 dark:border-t-amber-400" : ""} text-amber-900 dark:text-amber-200 hover:bg-amber-100/90 dark:hover:bg-amber-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="تعديل سعر">تعديل سعر</span>
              <TrendingUp className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-amber-600 dark:text-amber-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-amber-950 dark:text-amber-100"}`}>{filteredDeliveryStats.adjustedCount}</p>
          </div>
        );

      case "shipping":
        return (
          <div
            key="shipping"
            onClick={() => handleFilterCardClick("shipping")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-cyan", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-cyan-600 to-cyan-700 text-white border-cyan-400 shadow-md shadow-cyan-500/30"
                : `${statusAccent} bg-cyan-50/90 dark:bg-cyan-950/45 border-cyan-200 dark:border-cyan-800/80 ${isDistinct ? "border-t-cyan-600 dark:border-t-cyan-400" : ""} text-cyan-900 dark:text-cyan-200 hover:bg-cyan-100/90 dark:hover:bg-cyan-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <div className="truncate pr-1">
                <span className="text-[11px] font-bold uppercase tracking-wider truncate block" title="شحن">شحن</span>
                {!isSelected && (
                  <span className="text-[10px] block truncate leading-none mt-0.5 font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {formatCurrency(filteredDeliveryStats.shippingTotalMoney)}
                  </span>
                )}
              </div>
              <Truck className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-cyan-600 dark:text-cyan-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-cyan-950 dark:text-cyan-100"}`}>{filteredDeliveryStats.shippingCount}</p>
          </div>
        );

      case "deferred":
        return (
          <div
            key="deferred"
            onClick={() => handleFilterCardClick("deferred")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-purple", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-purple-600 to-purple-700 text-white border-purple-400 shadow-md shadow-purple-500/30"
                : `${statusAccent} bg-purple-50/90 dark:bg-purple-950/45 border-purple-200 dark:border-purple-800/80 ${isDistinct ? "border-t-purple-600 dark:border-t-purple-400" : ""} text-purple-900 dark:text-purple-200 hover:bg-purple-100/90 dark:hover:bg-purple-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="مؤجل">مؤجل</span>
              <CalendarCheck2 className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-purple-600 dark:text-purple-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-purple-950 dark:text-purple-100"}`}>{filteredDeliveryStats.deferredCount}</p>
          </div>
        );

      case "cancel":
        return (
          <div
            key="cancel"
            onClick={() => handleFilterCardClick("cancel")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-rose", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-rose-600 to-rose-700 text-white border-rose-400 shadow-md shadow-rose-500/30"
                : `${statusAccent} bg-rose-50/90 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/80 ${isDistinct ? "border-t-rose-600 dark:border-t-rose-400" : ""} text-rose-900 dark:text-rose-200 hover:bg-rose-100/90 dark:hover:bg-rose-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="الغاء">الغاء</span>
              <XCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-rose-600 dark:text-rose-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-rose-950 dark:text-rose-100"}`}>{filteredDeliveryStats.cancelCount}</p>
          </div>
        );

      case "majash":
        return (
          <div
            key="majash"
            onClick={() => handleFilterCardClick("majash")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-orange", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-orange-500 to-orange-600 text-white border-orange-400 shadow-md shadow-orange-500/30"
                : `${statusAccent} bg-orange-50/90 dark:bg-orange-950/45 border-orange-200 dark:border-orange-800/80 ${isDistinct ? "border-t-orange-600 dark:border-t-orange-400" : ""} text-orange-900 dark:text-orange-200 hover:bg-orange-100/90 dark:hover:bg-orange-900/55`
            }`}
            title="عرض شحنات مجاش"
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="مجاش">مجاش</span>
              <UserX className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-orange-600 dark:text-orange-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-orange-950 dark:text-orange-100"}`}>{filteredDeliveryStats.majashCount}</p>
          </div>
        );

      case "pendingHold":
        return (
          <div
            key="pendingHold"
            onClick={() => handleFilterCardClick("pendingHold")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-yellow", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-yellow-500 to-yellow-600 text-white border-yellow-400 shadow-md shadow-yellow-500/30"
                : `${statusAccent} bg-yellow-50/95 dark:bg-yellow-950/45 border-yellow-200 dark:border-yellow-800/80 ${isDistinct ? "border-t-yellow-500 dark:border-t-yellow-400" : ""} text-yellow-900 dark:text-yellow-200 hover:bg-yellow-100/90 dark:hover:bg-yellow-900/55`
            }`}
            title="عرض الشحنات المعلقة"
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider truncate" title="معلق">معلق</span>
              <PauseCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-yellow-600 dark:text-yellow-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-yellow-950 dark:text-yellow-100"}`}>{filteredDeliveryStats.pendingHoldCount}</p>
          </div>
        );

      case "paid":
        return (
          <div
            key="paid"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-emerald-600 to-teal-700 border-emerald-500/70 text-white shadow-sm"
                : "bg-emerald-50/90 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-emerald-50" : ""}`} title="المدفوع">المدفوع</span>
              <DollarSign className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-emerald-100" : "text-emerald-600 dark:text-emerald-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-emerald-950 dark:text-emerald-100"}`} title={formatCurrency(visibleStats.paidTotal)}>
              {formatCurrency(visibleStats.paidTotal)}
            </p>
          </div>
        );

      case "repCommission":
        return (
          <div
            key="repCommission"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-violet-600 to-purple-700 border-violet-500/70 text-white shadow-sm"
                : "bg-violet-50/90 dark:bg-violet-950/45 border-violet-200 dark:border-violet-800/80 text-violet-900 dark:text-violet-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <div className="truncate">
                <span className={`text-[11px] font-bold uppercase tracking-wider truncate block ${isDistinct ? "text-violet-50" : ""}`} title="عمولة المندوب">عمولة المندوب</span>
                <span className={`text-[10px] block truncate leading-none ${isDistinct ? "text-violet-200" : "text-violet-600/80 dark:text-violet-300/80"}`}>المناديب: {visibleStats.visibleRepsCount}</span>
              </div>
              <HelpCircle className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-violet-100" : "text-violet-600 dark:text-violet-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-violet-950 dark:text-violet-100"}`} title={formatCurrency(visibleStats.repCommissionTotal)}>
              {formatCurrency(visibleStats.repCommissionTotal)}
            </p>
          </div>
        );

      case "afterCommission":
        return (
          <div
            key="afterCommission"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-sky-600 to-blue-700 border-sky-500/70 text-white shadow-sm"
                : "bg-sky-50/90 dark:bg-sky-950/45 border-sky-200 dark:border-sky-800/80 text-sky-900 dark:text-sky-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-sky-50" : ""}`} title="بعد خصم العمولة">بعد خصم العمولة</span>
              <Coins className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-sky-100" : "text-sky-600 dark:text-sky-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-sky-950 dark:text-sky-100"}`} title={formatCurrency(visibleStats.afterCommissionTotal)}>
              {formatCurrency(visibleStats.afterCommissionTotal)}
            </p>
          </div>
        );

      case "tawreed":
        return (
          <div
            key="tawreed"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-amber-600 to-orange-700 border-amber-500/70 text-white shadow-sm"
                : "bg-amber-50/90 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-amber-50" : ""}`} title="التوريد">التوريد</span>
              <ArrowDownToLine className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-amber-100" : "text-amber-600 dark:text-amber-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-amber-950 dark:text-amber-100"}`} title={formatCurrency(visibleStats.tawreedTotal)}>
              {formatCurrency(visibleStats.tawreedTotal)}
            </p>
          </div>
        );

      case "amountCol":
        return (
          <div
            key="amountCol"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-slate-700 to-slate-900 border-slate-600/80 text-white shadow-sm"
                : "bg-blue-50/90 dark:bg-blue-950/45 border-blue-200 dark:border-blue-800/80 text-blue-900 dark:text-blue-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-slate-100" : ""}`} title="المبلغ">المبلغ</span>
              <Banknote className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-slate-200" : "text-blue-600 dark:text-blue-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-blue-950 dark:text-blue-100"}`} title={formatCurrency(visibleStats.amountColTotal)}>
              {formatCurrency(visibleStats.amountColTotal)}
            </p>
          </div>
        );

      case "shippingTotal":
        return (
          <div
            key="shippingTotal"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-cyan-600 to-teal-700 border-cyan-500/70 text-white shadow-sm"
                : "bg-teal-50/90 dark:bg-teal-950/45 border-teal-200 dark:border-teal-800/80 text-teal-900 dark:text-teal-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-cyan-50" : ""}`} title="الشحن">الشحن</span>
              <Truck className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-cyan-100" : "text-teal-600 dark:text-teal-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-teal-950 dark:text-teal-100"}`} title={formatCurrency(visibleStats.shippingColTotal)}>
              {formatCurrency(visibleStats.shippingColTotal)}
            </p>
          </div>
        );

      case "net":
        return (
          <div
            key="net"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-indigo-600 to-violet-800 border-indigo-500/70 text-white shadow-sm"
                : "bg-indigo-50/90 dark:bg-indigo-950/45 border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-indigo-50" : ""}`} title="الصافي">الصافي</span>
              <Scale className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-indigo-100" : "text-indigo-600 dark:text-indigo-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-indigo-950 dark:text-indigo-100"}`} title={formatCurrency(visibleStats.netColTotal)}>
              {formatCurrency(visibleStats.netColTotal)}
            </p>
          </div>
        );

      default:
        return null;
    }
}
