import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  History,
  Undo2,
  Calendar,
  Clock,
  User,
  Search,
  Trash2,
  Edit3,
  PaintBucket,
  Type,
  Layers,
  Sparkles,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import { ActionHistoryEntry, HistoryActionType } from "../../types";

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: ActionHistoryEntry[];
  availableDailies: string[];
  onRevertEntry: (entry: ActionHistoryEntry) => void;
}

const ACTION_TYPE_META: Record<
  HistoryActionType,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  cell_edit: {
    label: "تعديل خلية",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70",
    icon: <Edit3 className="w-3 h-3" />,
  },
  delete: {
    label: "حذف",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70",
    icon: <Trash2 className="w-3 h-3" />,
  },
  bulk_update: {
    label: "تحديث جماعي",
    badgeClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70",
    icon: <Layers className="w-3 h-3" />,
  },
  color_bg: {
    label: "لون خلية",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70",
    icon: <PaintBucket className="w-3 h-3" />,
  },
  color_text: {
    label: "لون خط",
    badgeClass:
      "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/70",
    icon: <Type className="w-3 h-3" />,
  },
  code_gen: {
    label: "توليد كود",
    badgeClass:
      "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/70",
    icon: <Sparkles className="w-3 h-3" />,
  },
  qr_assign: {
    label: "مسح QR",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70",
    icon: <QrCode className="w-3 h-3" />,
  },
};

const FILTER_ACTION_OPTIONS: { value: "all" | HistoryActionType; label: string }[] = [
  { value: "all", label: "جميع أنواع التغييرات" },
  { value: "cell_edit", label: "تعديل خلية" },
  { value: "delete", label: "حذف شحنات" },
  { value: "bulk_update", label: "تحديث جماعي" },
  { value: "color_bg", label: "تغيير لون الخلية" },
  { value: "color_text", label: "تغيير لون الخط" },
  { value: "code_gen", label: "توليد كود تلقائي" },
  { value: "qr_assign", label: "إسناد عبر QR" },
];

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  history,
  availableDailies,
  onRevertEntry,
}) => {
  const [selectedDaily, setSelectedDaily] = useState<string>("all");
  const [selectedActionType, setSelectedActionType] = useState<"all" | HistoryActionType>("all");
  const [selectedEditor, setSelectedEditor] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pendingRevert, setPendingRevert] = useState<ActionHistoryEntry | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPendingRevert(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingRevert) {
          e.stopPropagation();
          setPendingRevert(null);
        } else {
          onClose();
        }
      } else if (e.key === "Enter" && pendingRevert) {
        e.preventDefault();
        const target = pendingRevert;
        setPendingRevert(null);
        onRevertEntry(target);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, pendingRevert, onClose, onRevertEntry]);

  const dailyOptions = useMemo(() => {
    const set = new Set<string>();
    availableDailies.forEach((d) => {
      const trimmed = (d || "").trim();
      if (trimmed) set.add(trimmed);
    });
    history.forEach((h) => {
      const trimmed = (h.daily || "").trim();
      if (trimmed) set.add(trimmed);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "ar"));
  }, [availableDailies, history]);

  const editorOptions = useMemo(() => {
    const set = new Set<string>();
    history.forEach((h) => {
      const name = (h.editorName || "").trim();
      if (name) set.add(name);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "ar"));
  }, [history]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...history]
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .filter((entry) => {
        if (selectedDaily !== "all" && (entry.daily || "").trim() !== selectedDaily) {
          return false;
        }
        if (selectedActionType !== "all" && entry.actionType !== selectedActionType) {
          return false;
        }
        if (selectedEditor !== "all" && (entry.editorName || "").trim() !== selectedEditor) {
          return false;
        }
        if (q) {
          const hay = [
            entry.customerName,
            entry.code || "",
            entry.daily || "",
            entry.colLabel || entry.col || "",
            entry.oldVal || "",
            entry.newVal || "",
            entry.editorName || "",
            entry.eventLabel || "",
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [history, selectedDaily, selectedActionType, selectedEditor, searchQuery]);

  if (!isOpen) return null;

  const renderColorPreview = (hex: string, kind: "bg" | "text") => {
    if (!hex) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
          {kind === "bg" ? "بدون لون" : "تلقائي"}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono">
        {kind === "bg" ? (
          <span
            className="w-3.5 h-3.5 rounded border border-slate-300 dark:border-slate-600 shrink-0"
            style={{ backgroundColor: hex }}
          />
        ) : (
          <span
            className="w-3.5 h-3.5 rounded border border-slate-300 dark:border-slate-600 flex items-center justify-center text-[10px] font-black shrink-0 bg-white dark:bg-slate-950"
            style={{ color: hex }}
          >
            أ
          </span>
        )}
        <span className="text-slate-700 dark:text-slate-200">{hex}</span>
      </span>
    );
  };

  const renderEntryDetails = (entry: ActionHistoryEntry) => {
    if (entry.actionType === "delete") {
      return (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
          <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60">
            تم حذف الشحنة
          </span>
          {entry.deletedRow?.phone && (
            <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
              {entry.deletedRow.phone}
            </span>
          )}
          {entry.deletedRow?.amount && (
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              المبلغ: <strong className="font-mono">{entry.deletedRow.amount}</strong>
            </span>
          )}
          {entry.deletedRow?.status && (
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              الحالة: <strong>{entry.deletedRow.status}</strong>
            </span>
          )}
        </div>
      );
    }

    if (entry.actionType === "color_bg") {
      return (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-bold">لون الخلية:</span>
          {renderColorPreview(entry.oldVal, "bg")}
          <ArrowLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {renderColorPreview(entry.newVal, "bg")}
        </div>
      );
    }

    if (entry.actionType === "color_text") {
      return (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-bold">لون الخط:</span>
          {renderColorPreview(entry.oldVal, "text")}
          <ArrowLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {renderColorPreview(entry.newVal, "text")}
        </div>
      );
    }

    return (
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
        <span>
          عمود{" "}
          <strong className="text-slate-800 dark:text-slate-100">
            ({entry.colLabel || entry.col})
          </strong>
          :
        </span>
        <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 line-through">
          {entry.oldVal || "فارغ"}
        </span>
        <ArrowLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
          {entry.newVal || "فارغ"}
        </span>
        {entry.eventLabel && (
          <span className="text-[10.5px] text-slate-400 dark:text-slate-500">
            ({entry.eventLabel})
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[120] flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-blue-500 shrink-0" />
              <span>سجل التغييرات</span>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-mono tabular-nums">
                {filteredHistory.length} / {history.length}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              يتتبع جميع التعديلات والحذف وتغيير الألوان مع التاريخ والوقت واسم المعدّل وإمكانية الرجوع
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            title="إغلاق"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar — starts with Daily Name dropdown */}
        <div className="px-5 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* 1. Daily dropdown at the start */}
          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              اسم اليومية
            </span>
            <select
              value={selectedDaily}
              onChange={(e) => setSelectedDaily(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
            >
              <option value="all">جميع اليوميات ({dailyOptions.length})</option>
              {dailyOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          {/* 2. Change type dropdown */}
          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              نوع التغيير
            </span>
            <select
              value={selectedActionType}
              onChange={(e) => setSelectedActionType(e.target.value as "all" | HistoryActionType)}
              className="w-full px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
            >
              {FILTER_ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {/* 3. Editor dropdown */}
          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              اسم من قام بالتعديل
            </span>
            <select
              value={selectedEditor}
              onChange={(e) => setSelectedEditor(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
            >
              <option value="all">جميع المستخدمين ({editorOptions.length})</option>
              {editorOptions.map((ed) => (
                <option key={ed} value={ed}>
                  {ed}
                </option>
              ))}
            </select>
          </label>

          {/* 4. Quick text search */}
          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              بحث سريع
            </span>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="عميل، كود، عمود أو قيمة..."
                className="w-full pr-8 pl-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </label>
        </div>

        {/* Entries List */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1 bg-slate-50/40 dark:bg-slate-950/20">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-14 text-slate-400 text-xs flex flex-col items-center gap-2">
              <History className="w-8 h-8 opacity-30" />
              <span>
                {history.length === 0
                  ? "لا توجد تغييرات مسجلة حتى الآن."
                  : "لا توجد تغييرات مطابقة لخيارات الفلتر المحددة."}
              </span>
            </div>
          ) : (
            filteredHistory.map((entry) => {
              const meta = ACTION_TYPE_META[entry.actionType] || ACTION_TYPE_META.cell_edit;
              const canRevert =
                !entry.reverted &&
                (entry.actionType !== "delete" || Boolean(entry.deletedRow));

              return (
                <div
                  key={entry.entryId}
                  className={`p-3.5 rounded-xl border transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-3 ${
                    entry.reverted
                      ? "bg-slate-100/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-75"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {/* Top row: action badge + customer + code + daily */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold shrink-0 ${meta.badgeClass}`}
                      >
                        {meta.icon}
                        <span>{meta.label}</span>
                      </span>

                      <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                        {entry.customerName || "غير محدد"}
                      </span>

                      {entry.code && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10.5px] font-mono">
                          {entry.code}
                        </span>
                      )}

                      {entry.daily && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-[10.5px] font-bold">
                          {entry.daily}
                        </span>
                      )}

                      {entry.reverted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10.5px] font-bold">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          <span>تم التراجع</span>
                        </span>
                      )}
                    </div>

                    {/* Change Details */}
                    {renderEntryDetails(entry)}

                    {/* Meta row: Editor + Date + Time */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                        <User className="w-3 h-3 text-blue-500" />
                        <span>{entry.editorName || "مستخدم"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{entry.date || "—"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{entry.time || "—"}</span>
                      </span>
                    </div>
                  </div>

                  {/* Revert Button */}
                  <div className="shrink-0 flex items-center">
                    <button
                      type="button"
                      disabled={!canRevert}
                      onClick={() => setPendingRevert(entry)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        canRevert
                          ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700/70 cursor-pointer active:scale-95"
                          : "bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 cursor-not-allowed"
                      }`}
                      title={entry.reverted ? "تم التراجع عن هذا التغيير مسبقاً" : "رجوع عن هذا التغيير"}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>{entry.reverted ? "تم الرجوع" : "رجوع"}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Revert Confirmation Modal */}
      {pendingRevert && (
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[130] flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => setPendingRevert(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-950/35 border-b border-amber-200/70 dark:border-amber-800/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  تأكيد الرجوع عن التغيير
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPendingRevert(null)}
                aria-label="إغلاق"
                title="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {pendingRevert.actionType === "delete"
                  ? "هل أنت متأكد من استرجاع الشحنة المحذوفة التالية وإعادتها إلى الجدول؟"
                  : pendingRevert.actionType === "color_bg" || pendingRevert.actionType === "color_text"
                  ? "هل أنت متأكد من استعادة اللون السابق لهذه الشحنة؟"
                  : "هل أنت متأكد من إرجاع قيمة الخلية إلى ما كانت عليه قبل هذا التعديل؟"}
              </p>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {pendingRevert.customerName}
                  </span>
                  {pendingRevert.code && (
                    <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {pendingRevert.code}
                    </span>
                  )}
                  {pendingRevert.daily && (
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
                      {pendingRevert.daily}
                    </span>
                  )}
                </div>

                {pendingRevert.actionType === "delete" ? (
                  <p className="text-emerald-700 dark:text-emerald-300 font-bold">
                    سيتم إعادة إضافة الشحنة بجميع بياناتها إلى الجدول.
                  </p>
                ) : pendingRevert.actionType === "color_bg" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-500">إرجاع من:</span>
                    {renderColorPreview(pendingRevert.newVal, "bg")}
                    <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-500">إلى:</span>
                    {renderColorPreview(pendingRevert.oldVal, "bg")}
                  </div>
                ) : pendingRevert.actionType === "color_text" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-500">إرجاع من:</span>
                    {renderColorPreview(pendingRevert.newVal, "text")}
                    <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-500">إلى:</span>
                    {renderColorPreview(pendingRevert.oldVal, "text")}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-500">
                      عمود <strong className="text-slate-800 dark:text-slate-200">{pendingRevert.colLabel || pendingRevert.col}</strong>:
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 line-through">
                      {pendingRevert.newVal || "فارغ"}
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
                      {pendingRevert.oldVal || "فارغ"}
                    </span>
                  </div>
                )}

                <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center gap-3 text-[10.5px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3 h-3 text-blue-500" />
                    {pendingRevert.editorName || "مستخدم"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Calendar className="w-3 h-3" />
                    {pendingRevert.date || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3" />
                    {pendingRevert.time || "—"}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const target = pendingRevert;
                    setPendingRevert(null);
                    onRevertEntry(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>تأكيد الرجوع</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
