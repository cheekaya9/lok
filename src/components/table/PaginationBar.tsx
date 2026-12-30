import { ChevronRight, ChevronLeft } from "lucide-react";
import React from "react";

export interface PaginationBarProps {
  filteredInvoices: any;
  currentPage: number;
  rowsPerPage: number;
  totalPages: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
}

export function PaginationBar({
  filteredInvoices,
  currentPage,
  rowsPerPage,
  totalPages,
  setCurrentPage,
}: PaginationBarProps) {
  return (
    <div className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 bg-slate-50/40 dark:bg-slate-900/40 z-20 shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
        {`عرض الفواتير ${Math.min(filteredInvoices.length, (currentPage - 1) * rowsPerPage + 1).toLocaleString("en-US")} - ${Math.min(filteredInvoices.length, currentPage * rowsPerPage).toLocaleString("en-US")} من أصل ${filteredInvoices.length.toLocaleString("en-US")} مطابق`}
      </div>
    
      {/* Numeric Pagination (always includes first & last page numbers) */}
      {totalPages > 1 && (() => {
          const windowSize = 5;
          let startPage = 1;
          let endPage = totalPages;
    
          if (totalPages > windowSize) {
            if (currentPage <= 3) {
              startPage = 1;
              endPage = windowSize;
            } else if (currentPage >= totalPages - 2) {
              startPage = totalPages - windowSize + 1;
              endPage = totalPages;
            } else {
              startPage = currentPage - 2;
              endPage = currentPage + 2;
            }
          }
    
          const pageNumbers: number[] = [];
          for (let p = startPage; p <= endPage; p++) {
            pageNumbers.push(p);
          }
    
          return (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer disabled:cursor-not-allowed"
                title="الصفحة السابقة"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
    
              <div className="flex items-center gap-1">
                {startPage > 1 && (
                  <>
                    <button
                      onClick={() => setCurrentPage(1)}
                      className="min-w-7 h-7 px-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer tabular-nums"
                      title="الصفحة الأولى"
                    >
                      1
                    </button>
                    {startPage > 2 && (
                      <span className="px-0.5 text-xs text-slate-400 select-none">…</span>
                    )}
                  </>
                )}
    
                {pageNumbers.map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`min-w-7 h-7 px-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer tabular-nums ${
                      currentPage === pageNum
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950"
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
    
                {endPage < totalPages && (
                  <>
                    {endPage < totalPages - 1 && (
                      <span className="px-0.5 text-xs text-slate-400 select-none">…</span>
                    )}
                    <button
                      onClick={() => setCurrentPage(totalPages)}
                      className="min-w-7 h-7 px-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer tabular-nums"
                      title={`الانتقال إلى آخر صفحة (${totalPages})`}
                    >
                      {totalPages}
                    </button>
                  </>
                )}
              </div>
    
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer disabled:cursor-not-allowed"
                title="الصفحة التالية"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          );
      })()}
    </div>
  );
}
