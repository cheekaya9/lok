import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Plus,
  FileSpreadsheet,
  ClipboardPaste,
  Trash2,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Info,
  ChevronDown,
  Check,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { InvoiceRow } from "../../types";
import {
  PASTED_FIELD_OPTIONS,
  buildInvoiceFromCells,
  parsePastedRawMatrix,
  resolveHeaderColumn,
} from "../../utils/excelImport";
import { formatDefaultDailyName, normalizePhone } from "../../utils/helpers";

export interface AddPastedDataPayload {
  rows: InvoiceRow[];
  dailyName: string;
  mode: "append" | "replace";
  autoGenerateMissingCodes: boolean;
  hasDailyColumn?: boolean;
}

interface AddDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingDailies: string[];
  hasExistingInvoices: boolean;
  nextRowId: number;
  onConfirmPaste: (payload: AddPastedDataPayload) => void;
  onSelectExcelFile: () => void;
}

interface RawEntry {
  id: number;
  cells: string[];
}

type ResizeDirection = "left" | "right" | "bottom" | "bottom-left" | "bottom-right";

const DEFAULT_HEADERLESS_KEYS: (keyof InvoiceRow | "")[] = [
  "customerName",
  "phone",
  "address",
  "amount",
  "sender",
  "code",
  "rep",
  "status",
  "notes",
];

export const AddDataModal: React.FC<AddDataModalProps> = ({
  isOpen,
  onClose,
  existingDailies,
  hasExistingInvoices,
  nextRowId,
  onConfirmPaste,
  onSelectExcelFile,
}) => {
  const [rawText, setRawText] = useState<string>("");
  const [dailyNameInput, setDailyNameInput] = useState<string>("");
  const [isDailyMenuOpen, setIsDailyMenuOpen] = useState<boolean>(false);
  const [importMode, setImportMode] = useState<"append" | "replace">("append");
  const [autoGenerateMissingCodes, setAutoGenerateMissingCodes] = useState<boolean>(true);
  const [pasteNotice, setPasteNotice] = useState<string>("");

  // Dynamic column mapping & editable matrix state
  const [treatFirstRowAsHeader, setTreatFirstRowAsHeader] = useState<boolean>(false);
  const [columnMapping, setColumnMapping] = useState<(keyof InvoiceRow | "")[]>([]);
  const [rawEntries, setRawEntries] = useState<RawEntry[]>([]);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
  const [pendingDeleteRow, setPendingDeleteRow] = useState<InvoiceRow | null>(null);

  // Resizable modal state
  const [modalSize, setModalSize] = useState<{ width: number; height: number } | null>(null);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [isResizing, setIsResizing] = useState<boolean>(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);
  const dailyComboboxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setPendingDeleteRow(null);
      setIsDailyMenuOpen(false);
      return;
    }
    setRawText("");
    setPasteNotice("");
    setTreatFirstRowAsHeader(false);
    setColumnMapping([]);
    setRawEntries([]);
    setSelectedRowIds(new Set());
    setPendingDeleteRow(null);
    setIsDailyMenuOpen(false);
    setModalSize(null);
    setIsMaximized(false);
    setDailyNameInput(
      existingDailies.length > 0
        ? existingDailies[existingDailies.length - 1]
        : formatDefaultDailyName()
    );
    setImportMode(hasExistingInvoices ? "append" : "replace");
    setAutoGenerateMissingCodes(true);
  }, [isOpen, existingDailies, hasExistingInvoices]);

  // Close daily dropdown when clicking outside
  useEffect(() => {
    if (!isDailyMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dailyComboboxRef.current &&
        !dailyComboboxRef.current.contains(e.target as Node)
      ) {
        setIsDailyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isDailyMenuOpen]);

  const matrix = useMemo(() => parsePastedRawMatrix(rawText), [rawText]);

  // Reset header detection mode whenever rawText changes
  useEffect(() => {
    setTreatFirstRowAsHeader(matrix.hasDetectedHeaders);
  }, [matrix.hasDetectedHeaders, rawText]);

  // Rebuild rawEntries & initial columnMapping when matrix, header toggle, or starting id changes
  useEffect(() => {
    if (matrix.columnCount === 0) {
      setColumnMapping([]);
      setRawEntries([]);
      setSelectedRowIds(new Set());
      setPendingDeleteRow(null);
      return;
    }

    const firstRow = matrix.allRows[0] || [];
    const nextMapping: (keyof InvoiceRow | "")[] = Array.from(
      { length: matrix.columnCount },
      (_, idx) => {
        if (treatFirstRowAsHeader) {
          return resolveHeaderColumn(firstRow[idx] || "") || "";
        }
        return DEFAULT_HEADERLESS_KEYS[idx] || "";
      }
    );

    const dataSlice = treatFirstRowAsHeader ? matrix.allRows.slice(1) : matrix.allRows;
    const baseId = importMode === "append" ? nextRowId : 1;
    const entries: RawEntry[] = [];

    dataSlice.forEach((cells) => {
      if (cells.some((c) => c.trim().length > 0)) {
        entries.push({ id: baseId + entries.length, cells });
      }
    });

    setColumnMapping(nextMapping);
    setRawEntries(entries);
    setSelectedRowIds(new Set(entries.map((e) => e.id)));
    setPendingDeleteRow(null);
  }, [matrix.allRows, matrix.columnCount, treatFirstRowAsHeader, importMode, nextRowId]);

  const sourceHeaders = useMemo(() => {
    const firstRow = matrix.allRows[0] || [];
    return Array.from({ length: matrix.columnCount }, (_, idx) => {
      if (treatFirstRowAsHeader && firstRow[idx]) return firstRow[idx];
      return `عمود ${idx + 1}`;
    });
  }, [matrix.allRows, matrix.columnCount, treatFirstRowAsHeader]);

  // Detect duplicate field mappings (excluding ignored columns "")
  const duplicateMappedKeys = useMemo(() => {
    const counts: Record<string, number> = {};
    columnMapping.forEach((k) => {
      if (k) counts[k] = (counts[k] || 0) + 1;
    });
    const dupes = new Set<string>();
    Object.entries(counts).forEach(([k, c]) => {
      if (c > 1) dupes.add(k);
    });
    return dupes;
  }, [columnMapping]);

  const mappedRows = useMemo(() => {
    return rawEntries.map((entry) =>
      buildInvoiceFromCells(entry.id, entry.cells, columnMapping)
    );
  }, [rawEntries, columnMapping]);

  const mappedRowById = useMemo(() => {
    const map = new Map<number, InvoiceRow>();
    mappedRows.forEach((r) => map.set(r._id, r));
    return map;
  }, [mappedRows]);

  const selectedRows = useMemo(
    () => mappedRows.filter((row) => selectedRowIds.has(row._id)),
    [mappedRows, selectedRowIds]
  );

  const selectedMissingCodeCount = useMemo(
    () => selectedRows.filter((row) => !row.code || !row.code.trim()).length,
    [selectedRows]
  );

  const allSelected =
    rawEntries.length > 0 && selectedRows.length === rawEntries.length;
  const someSelected =
    selectedRows.length > 0 && selectedRows.length < rawEntries.length;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  const confirmDeletePendingRow = () => {
    if (!pendingDeleteRow) return;
    const idToRemove = pendingDeleteRow._id;
    setRawEntries((prev) => prev.filter((e) => e.id !== idToRemove));
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      next.delete(idToRemove);
      return next;
    });
    setPendingDeleteRow(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingDeleteRow) {
          e.stopPropagation();
          setPendingDeleteRow(null);
        } else if (isDailyMenuOpen) {
          e.stopPropagation();
          setIsDailyMenuOpen(false);
        } else {
          onClose();
        }
      } else if (e.key === "Enter" && pendingDeleteRow) {
        e.preventDefault();
        confirmDeletePendingRow();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleResizePointerDown = (
    direction: ResizeDirection,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const el = modalRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = rect.width;
    const startH = rect.height;

    setIsMaximized(false);
    setModalSize({ width: startW, height: startH });
    setIsResizing(true);

    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;
      let nextW = startW;
      let nextH = startH;

      // Symmetric resizing (*2) keeps edges centered under the mouse cursor inside flex center
      if (direction === "left" || direction === "bottom-left") {
        nextW = startW - dx * 2;
      } else if (direction === "right" || direction === "bottom-right") {
        nextW = startW + dx * 2;
      }

      if (
        direction === "bottom" ||
        direction === "bottom-left" ||
        direction === "bottom-right"
      ) {
        nextH = startH + dy * 2;
      }

      const maxW = Math.max(560, window.innerWidth - 16);
      const maxH = Math.max(440, window.innerHeight - 16);
      nextW = Math.min(maxW, Math.max(560, nextW));
      nextH = Math.min(maxH, Math.max(440, nextH));

      setModalSize({ width: nextW, height: nextH });
    };

    const onPointerUp = () => {
      setIsResizing(false);
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const effectiveDailyName = dailyNameInput.trim();
  const canConfirm = selectedRows.length > 0 && effectiveDailyName.length > 0;
  const activeColumnsCount = columnMapping.filter(Boolean).length;
  const hasMappedDailyColumn = columnMapping.includes("daily");
  const isExpandedViewport = isMaximized || modalSize !== null;

  if (!isOpen) return null;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(rawEntries.map((e) => e.id)));
    }
  };

  const toggleSelectRow = (rowId: number) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  };

  const handleColumnMappingChange = (
    colIdx: number,
    nextKey: keyof InvoiceRow | ""
  ) => {
    setColumnMapping((prev) => {
      const copy = [...prev];
      copy[colIdx] = nextKey;
      return copy;
    });
  };

  const handlePasteFromClipboard = async () => {
    setPasteNotice("");
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        setPasteNotice("الحافظة فارغة حالياً.");
        return;
      }
      setRawText(text);
    } catch {
      setPasteNotice("اضغط داخل المربع ثم استخدم Ctrl+V للصق البيانات.");
    }
  };

  const handleConfirm = () => {
    if (!canConfirm) return;
    onConfirmPaste({
      rows: selectedRows,
      dailyName: effectiveDailyName,
      mode: importMode,
      autoGenerateMissingCodes:
        selectedMissingCodeCount > 0 ? autoGenerateMissingCodes : false,
      hasDailyColumn: hasMappedDailyColumn,
    });
  };

  const defaultTodayDaily = formatDefaultDailyName();
  const dialogInlineStyle: React.CSSProperties | undefined = isMaximized
    ? {
        width: "calc(100vw - 16px)",
        height: "calc(100vh - 16px)",
        maxWidth: "none",
        maxHeight: "none",
      }
    : modalSize
    ? {
        width: `${modalSize.width}px`,
        height: `${modalSize.height}px`,
        maxWidth: "calc(100vw - 16px)",
        maxHeight: "calc(100vh - 16px)",
      }
    : undefined;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[125] flex items-center justify-center p-2 sm:p-4"
      dir="rtl"
    >
      <div
        ref={modalRef}
        style={dialogInlineStyle}
        className={`relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col ${
          isMaximized || modalSize ? "" : "w-full max-w-6xl max-h-[92vh]"
        } ${isResizing ? "select-none" : ""}`}
      >
        {/* Header */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>إضافة شحنات</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              الصق البيانات مباشرة من إكسل أو أضف ملف إكسل — يمكنك سحب حواف أو زوايا النافذة لتوسيعها
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isMaximized) {
                  setIsMaximized(false);
                } else {
                  setIsMaximized(true);
                  setModalSize(null);
                }
              }}
              aria-label={isMaximized ? "استعادة الحجم" : "توسيع النافذة"}
              title={isMaximized ? "استعادة الحجم الطبيعي" : "تكبير النافذة بالكامل"}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isMaximized ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              title="إغلاق"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 flex flex-col min-h-0">
          {/* Excel File Upload Shortcut */}
          <div className="p-3 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>إضافة من ملف إكسل أو جدول بيانات</span>
              </div>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                يقبل جميع الصيغ: XLSX، XLS، XLSM، XLSB، XLTX، ODS، CSV، TSV، XML، HTML وغيرها
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectExcelFile();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>إضافة ملف إكسل</span>
            </button>
          </div>

          {/* Paste Data Area */}
          <div className="space-y-1.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="add-data-paste-input"
                className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-blue-500" />
                <span>لصق البيانات</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ClipboardPaste className="w-3 h-3" />
                  <span>لصق من الحافظة</span>
                </button>
                {rawText && (
                  <button
                    type="button"
                    onClick={() => {
                      setRawText("");
                      setPasteNotice("");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/40 text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>مسح</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="add-data-paste-input"
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (pasteNotice) setPasteNotice("");
              }}
              rows={isExpandedViewport ? 3 : 4}
              placeholder="انسخ الصفوف من ملف إكسل (مع صف العناوين أو بدونه) والصقها هنا... مثال:&#10;اسم العميل	الهاتف	العنوان	المبلغ	الراسل	الكود&#10;أحمد محمد	01012345678	القاهرة	350	شركة النور	INV-101"
              className="w-full p-3 text-xs font-mono leading-relaxed rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y"
            />

            {pasteNotice && (
              <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>{pasteNotice}</span>
              </p>
            )}
          </div>

          {/* Live Parsed Full Scrollable Preview with Dynamic Column Header Dropdowns */}
          {rawText.trim().length > 0 && matrix.columnCount > 0 && (
            <div
              className={`space-y-2.5 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col ${
                isExpandedViewport ? "flex-1 min-h-[240px]" : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-extrabold font-mono tabular-nums">
                    محدد {selectedRows.length} من {rawEntries.length} شحنة
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      الأعمدة المربوطة: {activeColumnsCount} من {matrix.columnCount}
                    </span>
                  </span>
                  {duplicateMappedKeys.size > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold border border-amber-300 dark:border-amber-700/60">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>تنبيه: يوجد عمودان مرتبطان بنفس الحقل</span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setTreatFirstRowAsHeader((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    treatFirstRowAsHeader
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
                      : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                  title="تبديل اعتبار الصف الأول كعناوين أعمدة أو كصف شحنة"
                >
                  {treatFirstRowAsHeader
                    ? "الصف الأول: عناوين أعمدة ✓"
                    : "الصف الأول: بيانات شحنة"}
                </button>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                اختر نوع كل عمود من القائمة الموجودة في رأس الجدول لتغيير ربط الأعمدة قبل الإضافة.
              </p>

              {rawEntries.length > 0 ? (
                <div
                  className={`overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
                    isExpandedViewport ? "flex-1 min-h-[180px]" : "max-h-[360px]"
                  }`}
                >
                  <table className="w-full text-right text-[11.5px] border-collapse">
                    <thead className="sticky top-0 z-10 bg-emerald-600 dark:bg-emerald-700 text-white font-bold shadow-sm">
                      <tr>
                        <th
                          onClick={toggleSelectAll}
                          className="w-[84px] min-w-[84px] px-2 py-2 text-center cursor-pointer border-b border-l border-emerald-500/60 dark:border-emerald-600/60 align-middle"
                          title={allSelected ? "الغاء تحديد الكل" : "تحديد الكل"}
                        >
                          <div className="flex flex-col items-center justify-center gap-1">
                            <div className="flex items-center justify-center gap-2">
                              <input
                                ref={selectAllCheckboxRef}
                                type="checkbox"
                                checked={allSelected}
                                onChange={toggleSelectAll}
                                onClick={(e) => e.stopPropagation()}
                                className="w-5 h-5 rounded-md accent-white cursor-pointer"
                              />
                              <Trash2 className="w-3.5 h-3.5 text-emerald-100/90" />
                            </div>
                            <span className="text-[10px] font-bold text-emerald-50 leading-none">
                              تحديد / حذف
                            </span>
                          </div>
                        </th>
                        <th className="px-2 py-2 text-center whitespace-nowrap border-b border-l border-emerald-500/60 dark:border-emerald-600/60 w-9 align-middle">
                          #
                        </th>
                        {sourceHeaders.map((headerLabel, colIdx) => {
                          const mappedKey = columnMapping[colIdx] || "";
                          const isIgnored = !mappedKey;
                          const isDuplicate =
                            mappedKey !== "" && duplicateMappedKeys.has(mappedKey);

                          return (
                            <th
                              key={colIdx}
                              className={`px-2 py-2 min-w-[140px] border-b border-l border-emerald-500/60 dark:border-emerald-600/60 align-top transition-colors ${
                                isDuplicate
                                  ? "bg-amber-600 dark:bg-amber-700"
                                  : isIgnored
                                  ? "bg-slate-600/90 dark:bg-slate-700/90"
                                  : ""
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span
                                  className={`text-[10.5px] font-extrabold truncate max-w-[115px] ${
                                    isIgnored ? "line-through text-slate-200" : "text-emerald-50"
                                  }`}
                                  title={headerLabel}
                                >
                                  {headerLabel}
                                </span>
                                {isDuplicate && (
                                  <span className="text-[9.5px] font-black bg-white/25 text-white px-1 py-0.5 rounded shrink-0">
                                    مكرر
                                  </span>
                                )}
                              </div>
                              <select
                                value={mappedKey}
                                onChange={(e) =>
                                  handleColumnMappingChange(
                                    colIdx,
                                    e.target.value as keyof InvoiceRow | ""
                                  )
                                }
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`تعيين حقل ${headerLabel}`}
                                className={`w-full px-1.5 py-1 text-[11px] font-bold rounded-lg border focus:outline-none focus:ring-2 cursor-pointer ${
                                  isDuplicate
                                    ? "bg-amber-50 dark:bg-slate-900 border-amber-300 text-amber-900 dark:text-amber-200 focus:ring-amber-300/60"
                                    : isIgnored
                                    ? "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 focus:ring-slate-300/60"
                                    : "bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-500/60 text-slate-900 dark:text-slate-100 focus:ring-white/60"
                                }`}
                              >
                                {PASTED_FIELD_OPTIONS.map((opt) => (
                                  <option key={opt.key || "__ignore__"} value={opt.key}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {rawEntries.map((entry, idx) => {
                        const isChecked = selectedRowIds.has(entry.id);
                        const mappedRow = mappedRowById.get(entry.id);
                        return (
                          <tr
                            key={entry.id}
                            className={`transition-colors ${
                              isChecked
                                ? "bg-blue-50/40 dark:bg-blue-950/25 hover:bg-blue-50/70 dark:hover:bg-blue-950/40"
                                : "opacity-55 hover:opacity-90 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            }`}
                          >
                            <td
                              onClick={() => toggleSelectRow(entry.id)}
                              className="w-[84px] min-w-[84px] px-2 py-2 text-center align-middle cursor-pointer border-l border-slate-100 dark:border-slate-800"
                            >
                              <div className="flex items-center justify-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSelectRow(entry.id)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-5 h-5 rounded-md accent-blue-600 focus:ring-2 focus:ring-blue-500/40 cursor-pointer shrink-0"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (mappedRow) setPendingDeleteRow(mappedRow);
                                  }}
                                  aria-label="حذف الصف"
                                  title="حذف هذا الصف من المعاينة"
                                  className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:text-rose-300 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                            <td className="px-2 py-2 text-center font-mono text-slate-400 tabular-nums border-l border-slate-100 dark:border-slate-800">
                              {idx + 1}
                            </td>
                            {sourceHeaders.map((_, colIdx) => {
                              const mappedKey = columnMapping[colIdx] || "";
                              const isIgnored = !mappedKey;
                              const rawVal = (entry.cells[colIdx] ?? "").trim();
                              const displayVal =
                                (mappedKey === "phone" || mappedKey === "altPhone") && rawVal
                                  ? normalizePhone(rawVal)
                                  : rawVal;

                              return (
                                <td
                                  key={colIdx}
                                  className={`px-2.5 py-2 whitespace-nowrap max-w-[200px] truncate border-l border-slate-100/70 dark:border-slate-800/70 ${
                                    isIgnored
                                      ? "text-slate-400 dark:text-slate-600 bg-slate-50/70 dark:bg-slate-950/30 line-through"
                                      : mappedKey === "code" ||
                                        mappedKey === "phone" ||
                                        mappedKey === "altPhone" ||
                                        mappedKey === "amount"
                                      ? "font-mono text-slate-800 dark:text-slate-200"
                                      : mappedKey === "customerName"
                                      ? "font-medium text-slate-900 dark:text-slate-100"
                                      : "text-slate-700 dark:text-slate-300"
                                  }`}
                                  title={displayVal || undefined}
                                >
                                  {mappedKey === "code" && !displayVal ? (
                                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                                      بدون كود
                                    </span>
                                  ) : (
                                    displayVal || "—"
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-bold py-3 text-center">
                  لا توجد صفوف حالياً في المعاينة.
                </p>
              )}
            </div>
          )}

          {/* Editable Daily Combobox + Import Mode */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
            {/* Editable / Selectable Daily Name */}
            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  <Calendar className="w-3.5 h-3.5 text-blue-500" />
                  <span>اسم اليومية (اختر أو عدّل)</span>
                </div>
                {existingDailies.length > 0 && (
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500 font-mono">
                    {existingDailies.length} متاحة
                  </span>
                )}
              </div>

              <div ref={dailyComboboxRef} className="relative">
                <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500 overflow-hidden">
                  <input
                    type="text"
                    value={dailyNameInput}
                    onChange={(e) => setDailyNameInput(e.target.value)}
                    onFocus={() => {
                      if (existingDailies.length > 0) setIsDailyMenuOpen(true);
                    }}
                    placeholder="اكتب اسم اليومية أو اختر من القائمة..."
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-bold bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  />
                  {dailyNameInput && (
                    <button
                      type="button"
                      onClick={() => setDailyNameInput("")}
                      aria-label="مسح اسم اليومية"
                      title="مسح اسم اليومية"
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsDailyMenuOpen((prev) => !prev)}
                    aria-label="عرض قائمة اليوميات"
                    title="اختيار من اليوميات الموجودة"
                    className="px-2.5 py-2 border-r border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        isDailyMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                {isDailyMenuOpen && (
                  <div className="absolute right-0 left-0 bottom-full mb-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-30 max-h-52 overflow-y-auto p-1.5 space-y-1">
                    {existingDailies.length > 0 && (
                      <>
                        <div className="px-2 py-1 text-[10.5px] font-bold text-slate-400 dark:text-slate-500">
                          اليوميات الموجودة (يمكنك التعديل عليها بعد الاختيار)
                        </div>
                        {existingDailies.map((d) => {
                          const isSelected = dailyNameInput.trim() === d;
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => {
                                setDailyNameInput(d);
                                setIsDailyMenuOpen(false);
                              }}
                              className={`w-full text-right px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300"
                                  : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              <span className="truncate">{d}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                        <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDailyNameInput(defaultTodayDaily);
                        setIsDailyMenuOpen(false);
                      }}
                      className="w-full text-right px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span>يومية جديدة بتاريخ اليوم: {defaultTodayDaily}</span>
                    </button>
                  </div>
                )}
              </div>

              {hasMappedDailyColumn && (
                <p className="text-[10.5px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <Info className="w-3 h-3 shrink-0" />
                  <span>الصفوف التي تحتوي على يومية في البيانات ستحتفظ بها، والفارغة ستأخذ الاسم أعلاه.</span>
                </p>
              )}
            </div>

            {/* Append vs Replace + Auto-Generate Missing Codes */}
            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
              {hasExistingInvoices && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                    <Layers className="w-3.5 h-3.5 text-indigo-500" />
                    <span>طريقة الإضافة</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setImportMode("append")}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                        importMode === "append"
                          ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      إضافة على الحالي
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode("replace")}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                        importMode === "replace"
                          ? "bg-rose-50 dark:bg-rose-950/50 border-rose-400 dark:border-rose-700 text-rose-700 dark:text-rose-300"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      استبدال الجدول
                    </button>
                  </div>
                </div>
              )}

              {/* Missing Codes Auto-Generation Confirmation */}
              <div className="pt-1">
                {selectedMissingCodeCount > 0 ? (
                  <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/35 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoGenerateMissingCodes}
                      onChange={(e) => setAutoGenerateMissingCodes(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded accent-amber-600 cursor-pointer shrink-0"
                    />
                    <div className="text-[11px] leading-snug">
                      <span className="font-extrabold text-amber-900 dark:text-amber-200 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>
                          تأكيد توليد أكواد لـ {selectedMissingCodeCount} شحنة بدون كود
                        </span>
                      </span>
                      <span className="text-amber-700/90 dark:text-amber-300/80 block mt-0.5">
                        سيتم إنشاء كود فريد تلقائياً لكل شحنة محددة لا تحتوي على كود.
                      </span>
                    </div>
                  </label>
                ) : (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      {selectedRows.length > 0
                        ? "جميع الشحنات المحددة تحتوي على أكواد."
                        : rawEntries.length > 0
                        ? "يرجى تحديد صف واحد على الأقل للإضافة."
                        : "سيتم فحص الأكواد المفقودة تلقائياً عند اللصق."}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Primary Confirm */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
            {effectiveDailyName ? (
              <span>
                اليومية:{" "}
                <strong className="text-slate-800 dark:text-slate-100">
                  {effectiveDailyName}
                </strong>
              </span>
            ) : (
              <span>يرجى تحديد اسم اليومية</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-[10.5px] font-bold text-slate-400 dark:text-slate-500 select-none">
              اسحب الحواف أو الزاوية لتغيير الحجم
            </span>
            <button
              type="button"
              disabled={!canConfirm}
              onClick={handleConfirm}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>
                {selectedRows.length > 0
                  ? selectedMissingCodeCount > 0 && autoGenerateMissingCodes
                    ? `تأكيد وتوليد الأكواد وإضافة (${selectedRows.length})`
                    : `تأكيد وإضافة (${selectedRows.length} شحنة)`
                  : "تأكيد وإضافة"}
              </span>
            </button>
          </div>
        </div>

        {/* Mouse Resize Handles (Edges + Corners) */}
        <div
          onPointerDown={(e) => handleResizePointerDown("left", e)}
          title="اسحب لتغيير عرض النافذة"
          className="hidden sm:block absolute top-10 bottom-5 left-0 w-2 cursor-ew-resize hover:bg-blue-500/20 transition-colors z-20"
        />
        <div
          onPointerDown={(e) => handleResizePointerDown("right", e)}
          title="اسحب لتغيير عرض النافذة"
          className="hidden sm:block absolute top-10 bottom-5 right-0 w-2 cursor-ew-resize hover:bg-blue-500/20 transition-colors z-20"
        />
        <div
          onPointerDown={(e) => handleResizePointerDown("bottom", e)}
          title="اسحب لتغيير ارتفاع النافذة"
          className="hidden sm:block absolute bottom-0 left-6 right-6 h-2 cursor-ns-resize hover:bg-blue-500/20 transition-colors z-20"
        />
        <div
          onPointerDown={(e) => handleResizePointerDown("bottom-left", e)}
          title="اسحب بالماوس لتوسيع أو تصغير النافذة"
          className="absolute bottom-0 left-0 w-6 h-6 cursor-nesw-resize flex items-end justify-start p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors z-30"
        >
          <svg
            viewBox="0 0 12 12"
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M2 2L10 10" />
            <path d="M2 6L6 10" />
          </svg>
        </div>
        <div
          onPointerDown={(e) => handleResizePointerDown("bottom-right", e)}
          title="اسحب بالماوس لتوسيع أو تصغير النافذة"
          className="hidden sm:flex absolute bottom-0 right-0 w-5 h-5 cursor-nwse-resize items-end justify-end p-1 text-slate-400/70 hover:text-blue-600 dark:hover:text-blue-400 transition-colors z-30"
        >
          <svg
            viewBox="0 0 12 12"
            className="w-3 h-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M10 2L2 10" />
            <path d="M10 6L6 10" />
          </svg>
        </div>
      </div>

      {/* Per-Row Delete Confirmation Modal */}
      {pendingDeleteRow && (
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[135] flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => setPendingDeleteRow(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200/70 dark:border-rose-800/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  تأكيد حذف الصف من المعاينة
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteRow(null)}
                aria-label="إغلاق"
                title="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-rose-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                هل أنت متأكد من حذف هذه الشحنة من قائمة المعاينة قبل الإضافة؟
              </p>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {pendingDeleteRow.customerName || "شحنة بدون اسم"}
                  </span>
                  <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {pendingDeleteRow.code || "بدون كود"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                  {pendingDeleteRow.phone && (
                    <span className="font-mono">الهاتف: {pendingDeleteRow.phone}</span>
                  )}
                  {pendingDeleteRow.amount && (
                    <span className="font-mono">المبلغ: {pendingDeleteRow.amount}</span>
                  )}
                  {pendingDeleteRow.sender && (
                    <span>الراسل: {pendingDeleteRow.sender}</span>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={confirmDeletePendingRow}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>تأكيد الحذف</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
