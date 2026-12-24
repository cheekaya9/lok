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
  RotateCcw,
  Loader2,
  CheckSquare,
  Square,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import { ActionHistoryEntry, HistoryActionType } from "../../types";
import { verifyCurrentUserPassword } from "../../utils/supabaseClient";
import {
  formatEnglishNumber,
  formatHistoryEntryDate,
  formatHistoryEntryTime,
  toEnglishDigits,
} from "../../utils/helpers";

interface HistoryPageProps {
  history: ActionHistoryEntry[];
  availableDailies: string[];
  invoiceMetaById?: Map<number, { sender: string; code: string }>;
  canDelete?: boolean;
  onRevertEntry: (entry: ActionHistoryEntry) => Promise<void> | void;
  onRevertEntries: (entries: ActionHistoryEntry[]) => Promise<void>;
  onDeleteEntries?: (entryIds: string[]) => void;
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

export const HistoryPage: React.FC<HistoryPageProps> = ({
  history,
  availableDailies,
  invoiceMetaById,
  canDelete = false,
  onRevertEntry,
  onRevertEntries,
  onDeleteEntries,
}) => {
  const getEntrySender = (entry: ActionHistoryEntry): string =>
    (
      entry.sender ||
      entry.deletedRow?.sender ||
      invoiceMetaById?.get(entry.id)?.sender ||
      ""
    ).trim();

  const getEntryCode = (entry: ActionHistoryEntry): string =>
    toEnglishDigits(
      (
        entry.code ||
        entry.deletedRow?.code ||
        invoiceMetaById?.get(entry.id)?.code ||
        ""
      ).trim()
    );
  const [selectedDaily, setSelectedDaily] = useState<string>("all");
  const [selectedActionType, setSelectedActionType] = useState<"all" | HistoryActionType>("all");
  const [selectedEditor, setSelectedEditor] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedEntryIds, setSelectedEntryIds] = useState<Set<string>>(new Set());
  const [pendingRevert, setPendingRevert] = useState<ActionHistoryEntry | null>(null);
  const [isBulkConfirmOpen, setIsBulkConfirmOpen] = useState<boolean>(false);
  const [isRevertingBulk, setIsRevertingBulk] = useState<boolean>(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState<boolean>(false);
  const [deletePassword, setDeletePassword] = useState<string>("");
  const [deletePasswordError, setDeletePasswordError] = useState<string>("");
  const [showDeletePassword, setShowDeletePassword] = useState<boolean>(false);
  const [isVerifyingDeletePassword, setIsVerifyingDeletePassword] = useState<boolean>(false);

  const canEntryRevert = (entry: ActionHistoryEntry) =>
    !entry.reverted &&
    (entry.actionType !== "delete" ||
      Boolean(entry.deletedRow || entry.deletedRawDbRow));

  const canSelectEntry = (entry: ActionHistoryEntry) =>
    canDelete || canEntryRevert(entry);

  const closeBulkDeleteModal = () => {
    if (isVerifyingDeletePassword) return;
    setIsBulkDeleteOpen(false);
    setDeletePassword("");
    setDeletePasswordError("");
    setShowDeletePassword(false);
  };

  // Prune selections that are no longer selectable or were removed
  useEffect(() => {
    setSelectedEntryIds((prev) => {
      if (prev.size === 0) return prev;
      const validIds = new Set(
        history
          .filter((h) => canDelete || canEntryRevert(h))
          .map((h) => h.entryId)
      );
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) next.add(id);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [history, canDelete]);

  useEffect(() => {
    if (!pendingRevert && !isBulkConfirmOpen && !isBulkDeleteOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isRevertingBulk && !isVerifyingDeletePassword) {
        e.stopPropagation();
        setPendingRevert(null);
        setIsBulkConfirmOpen(false);
        setIsBulkDeleteOpen(false);
        setDeletePassword("");
        setDeletePasswordError("");
        setShowDeletePassword(false);
      } else if (e.key === "Enter" && pendingRevert && !isRevertingBulk) {
        e.preventDefault();
        const target = pendingRevert;
        setPendingRevert(null);
        onRevertEntry(target);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    pendingRevert,
    isBulkConfirmOpen,
    isBulkDeleteOpen,
    isRevertingBulk,
    isVerifyingDeletePassword,
    onRevertEntry,
  ]);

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
    const q = toEnglishDigits(searchQuery.trim()).toLowerCase();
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
          const hay = toEnglishDigits(
            [
              entry.customerName,
              getEntrySender(entry),
              getEntryCode(entry),
              entry.daily || "",
              entry.colLabel || entry.col || "",
              entry.oldVal || "",
              entry.newVal || "",
              entry.editorName || "",
              entry.eventLabel || "",
              formatHistoryEntryDate(entry),
              formatHistoryEntryTime(entry),
            ].join(" ")
          ).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [history, selectedDaily, selectedActionType, selectedEditor, searchQuery]);

  const selectableVisibleEntries = useMemo(
    () => filteredHistory.filter((entry) => canDelete || canEntryRevert(entry)),
    [filteredHistory, canDelete]
  );

  const selectedEntries = useMemo(
    () =>
      history
        .filter((h) => selectedEntryIds.has(h.entryId) && (canDelete || canEntryRevert(h)))
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)),
    [history, selectedEntryIds, canDelete]
  );

  const selectedRevertibleEntries = useMemo(
    () => selectedEntries.filter(canEntryRevert),
    [selectedEntries]
  );

  const isAllVisibleSelected =
    selectableVisibleEntries.length > 0 &&
    selectableVisibleEntries.every((e) => selectedEntryIds.has(e.entryId));

  const toggleSelectEntry = (entryId: string) => {
    setSelectedEntryIds((prev) => {
      const next = new Set(prev);
      if (next.has(entryId)) next.delete(entryId);
      else next.add(entryId);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedEntryIds((prev) => {
      const next = new Set(prev);
      if (isAllVisibleSelected) {
        selectableVisibleEntries.forEach((e) => next.delete(e.entryId));
      } else {
        selectableVisibleEntries.forEach((e) => next.add(e.entryId));
      }
      return next;
    });
  };

  const handleConfirmBulkRevert = async () => {
    if (selectedRevertibleEntries.length === 0) {
      setIsBulkConfirmOpen(false);
      return;
    }
    setIsRevertingBulk(true);
    try {
      await onRevertEntries(selectedRevertibleEntries);
      setSelectedEntryIds(new Set());
      setIsBulkConfirmOpen(false);
    } finally {
      setIsRevertingBulk(false);
    }
  };

  const handleConfirmBulkDelete = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canDelete || !onDeleteEntries) {
      closeBulkDeleteModal();
      return;
    }
    if (selectedEntries.length === 0) {
      closeBulkDeleteModal();
      return;
    }
    if (!deletePassword.trim()) {
      setDeletePasswordError("يرجى إدخال كلمة المرور لتأكيد الحذف.");
      return;
    }

    setDeletePasswordError("");
    setIsVerifyingDeletePassword(true);
    try {
      await verifyCurrentUserPassword(deletePassword);
    } catch (err: any) {
      setDeletePasswordError(
        err?.message || "كلمة المرور غير صحيحة. لم يتم حذف السجلات."
      );
      setIsVerifyingDeletePassword(false);
      return;
    }

    const idsToDelete = selectedEntries.map((entry) => entry.entryId);
    setIsVerifyingDeletePassword(false);
    setIsBulkDeleteOpen(false);
    setDeletePassword("");
    setDeletePasswordError("");
    setShowDeletePassword(false);
    setSelectedEntryIds(new Set());
    onDeleteEntries(idsToDelete);
  };

  const revertedCount = useMemo(
    () => history.filter((h) => h.reverted).length,
    [history]
  );

  const hasActiveFilters =
    selectedDaily !== "all" ||
    selectedActionType !== "all" ||
    selectedEditor !== "all" ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedDaily("all");
    setSelectedActionType("all");
    setSelectedEditor("all");
    setSearchQuery("");
  };

  const renderColorPreview = (hex: string, kind: "bg" | "text") => {
    if (!hex) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
          {kind === "bg" ? "بدون لون" : "تلقائي"}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono" dir="ltr">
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
            <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono" dir="ltr">
              {toEnglishDigits(entry.deletedRow.phone)}
            </span>
          )}
          {entry.deletedRow?.amount && (
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              المبلغ:{" "}
              <strong className="font-mono" dir="ltr">
                {toEnglishDigits(entry.deletedRow.amount)}
              </strong>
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
          {toEnglishDigits(entry.oldVal) || "فارغ"}
        </span>
        <ArrowLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
          {toEnglishDigits(entry.newVal) || "فارغ"}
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
    <div className="flex-1 p-4 flex flex-col gap-3 max-w-[1440px] w-full mx-auto" dir="rtl">
      {/* Top Toolbar Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                سجل التغييرات
              </h1>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {canDelete
                  ? "يتتبع جميع التعديلات والحذف وتغيير الألوان مع إمكانية التراجع أو حذف السجلات المحددة بكلمة المرور للمدير"
                  : "يتتبع جميع التعديلات والحذف وتغيير الألوان مع إمكانية تحديد عدة عمليات للتراجع دفعة واحدة"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                المعروض: {formatEnglishNumber(filteredHistory.length)} / {formatEnglishNumber(history.length)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 font-mono tabular-nums">
                نشط: {formatEnglishNumber(history.length - revertedCount)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 font-mono tabular-nums">
                تم التراجع: {formatEnglishNumber(revertedCount)}
              </span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>مسح الفلاتر</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* 1. Daily dropdown */}
          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              اسم اليومية
            </span>
            <select
              value={selectedDaily}
              onChange={(e) => setSelectedDaily(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
            >
              <option value="all">
                جميع اليوميات ({formatEnglishNumber(dailyOptions.length)})
              </option>
              {dailyOptions.map((d) => (
                <option key={d} value={d}>
                  {toEnglishDigits(d)}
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
              <option value="all">
                جميع المستخدمين ({formatEnglishNumber(editorOptions.length)})
              </option>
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

        {/* Multi-select Bulk Actions Bar */}
        {selectableVisibleEntries.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={toggleSelectAllVisible}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {isAllVisibleSelected ? (
                <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>
                {isAllVisibleSelected
                  ? "إلغاء تحديد الكل"
                  : canDelete
                  ? "تحديد الكل"
                  : "تحديد كل القابل للتراجع"}{" "}
                (
                <span className="font-mono tabular-nums">
                  {formatEnglishNumber(selectableVisibleEntries.length)}
                </span>
                )
              </span>
            </button>

            <div className="flex items-center gap-2 flex-wrap">
              {selectedEntries.length > 0 && (
                <>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    تم تحديد{" "}
                    <span className="font-mono font-black text-blue-600 dark:text-blue-400">
                      {formatEnglishNumber(selectedEntries.length)}
                    </span>{" "}
                    عملية
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEntryIds(new Set())}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    إلغاء التحديد
                  </button>
                  {selectedRevertibleEntries.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsBulkConfirmOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-black bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>
                        رجوع عن المحدد ({formatEnglishNumber(selectedRevertibleEntries.length)})
                      </span>
                    </button>
                  )}
                  {canDelete && onDeleteEntries && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeletePassword("");
                        setDeletePasswordError("");
                        setShowDeletePassword(false);
                        setIsBulkDeleteOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        حذف المحدد ({formatEnglishNumber(selectedEntries.length)})
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Entries Card */}
      <div className="flex-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-2.5">
        {filteredHistory.length === 0 ? (
          <div className="text-center py-20 text-slate-400 text-xs flex flex-col items-center gap-2">
            <History className="w-10 h-10 opacity-30" />
            <span className="font-bold">
              {history.length === 0
                ? "لا توجد تغييرات مسجلة حتى الآن."
                : "لا توجد تغييرات مطابقة لخيارات الفلتر المحددة."}
            </span>
          </div>
        ) : (
          filteredHistory.map((entry) => {
            const meta = ACTION_TYPE_META[entry.actionType] || ACTION_TYPE_META.cell_edit;
            const canRevert = canEntryRevert(entry);
            const canSelect = canSelectEntry(entry);
            const isSelected = selectedEntryIds.has(entry.entryId);
            const displayDate = formatHistoryEntryDate(entry);
            const displayTime = formatHistoryEntryTime(entry);

            return (
              <div
                key={entry.entryId}
                className={`p-3.5 rounded-xl border transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-3 ${
                  isSelected
                    ? "bg-amber-50/60 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700/80 ring-1 ring-amber-400/40"
                    : entry.reverted
                    ? "bg-slate-100/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-75"
                    : "bg-slate-50/40 dark:bg-slate-950/30 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {/* Selection Checkbox */}
                  <div className="pt-0.5 shrink-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={!canSelect}
                      onChange={() => toggleSelectEntry(entry.entryId)}
                      aria-label={`تحديد عملية ${entry.customerName || ""}`}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-amber-600 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Top row: action badge + customer + sender + code + daily */}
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

                      {(() => {
                        const sender = getEntrySender(entry);
                        const code = getEntryCode(entry);
                        return (
                          <>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 text-[10.5px] font-bold">
                              <span className="text-indigo-500/80 dark:text-indigo-400/80">الراسل:</span>
                              <span>{sender || "غير محدد"}</span>
                            </span>

                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-[10.5px] font-bold">
                              <span className="text-slate-500 dark:text-slate-400">كود الشحنة:</span>
                              <span className="font-mono" dir="ltr">
                                {code || "—"}
                              </span>
                            </span>
                          </>
                        );
                      })()}

                      {entry.daily && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-[10.5px] font-bold">
                          {toEnglishDigits(entry.daily)}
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

                    {/* Meta row: Editor + Date + Time (English numerals & AM/PM) */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                        <User className="w-3 h-3 text-blue-500" />
                        <span>{entry.editorName || "مستخدم"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{displayDate || "—"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{displayTime || "—"}</span>
                      </span>
                    </div>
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
                    title={
                      entry.reverted
                        ? "تم التراجع عن هذا التغيير مسبقاً"
                        : "رجوع عن هذا التغيير"
                    }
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

      {/* Single Revert Confirmation Modal */}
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
                  : pendingRevert.actionType === "color_bg" ||
                    pendingRevert.actionType === "color_text"
                  ? "هل أنت متأكد من استعادة اللون السابق لهذه الشحنة؟"
                  : "هل أنت متأكد من إرجاع قيمة الخلية إلى ما كانت عليه قبل هذا التعديل؟"}
              </p>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {pendingRevert.customerName}
                  </span>
                  {getEntrySender(pendingRevert) && (
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold">
                      الراسل: {getEntrySender(pendingRevert)}
                    </span>
                  )}
                  {getEntryCode(pendingRevert) && (
                    <span
                      className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      dir="ltr"
                    >
                      {getEntryCode(pendingRevert)}
                    </span>
                  )}
                  {pendingRevert.daily && (
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
                      {toEnglishDigits(pendingRevert.daily)}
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
                      عمود{" "}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {pendingRevert.colLabel || pendingRevert.col}
                      </strong>
                      :
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 line-through">
                      {toEnglishDigits(pendingRevert.newVal) || "فارغ"}
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
                      {toEnglishDigits(pendingRevert.oldVal) || "فارغ"}
                    </span>
                  </div>
                )}

                <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center gap-3 text-[10.5px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3 h-3 text-blue-500" />
                    {pendingRevert.editorName || "مستخدم"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                    <Calendar className="w-3 h-3" />
                    {formatHistoryEntryDate(pendingRevert) || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                    <Clock className="w-3 h-3" />
                    {formatHistoryEntryTime(pendingRevert) || "—"}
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

      {/* Bulk Revert Confirmation Modal */}
      {isBulkConfirmOpen && (
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[130] flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => !isRevertingBulk && setIsBulkConfirmOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-950/35 border-b border-amber-200/70 dark:border-amber-800/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  تأكيد التراجع الجماعي ({formatEnglishNumber(selectedRevertibleEntries.length)})
                </h4>
              </div>
              <button
                type="button"
                disabled={isRevertingBulk}
                onClick={() => setIsBulkConfirmOpen(false)}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                هل أنت متأكد من التراجع عن{" "}
                <strong className="font-mono text-amber-700 dark:text-amber-300">
                  {formatEnglishNumber(selectedRevertibleEntries.length)}
                </strong>{" "}
                عملية محددة؟ سيتم حفظ التراجع في قاعدة البيانات لكل عملية بالتسلسل.
              </p>

              <div className="max-h-48 overflow-y-auto space-y-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                {selectedRevertibleEntries.map((entry) => {
                  const meta =
                    ACTION_TYPE_META[entry.actionType] || ACTION_TYPE_META.cell_edit;
                  return (
                    <div
                      key={entry.entryId}
                      className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-200/50 dark:border-slate-800/70 last:border-0"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                          {entry.customerName || "غير محدد"}
                        </span>
                        {getEntrySender(entry) && (
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold truncate">
                            ({getEntrySender(entry)})
                          </span>
                        )}
                        {getEntryCode(entry) && (
                          <span className="font-mono text-[10px] text-slate-500" dir="ltr">
                            {getEntryCode(entry)}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0" dir="ltr">
                        {formatHistoryEntryTime(entry)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isRevertingBulk}
                  onClick={() => setIsBulkConfirmOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={isRevertingBulk}
                  onClick={handleConfirmBulkRevert}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-70"
                >
                  {isRevertingBulk ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>جاري التراجع...</span>
                    </>
                  ) : (
                    <>
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>
                        تأكيد الرجوع ({formatEnglishNumber(selectedRevertibleEntries.length)})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Password-Verified Bulk Delete History Modal (Manager / Admin Only) */}
      {isBulkDeleteOpen && canDelete && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[135] flex items-center justify-center p-4"
          dir="rtl"
          onClick={closeBulkDeleteModal}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/35 border-b border-rose-200/70 dark:border-rose-800/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  تأكيد حذف سجل التغييرات ({formatEnglishNumber(selectedEntries.length)})
                </h4>
              </div>
              <button
                type="button"
                disabled={isVerifyingDeletePassword}
                onClick={closeBulkDeleteModal}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-rose-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBulkDelete} className="p-4 space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                هل أنت متأكد من حذف{" "}
                <strong className="font-mono text-rose-700 dark:text-rose-300">
                  {formatEnglishNumber(selectedEntries.length)}
                </strong>{" "}
                سجل من سجل التغييرات نهائياً؟ لا يمكن التراجع عن هذا الإجراء.
              </p>

              <div className="max-h-40 overflow-y-auto space-y-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                {selectedEntries.map((entry) => {
                  const meta =
                    ACTION_TYPE_META[entry.actionType] || ACTION_TYPE_META.cell_edit;
                  return (
                    <div
                      key={entry.entryId}
                      className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-200/50 dark:border-slate-800/70 last:border-0"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                          {entry.customerName || "غير محدد"}
                        </span>
                        {getEntryCode(entry) && (
                          <span className="font-mono text-[10px] text-slate-500" dir="ltr">
                            {getEntryCode(entry)}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0" dir="ltr">
                        {formatHistoryEntryTime(entry)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="history-delete-password-input"
                  className="flex items-center gap-1.5 font-extrabold text-slate-700 dark:text-slate-200"
                >
                  <Lock className="w-3.5 h-3.5 text-rose-500" />
                  <span>أدخل كلمة المرور للتأكيد *</span>
                </label>
                <div className="relative">
                  <input
                    id="history-delete-password-input"
                    type={showDeletePassword ? "text" : "password"}
                    dir="ltr"
                    autoFocus
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value);
                      if (deletePasswordError) setDeletePasswordError("");
                    }}
                    disabled={isVerifyingDeletePassword}
                    placeholder="كلمة مرور حساب المدير"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-rose-500/25 focus:border-rose-500 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePassword((prev) => !prev)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label={showDeletePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  >
                    {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {deletePasswordError && (
                  <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 pt-0.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{deletePasswordError}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isVerifyingDeletePassword}
                  onClick={closeBulkDeleteModal}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingDeletePassword || !deletePassword.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isVerifyingDeletePassword ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>جاري التحقق...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        تأكيد الحذف ({formatEnglishNumber(selectedEntries.length)})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
