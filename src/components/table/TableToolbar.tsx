import { Filter, ChevronLeft, Plus, Download, ChevronDown, FileSpreadsheet, User, Tag, FileText, Printer, RefreshCw, Search, PaintBucket, RotateCcw, Type, Columns } from "lucide-react";
import { UI_INPUT } from "../ui/surfaceStyles";
import React from "react";
import { InvoiceRow } from "../../types";

export interface TableToolbarProps {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarSelectedFiltersCount: any;
  setIsAddDataModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  invoices: InvoiceRow[];
  setIsExportDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isExportDropdownOpen: boolean;
  saveWorkToDevice: () => Promise<void>;
  exportDividedFiles: (divKey: "rep" | "sender") => Promise<void>;
  exportVisiblePdf: () => Promise<void>;
  triggerLabelsPrint: () => Promise<void>;
  setIsBulkActionChooserOpen: React.Dispatch<React.SetStateAction<boolean>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  clearAllFilters: () => void;
  isFilterActive: boolean;
  activeFiltersCount: any;
  toolbarColorPickerRef: any;
  setOpenColorPicker: React.Dispatch<React.SetStateAction<"bg" | "text" | null>>;
  setOpenToolbarColorPicker: React.Dispatch<React.SetStateAction<"bg" | "text" | null>>;
  openToolbarColorPicker: "bg" | "text" | null;
  applyStyleToSelectedRows: (styleUpdate: { bg?: string; color?: string; }) => void;
  fillSwatches: string[];
  textSwatches: string[];
  setIsColumnsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function TableToolbar({
  sidebarCollapsed,
  setSidebarCollapsed,
  sidebarSelectedFiltersCount,
  setIsAddDataModalOpen,
  invoices,
  setIsExportDropdownOpen,
  isExportDropdownOpen,
  saveWorkToDevice,
  exportDividedFiles,
  exportVisiblePdf,
  triggerLabelsPrint,
  setIsBulkActionChooserOpen,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
  clearAllFilters,
  isFilterActive,
  activeFiltersCount,
  toolbarColorPickerRef,
  setOpenColorPicker,
  setOpenToolbarColorPicker,
  openToolbarColorPicker,
  applyStyleToSelectedRows,
  fillSwatches,
  textSwatches,
  setIsColumnsModalOpen,
}: TableToolbarProps) {
  return (
    <div className="relative z-30 shrink-0 px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 bg-slate-50/60 dark:bg-slate-900/60">
      {sidebarCollapsed && (
        <button
          type="button"
          onClick={() => setSidebarCollapsed(false)}
          className="h-9 px-3 bg-blue-600 hover:bg-blue-700 text-white border border-blue-500 dark:border-blue-400 rounded-xl transition-all flex items-center gap-1.5 text-xs font-extrabold cursor-pointer shrink-0 animate-filter-blink"
          title="إظهار التصفية السريعة الجانبية"
        >
          <Filter className="w-3.5 h-3.5 shrink-0" />
          <span>التصفية</span>
          {sidebarSelectedFiltersCount > 0 && (
            <span className="px-1.5 py-0.5 text-[11px] font-black bg-white text-blue-700 rounded-lg leading-none font-mono">
              {sidebarSelectedFiltersCount}
            </span>
          )}
          <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
        </button>
      )}
    
      <button
        type="button"
        onClick={() => setIsAddDataModalOpen(true)}
        className="h-9 px-3 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
        title="إضافة شحنات باللصق أو من ملف إكسل"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>إضافة</span>
      </button>
    
      {invoices.length > 0 && (
        <>
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
              className="h-9 px-3 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm flex items-center gap-1 transition-all cursor-pointer"
              title="تصدير الشحنات"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير</span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>
    
            {isExportDropdownOpen && (
              <div className="absolute right-0 mt-2 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 flex flex-col gap-1 w-48 text-right">
                <button
                  type="button"
                  onClick={saveWorkToDevice}
                  className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>تصدير الشحنات الظاهرة</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportDividedFiles("rep")}
                  className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>تصدير للمناديب (الظاهر)</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportDividedFiles("sender")}
                  className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>تصدير للراسل (الظاهر)</span>
                </button>
                <div className="h-px bg-slate-100 dark:bg-slate-800 my-0.5" />
                <button
                  type="button"
                  onClick={exportVisiblePdf}
                  className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>تصدير PDF (الظاهر)</span>
                </button>
              </div>
            )}
          </div>
    
          <button
            type="button"
            onClick={triggerLabelsPrint}
            className="h-9 px-3 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
            title="طباعة بوليصات الفواتير المحددة للتوصيل"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة</span>
          </button>
    
          <button
            type="button"
            onClick={() => setIsBulkActionChooserOpen(true)}
            className="h-9 px-3 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
            title="الاختيار بين مسح QR أو التحديث الجماعي للشحنات"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>تحديث جماعي</span>
          </button>
        </>
      )}
    
      <div className="relative w-36 sm:w-44 shrink-0">
        <input
          type="text"
          placeholder="بحث فوري..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1);
          }}
          className={`${UI_INPUT} w-full pr-7 pl-2`}
          aria-label="البحث الفوري"
        />
        <Search className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      </div>
    
      <button
        type="button"
        onClick={clearAllFilters}
        className={`h-9 px-2.5 text-[11px] font-bold border rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${
          isFilterActive
            ? "border-rose-400 text-rose-700 bg-rose-100 hover:bg-rose-200 animate-flash-rose dark:bg-rose-950/55 dark:text-rose-250 dark:border-rose-800"
            : "border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 dark:border-rose-950/30 dark:bg-rose-950/20 dark:text-rose-400"
        }`}
        title="مسح كافة شروط البحث والتصفية المطبقة"
      >
        مسح الفلاتر ({activeFiltersCount})
      </button>
    
      <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" />
    
      {/* أدوات تلوين الخلية والخط وتنسيق الأعمدة بجوار زر التحديث الجماعي */}
      <div ref={toolbarColorPickerRef} className="flex items-center gap-1.5 shrink-0">
        {/* لون تعبئة الخلية */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setOpenColorPicker(null);
              setOpenToolbarColorPicker(openToolbarColorPicker === "bg" ? null : "bg");
            }}
            className={`relative px-2 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs ${
              openToolbarColorPicker === "bg"
                ? "bg-amber-500 border-amber-600 text-white ring-2 ring-amber-400/40 dark:bg-amber-500 dark:border-amber-400"
                : "bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100 hover:border-amber-400 dark:bg-amber-950/50 dark:border-amber-700/80 dark:text-amber-300 dark:hover:bg-amber-900/60"
            }`}
            title="تغيير لون تعبئة الصف/الخلايا المحددة"
            aria-label="تغيير لون الخلية"
          >
            <PaintBucket className="w-4 h-4" />
            <span
              className={`hidden md:inline-block w-2.5 h-1 rounded-full ${
                openToolbarColorPicker === "bg" ? "bg-white/90" : "bg-amber-500 dark:bg-amber-400"
              }`}
            />
          </button>
          {openToolbarColorPicker === "bg" && (
            <div className="absolute top-full mt-2 right-0 p-2.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 rounded-xl shadow-xl z-50 w-48">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                  <PaintBucket className="w-3 h-3 text-amber-500" />
                  لون تعبئة الخلية
                </span>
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
            onClick={() => {
              setOpenColorPicker(null);
              setOpenToolbarColorPicker(openToolbarColorPicker === "text" ? null : "text");
            }}
            className={`relative px-2 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs ${
              openToolbarColorPicker === "text"
                ? "bg-sky-600 border-sky-700 text-white ring-2 ring-sky-400/40 dark:bg-sky-500 dark:border-sky-400"
                : "bg-sky-50 border-sky-300 text-sky-700 hover:bg-sky-100 hover:border-sky-400 dark:bg-sky-950/50 dark:border-sky-700/80 dark:text-sky-300 dark:hover:bg-sky-900/60"
            }`}
            title="تغيير لون الخط للصفوف المحددة"
            aria-label="تغيير لون الخط"
          >
            <Type className="w-4 h-4" />
            <span
              className={`hidden md:inline-block w-2.5 h-1 rounded-full ${
                openToolbarColorPicker === "text" ? "bg-white/90" : "bg-sky-500 dark:bg-sky-400"
              }`}
            />
          </button>
          {openToolbarColorPicker === "text" && (
            <div className="absolute top-full mt-2 right-0 p-2.5 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800/70 rounded-xl shadow-xl z-50 w-48">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                  <Type className="w-3 h-3 text-sky-500" />
                  لون الخط
                </span>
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
    
        {/* تنسيق الأعمدة */}
        <button
          type="button"
          onClick={() => setIsColumnsModalOpen(true)}
          className="px-2 py-1.5 rounded-lg border border-teal-300 dark:border-teal-700/80 bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 hover:border-teal-400 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 transition-all cursor-pointer flex items-center justify-center shadow-xs"
          title="تنسيق وترتيب الأعمدة"
          aria-label="تنسيق الأعمدة"
        >
          <Columns className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
