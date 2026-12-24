import React from "react";
import { X, BarChart3 } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { InvoiceRow } from "../../types";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#6366f1"];

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoices: InvoiceRow[];
  invoiceStatistics: {
    total: number;
    totalAmountVal: number;
  };
  chartStatusData: { name: string; value: number }[];
  chartRepPerformance: { name: string; value: number }[];
  chartCashByStatus: { name: string; cash: number }[];
  formatCurrency: (value: number | string) => string;
}

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({
  isOpen,
  onClose,
  invoices,
  invoiceStatistics,
  chartStatusData,
  chartRepPerformance,
  chartCashByStatus,
  formatCurrency,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur shadow-2xl z-50 overflow-y-auto flex items-center justify-center p-4 md:p-8">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-500" />
              لوحة إحصائيات والتحليلات البيانية
            </h3>
            <p className="text-[11px] text-slate-500">توزيع الشحنات والسيولة المالية للمندوبين والراسلين فورياً</p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            title="إغلاق"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          
          {/* KPIs Header in Analytics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30">
              <span className="text-xs text-blue-500 font-bold block">إجمالي الشحنات</span>
              <span className="text-2xl font-black text-blue-600 dark:text-blue-400 block mt-1">
                {invoiceStatistics.total.toLocaleString("en-US")}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30">
              <span className="text-xs text-emerald-500 font-bold block">إجمالي المبالغ المطلوبة</span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 block mt-1">
                {formatCurrency(invoiceStatistics.totalAmountVal)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30">
              <span className="text-xs text-amber-500 font-bold block">متوسط الفاتورة</span>
              <span className="text-2xl font-black text-amber-600 dark:text-amber-400 block mt-1">
                {formatCurrency(invoiceStatistics.total > 0 ? (invoiceStatistics.totalAmountVal / invoiceStatistics.total) : 0)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30">
              <span className="text-xs text-purple-500 font-bold block">المناديب المسند إليها</span>
              <span className="text-2xl font-black text-purple-600 dark:text-purple-400 block mt-1">
                {Array.from(new Set(invoices.map(r => r.rep).filter(Boolean))).length}
              </span>
            </div>
          </div>

          {/* Data visualizations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* 1. Status distribution graph */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-black text-slate-700 dark:text-slate-350 mb-4">توزيع الشحنات حسب الحالات</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartStatusData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {chartStatusData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Rep Performance metrics */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-black text-slate-700 dark:text-slate-350 mb-4">أكثر المناديب إنجازاً للتوصيل (الأعلى تسليماً)</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartRepPerformance}>
                    <XAxis dataKey="name" stroke="#888888" fontSize={10} tickLine={false} />
                    <YAxis stroke="#888888" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Cash accumulation by statuses */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800 md:col-span-2">
              <h4 className="text-xs font-black text-slate-700 dark:text-slate-350 mb-4">الأموال الإجمالية المحصلة/المؤجلة لكل حالة</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartCashByStatus}>
                    <XAxis dataKey="name" stroke="#888888" fontSize={11} tickLine={false} />
                    <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                    <Tooltip formatter={(value) => `${value}`} />
                    <Bar dataKey="cash" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
