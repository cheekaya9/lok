import { motion, AnimatePresence } from "motion/react";
import { RepAccountDropdown } from "../ui/RepAccountDropdown";
import { StatusDropdown } from "../ui/StatusDropdown";
import { ColumnValueControl } from "../ui/ColumnValueControl";
import { Check, PaintBucket, RotateCcw, Type, Copy, Printer, Trash2, PauseCircle, Archive, ArchiveRestore, X } from "lucide-react";
import React from "react";
import { UserAccountRow } from "../../utils/accountsApi";

export interface FloatingBulkBarProps {
  sidebarCollapsed: boolean;
  selectedRowIds: Set<number>;
  bulkRepName: string;
  setBulkRepName: React.Dispatch<React.SetStateAction<string>>;
  dbRepAccounts: UserAccountRow[];
  isLoadingDbRepAccounts: boolean;
  dbRepAccountsError: string;
  loadDbRepAccounts: any;
  canCreateRepAccount: boolean;
  setCreateRepModalTarget: React.Dispatch<React.SetStateAction<{
    target: "main" | "modal" | "qr";
    initialName: string;
  } | null>>;
  bulkStatusName: string;
  setBulkStatusName: React.Dispatch<React.SetStateAction<string>>;
  editableColumnOptions: any;
  bulkCustomCol: string;
  setBulkCustomCol: React.Dispatch<React.SetStateAction<string>>;
  bulkCustomVal: string;
  setBulkCustomVal: React.Dispatch<React.SetStateAction<string>>;
  hasPendingChange: boolean;
  openBulkConfirmPreview: (target: "main" | "modal" | "qr", rawRepName: string, rawStatusName: string, rawCustomCol?: string, rawCustomVal?: string) => void;
  setOpenColorPicker: React.Dispatch<React.SetStateAction<"bg" | "text" | null>>;
  openColorPicker: "bg" | "text" | null;
  applyStyleToSelectedRows: (styleUpdate: { bg?: string; color?: string; }) => void;
  fillSwatches: string[];
  textSwatches: string[];
  handleCopySelectedShipments: () => Promise<void>;
  triggerLabelsPrint: () => Promise<void>;
  canDeleteShipments: boolean;
  handleBulkDelete: () => void;
  handleBulkArchive: () => void;
  dailyMode: string;
  handleBulkHold: () => void;
  setSelectedRowIds: React.Dispatch<React.SetStateAction<Set<number>>>;
}

export function FloatingBulkBar({
  sidebarCollapsed,
  selectedRowIds,
  bulkRepName,
  setBulkRepName,
  dbRepAccounts,
  isLoadingDbRepAccounts,
  dbRepAccountsError,
  loadDbRepAccounts,
  canCreateRepAccount,
  setCreateRepModalTarget,
  bulkStatusName,
  setBulkStatusName,
  editableColumnOptions,
  bulkCustomCol,
  setBulkCustomCol,
  bulkCustomVal,
  setBulkCustomVal,
  hasPendingChange,
  openBulkConfirmPreview,
  setOpenColorPicker,
  openColorPicker,
  applyStyleToSelectedRows,
  fillSwatches,
  textSwatches,
  handleCopySelectedShipments,
  triggerLabelsPrint,
  canDeleteShipments,
  handleBulkDelete,
  handleBulkArchive,
  dailyMode,
  handleBulkHold,
  setSelectedRowIds,
}: FloatingBulkBarProps) {
  return (
    <div
      className={`fixed bottom-3 z-40 flex justify-center pointer-events-none transition-all duration-100 ${
        sidebarCollapsed
          ? "right-4 left-4 lg:right-7 lg:left-4"
          : "right-3 left-3 lg:right-[348px] lg:left-4"
      }`}
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ duration: 0.12 }}
        className="pointer-events-auto w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.16)] dark:shadow-[0_10px_34px_rgba(0,0,0,0.55)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-slate-800 dark:text-slate-100"
        dir="rtl"
      >
        <div className="flex items-center gap-2 shrink-0">
          <div className="min-w-7 h-7 px-2 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs tabular-nums shadow-sm">
            {selectedRowIds.size}
          </div>
          <span className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
            شحنة محددة
          </span>
        </div>
    
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {/* تعديل المندوب الجماعي (حسابات المندوبين المسجلين في قاعدة البيانات فقط) */}
          <div className="flex items-center gap-1 font-sans">
            <span className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">المندوب:</span>
            <RepAccountDropdown
              value={bulkRepName}
              onChange={setBulkRepName}
              repAccounts={dbRepAccounts}
              isLoading={isLoadingDbRepAccounts}
              error={dbRepAccountsError}
              onRefresh={loadDbRepAccounts}
              canCreateRep={canCreateRepAccount}
              onOpenCreate={(initialName) =>
                setCreateRepModalTarget({ target: "main", initialName })
              }
              accent="blue"
            />
          </div>
    
          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />
    
          {/* تعديل الحالة الجماعي */}
          <div className="flex items-center gap-1 font-sans">
            <span className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">الحالة:</span>
            <StatusDropdown
              value={bulkStatusName}
              onChange={setBulkStatusName}
              accent="blue"
            />
          </div>
    
          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />
    
          {/* اختيار رأس عمود وكتابة قيمة للتحديث الجماعي */}
          <ColumnValueControl
            columns={editableColumnOptions}
            selectedColumn={bulkCustomCol}
            onColumnChange={setBulkCustomCol}
            value={bulkCustomVal}
            onValueChange={setBulkCustomVal}
            accent="blue"
          />
    
          {/* زر التنفيذ يظهر عند اختيار مندوب أو حالة أو كتابة قيمة لعمود */}
          <AnimatePresence>
            {hasPendingChange && (
              <motion.button
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ duration: 0.1 }}
                type="button"
                onClick={() =>
                  openBulkConfirmPreview(
                    "main",
                    bulkRepName,
                    bulkStatusName,
                    bulkCustomCol,
                    bulkCustomVal
                  )
                }
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black rounded-lg shadow-sm shadow-emerald-600/20 transition-all flex items-center gap-1 cursor-pointer"
                title="معاينة التعديلات قبل وبعد وتنفيذها"
              >
                <Check className="w-3.5 h-3.5" />
                <span>تنفيذ</span>
              </motion.button>
            )}
          </AnimatePresence>
    
          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />
    
          {/* لون تعبئة الخلية */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenColorPicker(openColorPicker === "bg" ? null : "bg")}
              className={`p-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                openColorPicker === "bg"
                  ? "bg-amber-50 border-amber-400 text-amber-700 dark:bg-amber-950/50 dark:border-amber-600 dark:text-amber-300"
                  : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
              title="تغيير لون تعبئة الصف/الخلايا المحددة"
              aria-label="تغيير لون الخلية"
            >
              <PaintBucket className="w-3.5 h-3.5" />
            </button>
            {openColorPicker === "bg" && (
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 w-48">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">لون تعبئة الخلية</span>
                  <button
                    type="button"
                    onClick={() => applyStyleToSelectedRows({ bg: null })}
                    className="text-[10px] text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                    title="إزالة اللون"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-1.5 mb-2">
                  {fillSwatches.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => applyStyleToSelectedRows({ bg: hex })}
                      className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform cursor-pointer"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <span>لون مخصص</span>
                  <input
                    type="color"
                    defaultValue="#fef9c3"
                    onChange={(e) => applyStyleToSelectedRows({ bg: e.target.value })}
                    className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                </label>
              </div>
            )}
          </div>
    
          {/* لون الخط */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenColorPicker(openColorPicker === "text" ? null : "text")}
              className={`p-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                openColorPicker === "text"
                  ? "bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-950/50 dark:border-blue-600 dark:text-blue-300"
                  : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
              title="تغيير لون الخط للصفوف المحددة"
              aria-label="تغيير لون الخط"
            >
              <Type className="w-3.5 h-3.5" />
            </button>
            {openColorPicker === "text" && (
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 w-48">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">لون الخط</span>
                  <button
                    type="button"
                    onClick={() => applyStyleToSelectedRows({ color: null })}
                    className="text-[10px] text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                    title="استعادة لون الخط"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {textSwatches.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => applyStyleToSelectedRows({ color: hex })}
                      className="w-5 h-5 rounded-md border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform cursor-pointer"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <span>لون مخصص</span>
                  <input
                    type="color"
                    defaultValue="#dc2626"
                    onChange={(e) => applyStyleToSelectedRows({ color: e.target.value })}
                    className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                </label>
              </div>
            )}
          </div>
    
          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />
    
          <button
            type="button"
            onClick={handleCopySelectedShipments}
            className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:hover:bg-sky-900/50 dark:text-sky-300 dark:border-sky-800/70 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 font-sans cursor-pointer"
            title={`نسخ بيانات الشحنات المحددة (${selectedRowIds.size})`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>نسخ</span>
          </button>
    
          <button
            type="button"
            onClick={triggerLabelsPrint}
            className="px-2.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold rounded-lg shadow-sm transition-all flex items-center gap-1 font-sans cursor-pointer"
            title={`طباعة الشحنات المحددة (${selectedRowIds.size})`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة</span>
          </button>
    
          {canDeleteShipments ? (
            <>
            <button
              type="button"
              onClick={handleBulkArchive}
              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-800/70 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 font-sans cursor-pointer"
              title={dailyMode === "archived" ? "إلغاء أرشفة الشحنات المحددة" : "أرشفة الشحنات المحددة"}
            >
              {dailyMode === "archived" ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
              <span>{dailyMode === "archived" ? "إلغاء الأرشفة" : "أرشفة"}</span>
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-300 dark:border-rose-800/70 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 font-sans cursor-pointer"
              title="حذف الشحنات المحددة (يتطلب كلمة المرور)"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleBulkHold}
              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 dark:text-amber-300 dark:border-amber-800/70 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 font-sans cursor-pointer"
              title="تحويل الشحنات المحددة إلى حالة معلق مع كتابة السبب"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span>معلق</span>
            </button>
          )}
    
          <button
            type="button"
            onClick={() => setSelectedRowIds(new Set())}
            aria-label="الغاء التحديد"
            title="الغاء التحديد"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
