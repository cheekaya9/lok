import React from "react";
import { ArrowUp, ArrowDown, Columns, Check, PaintBucket, Type } from "lucide-react";
import { createPortal } from "react-dom";
import { InvoiceRow, ColumnConfig } from "../../types";
import { CellColorStyle } from "../../utils/excelStyles";

export interface ShipmentsTableProps {
  tableContainerRef: any;
  quickRepColWidth: number;
  colConfigs: ColumnConfig[];
  toggleSelectAllRows: () => void;
  selectedRowIds: Set<number>;
  filteredInvoices: any;
  quickRepName: string;
  setQuickRepName: React.Dispatch<React.SetStateAction<string>>;
  setQuickRepColWidth: React.Dispatch<React.SetStateAction<number>>;
  sortConfig: {
    colKey: string;
    direction: "asc" | "desc";
  } | null;
  filteredColumnKeys: any;
  bgColorFilter: string | null;
  textColorFilter: string | null;
  activeColFilterDropdown: string | null;
  setColFilterSearch: React.Dispatch<React.SetStateAction<string>>;
  activeColFilterBtnRef: any;
  setColFilterPopoverStyle: React.Dispatch<React.SetStateAction<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>>;
  setActiveColFilterDropdown: React.Dispatch<React.SetStateAction<string | null>>;
  computeColFilterPopoverPos: any;
  colFilterPopoverStyle: {
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null;
  activeColumnFilterMeta: any;
  colFilters: Record<string, string[]>;
  colFilterSearch: string;
  setSortConfig: React.Dispatch<React.SetStateAction<{
    colKey: string;
    direction: "asc" | "desc";
  } | null>>;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  setBgColorFilter: React.Dispatch<React.SetStateAction<string | null>>;
  usedTableColors: any;
  setTextColorFilter: React.Dispatch<React.SetStateAction<string | null>>;
  toggleColumnSelectAllFilter: (colKey: string, allUniqueValues: string[]) => void;
  toggleColumnHeaderValueFilter: (colKey: string, value: string, allUniqueValues: string[]) => void;
  setColConfigs: React.Dispatch<React.SetStateAction<ColumnConfig[]>>;
  paginatedData: any;
  rowStyles: Record<number, { bg?: string; color?: string }>;
  toggleSelectRow: (id: number) => void;
  currentPage: number;
  rowsPerPage: number;
  fastAssignRepToRow: (rowId: number) => void;
  activeCell: { rowId: number; colKey: string } | null;
  fillDrag: {
    colKey: string;
    sourceRowIndex: number;
    currentRowIndex: number;
    value: string;
  } | null;
  isDuplicateCell: (row: InvoiceRow, colKey: string) => "phone" | "code";
  cellStyles: Record<number, Record<string, CellColorStyle>>;
  setActiveCell: React.Dispatch<React.SetStateAction<{ rowId: number; colKey: string } | null>>;
  handleCellBlur: (rowId: number, colKey: string, newValue: string, tdEl?: HTMLElement) => void;
  getCellClassName: (row: InvoiceRow, colKey: string) => string;
  fillDragRef: any;
  setFillDrag: React.Dispatch<React.SetStateAction<{
    colKey: string;
    sourceRowIndex: number;
    currentRowIndex: number;
    value: string;
  } | null>>;
}

export function ShipmentsTable({
  tableContainerRef,
  quickRepColWidth,
  colConfigs,
  toggleSelectAllRows,
  selectedRowIds,
  filteredInvoices,
  quickRepName,
  setQuickRepName,
  setQuickRepColWidth,
  sortConfig,
  filteredColumnKeys,
  bgColorFilter,
  textColorFilter,
  activeColFilterDropdown,
  setColFilterSearch,
  activeColFilterBtnRef,
  setColFilterPopoverStyle,
  setActiveColFilterDropdown,
  computeColFilterPopoverPos,
  colFilterPopoverStyle,
  activeColumnFilterMeta,
  colFilters,
  colFilterSearch,
  setSortConfig,
  setCurrentPage,
  setBgColorFilter,
  usedTableColors,
  setTextColorFilter,
  toggleColumnSelectAllFilter,
  toggleColumnHeaderValueFilter,
  setColConfigs,
  paginatedData,
  rowStyles,
  toggleSelectRow,
  currentPage,
  rowsPerPage,
  fastAssignRepToRow,
  activeCell,
  fillDrag,
  isDuplicateCell,
  cellStyles,
  setActiveCell,
  handleCellBlur,
  getCellClassName,
  fillDragRef,
  setFillDrag,
}: ShipmentsTableProps) {
  return (
      <div 
        ref={tableContainerRef}
        className="shipments-table-scroll flex-1 min-h-0 overflow-auto relative"
        style={{
          "--col-quick-rep-width": `${quickRepColWidth}px`,
          ...colConfigs.reduce((acc, col) => {
            acc[`--col-${col.key}-width`] = `${col.width || 120}px`;
            return acc;
          }, {} as Record<string, string>)
        } as React.CSSProperties}
      >
        <table className="w-full text-right border-collapse table-fixed select-none">
        <thead className="sticky top-0 z-10 bg-emerald-600 dark:bg-emerald-700 text-white shadow-[0_2px_6px_rgba(5,150,105,0.22)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
          <tr>
            {/* Mass Select checkbox */}
            <th
              onClick={toggleSelectAllRows}
              className="w-14 px-2 py-3 text-center bg-emerald-600 dark:bg-emerald-700 border-b border-emerald-500/60 dark:border-emerald-600/60 cursor-pointer"
              title="تحديد / إلغاء تحديد جميع الشحنات"
            >
              <input
                type="checkbox"
                checked={selectedRowIds.size === filteredInvoices.length && filteredInvoices.length > 0}
                onChange={toggleSelectAllRows}
                onClick={(e) => e.stopPropagation()}
                className="w-5 h-5 rounded-md accent-white cursor-pointer align-middle"
              />
            </th>
    
            {/* Sequential row number column */}
            <th
              className="w-12 px-2 py-2.5 text-center font-bold text-[11px] text-white bg-emerald-600 dark:bg-emerald-700 border-b border-emerald-500/60 dark:border-emerald-600/60 select-none"
              title="ترقيم الصفوف"
            >
              #
            </th>
    
            {/* Standard mapped Excel Columns & Quick Rep action column */}
            {colConfigs.map((col) => {
              if (!col.visible) return null;
              if (col.key === "quickRep") {
                return (
                  <th
                    key="quickRep"
                    className="relative px-2 py-1 text-center bg-emerald-600 dark:bg-emerald-700 border-b border-emerald-500/60 dark:border-emerald-600/60"
                    style={{ width: "var(--col-quick-rep-width)" }}
                  >
                    <input
                      type="text"
                      placeholder="تعيين سريع"
                      value={quickRepName}
                      onChange={(e) => setQuickRepName(e.target.value)}
                      className="w-full text-center text-xs font-bold text-slate-800 bg-white/95 dark:bg-slate-900 border border-emerald-300/60 dark:border-emerald-500/40 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/60 placeholder-slate-400 dark:text-white"
                      title="اكتب اسم المندوب هنا لتعيينه سريعاً"
                    />
                    {/* Column resizer strip */}
                    <div
                      onMouseDown={(e) => {
                        e.preventDefault();
                        const startX = e.pageX;
                        const startWidth = quickRepColWidth;
                        let lastWidth = startWidth;
                        const handleMouseMove = (moveEvent: MouseEvent) => {
                          const diff = startX - moveEvent.pageX;
                          const newWidth = Math.max(80, startWidth + diff);
                          lastWidth = newWidth;
                          if (tableContainerRef.current) {
                            tableContainerRef.current.style.setProperty("--col-quick-rep-width", `${newWidth}px`);
                          }
                        };
                        const handleMouseUp = () => {
                          setQuickRepColWidth(lastWidth);
                          window.removeEventListener("mousemove", handleMouseMove);
                          window.removeEventListener("mouseup", handleMouseUp);
                        };
                        window.addEventListener("mousemove", handleMouseMove);
                        window.addEventListener("mouseup", handleMouseUp);
                      }}
                      className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-400 select-none z-10"
                    />
                  </th>
                );
              }
              const isSortedThisCol = sortConfig?.colKey === col.key;
              const isColFiltered = filteredColumnKeys.has(col.key);
              const hasFilterApplied =
                isColFiltered ||
                bgColorFilter !== null ||
                textColorFilter !== null;
              
              return (
                <th 
                  key={col.key} 
                  className={`relative px-2.5 py-2.5 font-bold text-[11px] border-b text-right group select-none overflow-visible align-middle transition-colors ${
                    isColFiltered
                      ? "animate-col-filter-flash text-yellow-100 border-yellow-300"
                      : "text-white border-emerald-500/60 dark:border-emerald-600/60"
                  }`}
                  style={{ width: `var(--col-${col.key}-width)` }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate flex items-center gap-1">
                      {col.label}
                      {isSortedThisCol && (
                        sortConfig?.direction === "asc"
                          ? <ArrowUp className="w-3 h-3 text-yellow-200 shrink-0" />
                          : <ArrowDown className="w-3 h-3 text-yellow-200 shrink-0" />
                      )}
                    </span>
                    
                    {/* Column checklist filter trigger */}
                    <div className="relative" data-col-filter-container="true">
                      <button
                        type="button"
                        onClick={(e) => {
                          const isClosing = activeColFilterDropdown === col.key;
                          setColFilterSearch("");
                          if (isClosing) {
                            activeColFilterBtnRef.current = null;
                            setColFilterPopoverStyle(null);
                            setActiveColFilterDropdown(null);
                          } else {
                            activeColFilterBtnRef.current = e.currentTarget;
                            setColFilterPopoverStyle(
                              computeColFilterPopoverPos(e.currentTarget)
                            );
                            setActiveColFilterDropdown(col.key);
                          }
                        }}
                        className={`p-1 rounded hover:bg-emerald-500/60 dark:hover:bg-emerald-600/70 transition-colors cursor-pointer ${
                          hasFilterApplied ? "text-yellow-300" : "text-white/80 hover:text-white"
                        }`}
                        title="تصفية بقيم محددة والترتيب والألوان"
                      >
                        <Columns className="w-3.5 h-3.5" />
                      </button>
    
                      {/* Column filter popup rendered in a portal clamped inside the visible table area */}
                      {activeColFilterDropdown === col.key && colFilterPopoverStyle && (() => {
                        const allVals = activeColumnFilterMeta.values;
                        const valCounts = activeColumnFilterMeta.counts;
                        const currentSelection = colFilters[col.key];
                        const isAllSelected =
                          currentSelection === undefined ||
                          (allVals.length > 0 &&
                            allVals.every((v) => currentSelection.includes(v)));
                        const selectedCount =
                          currentSelection === undefined
                            ? allVals.length
                            : allVals.filter((v) => currentSelection.includes(v)).length;
                        const isNoneSelected = selectedCount === 0 && allVals.length > 0;
                        const filteredVals = allVals
                          .filter((val) =>
                            val.toLowerCase().includes(colFilterSearch.toLowerCase())
                          )
                          .slice(0, 60);
                        const isAscActive =
                          sortConfig?.colKey === col.key && sortConfig.direction === "asc";
                        const isDescActive =
                          sortConfig?.colKey === col.key && sortConfig.direction === "desc";
    
                        return createPortal(
                          <div
                            data-col-filter-container="true"
                            dir="rtl"
                            style={{
                              top: `${colFilterPopoverStyle.top}px`,
                              left: `${colFilterPopoverStyle.left}px`,
                              width: `${colFilterPopoverStyle.width}px`,
                              maxHeight: `${colFilterPopoverStyle.maxHeight}px`,
                            }}
                            className="fixed overflow-y-auto bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-[95] p-2.5 text-right text-slate-800 dark:text-slate-100 font-sans space-y-2.5"
                          >
                            {/* Section 1: Excel-style Sort */}
                            <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                  تصفية حسب الترتيب
                                </span>
                                {isSortedThisCol && (
                                  <button
                                    type="button"
                                    onClick={() => setSortConfig(null)}
                                    className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                                  >
                                    الغاء الترتيب
                                  </button>
                                )}
                              </div>
                              <div className="grid grid-cols-1 gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSortConfig(
                                      isAscActive ? null : { colKey: col.key, direction: "asc" }
                                    );
                                    setCurrentPage(1);
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                                    isAscActive
                                      ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                                      : "bg-slate-50/70 dark:bg-slate-900 border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200"
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5">
                                    <ArrowUp className="w-3.5 h-3.5 text-indigo-500" />
                                    <span>تصاعدي (أ → ي / 1 → 9)</span>
                                  </span>
                                  {isAscActive && <Check className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSortConfig(
                                      isDescActive ? null : { colKey: col.key, direction: "desc" }
                                    );
                                    setCurrentPage(1);
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                                    isDescActive
                                      ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                                      : "bg-slate-50/70 dark:bg-slate-900 border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200"
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5">
                                    <ArrowDown className="w-3.5 h-3.5 text-indigo-500" />
                                    <span>تنازلي (ي → أ / 9 → 1)</span>
                                  </span>
                                  {isDescActive && <Check className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
    
                            {/* Section 2: Filter by Cell Fill & Text Colors (strictly table-used colors) */}
                            <div className="space-y-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                              {/* Cell Fill Colors */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <PaintBucket className="w-3 h-3" />
                                    <span>حسب لون الخلية</span>
                                  </span>
                                  {bgColorFilter !== null && (
                                    <button
                                      type="button"
                                      onClick={() => setBgColorFilter(null)}
                                      className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                                    >
                                      الكل
                                    </button>
                                  )}
                                </div>
                                {usedTableColors.bgColors.length === 0 ? (
                                  <p className="text-[10.5px] text-slate-400 dark:text-slate-500 px-1">
                                    لا توجد ألوان تعبئة في الجدول
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {usedTableColors.bgColors.map((hex) => {
                                      const isSelected = bgColorFilter === hex;
                                      return (
                                        <button
                                          key={hex}
                                          type="button"
                                          onClick={() => {
                                            setBgColorFilter(isSelected ? null : hex);
                                            setCurrentPage(1);
                                          }}
                                          title={`تصفية بلون التعبئة ${hex}`}
                                          className={`w-6 h-6 rounded-md border flex items-center justify-center transition-transform cursor-pointer hover:scale-110 ${
                                            isSelected
                                              ? "ring-2 ring-blue-500 border-blue-600 scale-105"
                                              : "border-slate-300 dark:border-slate-600"
                                          }`}
                                          style={{ backgroundColor: hex }}
                                        >
                                          {isSelected && (
                                            <Check className="w-3 h-3 text-slate-900 drop-shadow-[0_0_2px_rgba(255,255,255,0.9)]" />
                                          )}
                                        </button>
                                      );
                                    })}
                                    {usedTableColors.hasUncoloredBg && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setBgColorFilter(
                                            bgColorFilter === "__none__" ? null : "__none__"
                                          );
                                          setCurrentPage(1);
                                        }}
                                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                                          bgColorFilter === "__none__"
                                            ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300"
                                            : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                                        }`}
                                      >
                                        بدون لون
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
    
                              {/* Font / Text Colors */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <Type className="w-3 h-3" />
                                    <span>حسب لون الخط</span>
                                  </span>
                                  {textColorFilter !== null && (
                                    <button
                                      type="button"
                                      onClick={() => setTextColorFilter(null)}
                                      className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                                    >
                                      الكل
                                    </button>
                                  )}
                                </div>
                                {usedTableColors.textColors.length === 0 ? (
                                  <p className="text-[10.5px] text-slate-400 dark:text-slate-500 px-1">
                                    لا توجد ألوان خط مخصصة في الجدول
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {usedTableColors.textColors.map((hex) => {
                                      const isSelected = textColorFilter === hex;
                                      return (
                                        <button
                                          key={hex}
                                          type="button"
                                          onClick={() => {
                                            setTextColorFilter(isSelected ? null : hex);
                                            setCurrentPage(1);
                                          }}
                                          title={`تصفية بلون الخط ${hex}`}
                                          className={`w-6 h-6 rounded-md border bg-white dark:bg-slate-900 flex items-center justify-center text-xs font-black transition-transform cursor-pointer hover:scale-110 ${
                                            isSelected
                                              ? "ring-2 ring-blue-500 border-blue-600 scale-105"
                                              : "border-slate-300 dark:border-slate-600"
                                          }`}
                                          style={{ color: hex }}
                                        >
                                          أ
                                        </button>
                                      );
                                    })}
                                    {usedTableColors.hasUncoloredText && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTextColorFilter(
                                            textColorFilter === "__none__" ? null : "__none__"
                                          );
                                          setCurrentPage(1);
                                        }}
                                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                                          textColorFilter === "__none__"
                                            ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300"
                                            : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                                        }`}
                                      >
                                        تلقائي
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
    
                            {/* Section 3: Filter by Values */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                  تصفية سريعة بالقيم
                                </span>
                                <span className="text-[10.5px] font-mono font-bold text-slate-400 tabular-nums">
                                  {selectedCount}/{allVals.length}
                                </span>
                              </div>
    
                              <input
                                type="text"
                                placeholder="بحث في القيم المتاحة..."
                                value={colFilterSearch}
                                onChange={(e) => setColFilterSearch(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 text-slate-900 dark:text-slate-100"
                              />
    
                            {/* Single toggle button: Select All / Deselect All */}
                            <button
                              type="button"
                              onClick={() =>
                                toggleColumnSelectAllFilter(col.key, allVals)
                              }
                              className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 mb-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                                isAllSelected
                                  ? "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/70 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/60"
                                  : isNoneSelected
                                  ? "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                  : "bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/60"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                    isAllSelected
                                      ? "bg-blue-600 border-blue-600 text-white"
                                      : !isNoneSelected
                                      ? "bg-indigo-500 border-indigo-500 text-white"
                                      : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950"
                                  }`}
                                >
                                  {isAllSelected ? (
                                    <Check className="w-3 h-3" />
                                  ) : !isNoneSelected ? (
                                    <span className="w-2 h-0.5 bg-white rounded-full" />
                                  ) : null}
                                </span>
                                <span>تحديد الكل</span>
                              </span>
                              <span className="text-[10px] font-semibold opacity-80">
                                {isAllSelected ? "الغاء الكل" : "تحديد"}
                              </span>
                            </button>
    
                            <div className="max-h-44 overflow-y-auto space-y-0.5 text-xs">
                              {filteredVals.length === 0 ? (
                                <div className="py-4 text-center text-[11px] text-slate-400">
                                  لا توجد قيم مطابقة
                                </div>
                              ) : (
                                filteredVals.map((val) => {
                                  const isChecked =
                                    currentSelection === undefined
                                      ? true
                                      : currentSelection.includes(val);
                                  const itemCount = valCounts[val] ?? 0;
                                  return (
                                    <label
                                      key={val}
                                      className="flex items-center justify-between gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-lg cursor-pointer transition-colors"
                                    >
                                      <span className="flex items-center gap-2 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() =>
                                            toggleColumnHeaderValueFilter(
                                              col.key,
                                              val,
                                              allVals
                                            )
                                          }
                                          className="rounded accent-blue-600 cursor-pointer shrink-0"
                                        />
                                        <span
                                          className={`truncate font-medium ${
                                            itemCount === 0
                                              ? "text-slate-400 dark:text-slate-500"
                                              : "text-slate-700 dark:text-slate-200"
                                          }`}
                                        >
                                          {val}
                                        </span>
                                      </span>
                                      <span className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                        {itemCount}
                                      </span>
                                    </label>
                                  );
                                })
                              )}
                            </div>
                            </div>
                          </div>,
                          document.body
                        );
                      })()}
                    </div>
                  </div>
    
                  {/* Column resizer strip */}
                  <div
                    onMouseDown={(e) => {
                      e.preventDefault();
                      const startX = e.pageX;
                      const startWidth = col.width || 120;
                      
                      let lastWidth = startWidth;
                      
                      const handleMouseMove = (moveEvent: MouseEvent) => {
                        const diff = startX - moveEvent.pageX;
                        const newWidth = Math.max(60, startWidth + diff);
                        lastWidth = newWidth;
                        if (tableContainerRef.current) {
                          tableContainerRef.current.style.setProperty(`--col-${col.key}-width`, `${newWidth}px`);
                        }
                      };
                      
                      const handleMouseUp = () => {
                        setColConfigs((prev) =>
                          prev.map((c) =>
                            c.key === col.key
                              ? { ...c, width: lastWidth }
                              : c
                          )
                        );
                        window.removeEventListener("mousemove", handleMouseMove);
                        window.removeEventListener("mouseup", handleMouseUp);
                      };
                      
                      window.addEventListener("mousemove", handleMouseMove);
                      window.addEventListener("mouseup", handleMouseUp);
                    }}
                    className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/40 transition-colors"
                  />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {paginatedData.map((row, pageRowIdx) => {
            const rStyle = rowStyles[row._id];
            return (
            <tr
              key={row._id}
              className={`hover:bg-slate-50/80 dark:hover:bg-slate-900/40 select-none transition-colors duration-100 ${
                selectedRowIds.has(row._id) ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
              }`}
            >
              {/* Checkbox select */}
              <td
                onClick={() => toggleSelectRow(row._id)}
                className="p-2 text-center align-middle w-14 bg-white dark:bg-slate-950 cursor-pointer"
                style={rStyle?.bg ? { backgroundColor: rStyle.bg } : undefined}
              >
                <input
                  type="checkbox"
                  checked={selectedRowIds.has(row._id)}
                  onChange={() => toggleSelectRow(row._id)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-5 h-5 rounded-md accent-blue-600 focus:ring-2 focus:ring-blue-500/40 cursor-pointer align-middle"
                />
              </td>
    
              {/* Sequential row number */}
              <td
                className="px-2 py-2 text-center align-middle w-12 font-mono text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50 tabular-nums"
                style={rStyle?.bg ? { backgroundColor: rStyle.bg } : undefined}
              >
                {(currentPage - 1) * rowsPerPage + pageRowIdx + 1}
              </td>
    
              {/* Values & Quick Rep action column */}
              {colConfigs.map((col) => {
                if (!col.visible) return null;
                if (col.key === "quickRep") {
                  return (
                    <td
                      key="quickRep"
                      className="p-2 text-center align-middle bg-white dark:bg-slate-950"
                      style={{
                        width: "var(--col-quick-rep-width)",
                        ...(rStyle?.bg ? { backgroundColor: rStyle.bg } : {}),
                      }}
                    >
                      <button
                        onClick={() => fastAssignRepToRow(row._id)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg cursor-pointer truncate inline-block text-center align-middle transition-all ${
                          quickRepName.trim()
                            ? "bg-orange-600 hover:bg-orange-500 text-white shadow shadow-orange-500/10 hover:scale-105 active:scale-95"
                            : "text-slate-450 dark:text-slate-600 bg-transparent cursor-default"
                        }`}
                        style={{ maxWidth: "calc(var(--col-quick-rep-width) - 15px)" }}
                        title={quickRepName.trim() ? `توزيع هذه الفاتورة سريعاً على المندوب: ${quickRepName}` : "برجاء كتابة اسم المندوب في شريط التوزيع السريع أولاً"}
                      >
                        {quickRepName.trim() ? quickRepName : ""}
                      </button>
                    </td>
                  );
                }
                const isActiveCell =
                  activeCell?.rowId === row._id && activeCell?.colKey === col.key;
                const isInFillPreview =
                  fillDrag !== null &&
                  fillDrag.colKey === col.key &&
                  pageRowIdx >= Math.min(fillDrag.sourceRowIndex, fillDrag.currentRowIndex) &&
                  pageRowIdx <= Math.max(fillDrag.sourceRowIndex, fillDrag.currentRowIndex) &&
                  pageRowIdx !== fillDrag.sourceRowIndex;
                const dupKind = isDuplicateCell(row, col.key);
                const preserveDupStyle = dupKind !== null;
                const cStyle = cellStyles[row._id]?.[col.key];
                const effectiveBg = cStyle?.bg || rStyle?.bg;
                const effectiveColor = cStyle?.color || rStyle?.color;
                return (
                  <td
                    key={col.key}
                    data-row-id={row._id}
                    data-col-key={col.key}
                    data-page-row-index={pageRowIdx}
                    onClick={() => setActiveCell({ rowId: row._id, colKey: col.key })}
                    onFocus={() => setActiveCell({ rowId: row._id, colKey: col.key })}
                    onBlur={(e) => {
                      const tdEl = e.currentTarget;
                      const text = Array.from(tdEl.childNodes)
                        .map((n) => n as ChildNode)
                        .filter((n) => !(n instanceof HTMLElement && n.hasAttribute("data-fill-handle")))
                        .map((n) => n.textContent || "")
                        .join("");
                      handleCellBlur(row._id, col.key, text, tdEl);
                    }}
                    contentEditable={true}
                    suppressContentEditableWarning={true}
                    className={`${getCellClassName(row, col.key)} relative ${
                      isActiveCell ? "ring-2 ring-inset ring-blue-500 z-[2]" : ""
                    } ${
                      isInFillPreview
                        ? "outline-2 outline-dashed -outline-offset-2 outline-blue-500 bg-blue-50/70 dark:bg-blue-950/50"
                        : ""
                    }`}
                    style={{
                      width: `var(--col-${col.key}-width)`,
                      ...(!preserveDupStyle && effectiveBg ? { backgroundColor: effectiveBg } : {}),
                      ...(!preserveDupStyle && effectiveColor ? { color: effectiveColor } : {}),
                      ...(preserveDupStyle && effectiveBg
                        ? {
                            borderRight: `3px solid ${effectiveBg}`,
                          }
                        : {}),
                    }}
                  >
                    {(row as any)[col.key] || ""}
                    {isActiveCell && (
                      <span
                        data-fill-handle="true"
                        contentEditable={false}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const parentTd = e.currentTarget.parentElement;
                          const liveText = parentTd
                            ? Array.from(parentTd.childNodes)
                                .map((n) => n as ChildNode)
                                .filter(
                                  (n) =>
                                    !(
                                      n instanceof HTMLElement &&
                                      n.hasAttribute("data-fill-handle")
                                    )
                                )
                                .map((n) => n.textContent || "")
                                .join("")
                                .trim()
                            : String((row as any)[col.key] || "");
                          const nextDrag = {
                            colKey: col.key,
                            sourceRowIndex: pageRowIdx,
                            currentRowIndex: pageRowIdx,
                            value: liveText,
                          };
                          fillDragRef.current = nextDrag;
                          setFillDrag(nextDrag);
                        }}
                        title="اسحب لأسفل لتكرار نسخ هذه الخلية (أو Ctrl+D)"
                        className={`absolute bottom-0 left-0 w-3.5 h-3.5 bg-blue-600 border-2 border-white dark:border-slate-900 rounded-[3px] cursor-crosshair z-20 hover:scale-125 transition-transform shadow-sm after:content-[''] after:absolute after:-inset-2 ${
                          fillDrag !== null ? "pointer-events-none" : ""
                        }`}
                      />
                    )}
                  </td>
                );
              })}
            </tr>
          );
          })}
        </tbody>
      </table>
    
      {/* No data overlay */}
      {filteredInvoices.length === 0 && (
        <div className="text-center py-24 text-slate-400 font-medium">
          لا توجد نتائج مطابقة لشروط البحث والفلاتر المدخلة.
        </div>
      )}
    </div>
  );
}
