import React, { useEffect, useState } from "react";
import {
  X,
  UploadCloud,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  FileSpreadsheet,
  RefreshCw,
} from "lucide-react";
import { InvoiceRow } from "../../types";
import {
  fetchExistingRecordsByDailies,
  updateInvoiceFields,
  upsertInvoicesBatched,
  UPSERT_BATCH_SIZE,
} from "../../utils/invoicesApi";
import {
  generateShipmentCode,
  NumericValidationIssue,
  rowToDbWithValidation,
  NUMERIC_DB_COLUMNS,
} from "../../utils/invoiceMapper";
import { ImportedRowStyleData } from "../../utils/excelStyles";

export interface ExcelUpsertPlan {
  sourceLabel: string;
  dbRows: Record<string, any>[];
  newCount: number;
  updatedCount: number;
  generatedCodeCount: number;
  skippedNoSenderCount: number;
  hadMissingCodes: boolean;
  targetDailies: string[];
  styleByConflictKey: Record<string, ImportedRowStyleData>;
  orderByDaily: Record<string, string[]>;
  generatedTempKeys: Array<{ daily: string; tempCode: string }>;
}

interface ExcelUpsertModalProps {
  isOpen: boolean;
  sourceLabel: string;
  rawRows: InvoiceRow[];
  originalRows?: InvoiceRow[];
  importedRowStyles?: Map<number, ImportedRowStyleData>;
  defaultDaily: string;
  currentUsername: string;
  onClose: () => void;
  onSuccess: (
    targetDailies: string[],
    uploadedCount: number,
    styleByConflictKey?: Record<string, ImportedRowStyleData>,
    orderByDaily?: Record<string, string[]>
  ) => void;
}

function isEmptyDbValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "string") return val.trim() === "";
  return false;
}

export const ExcelUpsertModal: React.FC<ExcelUpsertModalProps> = ({
  isOpen,
  sourceLabel,
  rawRows,
  originalRows,
  importedRowStyles,
  defaultDaily,
  currentUsername,
  onClose,
  onSuccess,
}) => {
  const [phase, setPhase] = useState<"preparing" | "confirm" | "uploading" | "error" | "done">("preparing");
  const [plan, setPlan] = useState<ExcelUpsertPlan | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [validationIssues, setValidationIssues] = useState<NumericValidationIssue[]>([]);
  const [uploadedCount, setUploadedCount] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    async function preparePlan() {
      setPhase("preparing");
      setErrorMsg("");
      setValidationIssues([]);
      setUploadedCount(0);
      setTotalCount(0);
      setPlan(null);

      try {
        // 1. Keep ONLY rows that have non-empty "الراسل" (sender) while preserving original index
        let skippedNoSenderCount = 0;
        const senderValidEntries: Array<{ row: InvoiceRow; rowNumber: number; rawIndex: number }> = [];
        rawRows.forEach((r, idx) => {
          if (r.sender && r.sender.trim().length > 0) {
            senderValidEntries.push({ row: r, rowNumber: idx + 1, rawIndex: idx });
          } else {
            skippedNoSenderCount++;
          }
        });

        if (senderValidEntries.length === 0) {
          throw new Error("لا توجد صفوف صالحة للرفع (يجب أن يحتوي الصف على عمود «الراسل»).");
        }

        // 2. Ensure every row has a daily name
        const normalizedDaily = defaultDaily.trim();
        const rowsWithDaily = senderValidEntries.map(({ row: r, rowNumber, rawIndex }) => ({
          row: {
            ...r,
            daily: (r.daily || "").trim() || normalizedDaily,
          },
          rowNumber,
          rawIndex,
        }));

        if (rowsWithDaily.some(({ row: r }) => !r.daily)) {
          throw new Error("اسم اليومية فارغ. يرجى تحديد اسم اليومية قبل الرفع.");
        }

        const targetDailies: string[] = Array.from(
          new Set<string>(rowsWithDaily.map(({ row: r }) => r.daily))
        );

        // 3. Fetch existing records for these dailies BEFORE upload
        const existingMap = await fetchExistingRecordsByDailies(targetDailies);

        // Track codes already present inside this file and existing DB records
        const usedCodesInFile = new Set<string>();
        const allKnownCodes = new Set<string>();
        existingMap.forEach((raw) => {
          const c = String(raw["كود الشحنة"] ?? "").trim();
          if (c) allKnownCodes.add(c);
        });

        let generatedCodeCount = 0;
        let hadMissingCodes = false;
        let newCount = 0;
        let updatedCount = 0;

        const preparedDbRows: Record<string, any>[] = [];
        const allValidationIssues: NumericValidationIssue[] = [];
        const styleByConflictKey: Record<string, ImportedRowStyleData> = {};
        const orderByDaily: Record<string, string[]> = {};
        const seenOrderCodesByDaily: Record<string, Set<string>> = {};
        const generatedTempKeys: Array<{ daily: string; tempCode: string }> = [];

        for (const { row: r, rowNumber, rawIndex } of rowsWithDaily) {
          const rowDaily = r.daily.trim();
          let rowCode = (r.code || "").trim();

          // Assign temporary unique code for insert; replaced with real DB id right after upload
          if (!rowCode || usedCodesInFile.has(rowCode)) {
            if (!rowCode) hadMissingCodes = true;
            rowCode = generateShipmentCode(allKnownCodes);
            generatedCodeCount++;
            generatedTempKeys.push({ daily: rowDaily, tempCode: rowCode });
          }
          usedCodesInFile.add(rowCode);
          allKnownCodes.add(rowCode);

          const conflictKey = `${rowDaily}|||${rowCode}`;
          const extractedStyle = importedRowStyles?.get(rawIndex);
          if (extractedStyle) {
            styleByConflictKey[conflictKey] = extractedStyle;
          }
          const existingDb = existingMap.get(conflictKey);

          const rowCandidate: InvoiceRow = {
            ...r,
            daily: rowDaily,
            code: rowCode,
            employeeName: (r.employeeName || "").trim() || currentUsername || "",
          };

          const { payload: incomingDb, issues } = rowToDbWithValidation(rowCandidate, {
            includeId: false,
            rowNumber,
          });
          if (issues.length > 0) {
            allValidationIssues.push(...issues);
            continue;
          }

          if (!orderByDaily[rowDaily]) {
            orderByDaily[rowDaily] = [];
            seenOrderCodesByDaily[rowDaily] = new Set<string>();
          }
          if (!seenOrderCodesByDaily[rowDaily].has(rowCode)) {
            seenOrderCodesByDaily[rowDaily].add(rowCode);
            orderByDaily[rowDaily].push(rowCode);
          }

          if (existingDb) {
            // Existing row: NEVER overwrite a saved DB value with an empty value from the file
            const mergedDb: Record<string, any> = {};
            const allKeys = new Set([
              ...Object.keys(incomingDb),
              ...Object.keys(existingDb),
            ]);

            allKeys.forEach((key) => {
              if (key === "id" || key === "created_at" || key === "updated_at") return;
              const incomingVal = incomingDb[key];
              const existingVal = existingDb[key];

              if (key === "ارشيف") {
                mergedDb[key] =
                  existingVal === true
                    ? true
                    : typeof incomingDb[key] === "boolean"
                    ? incomingDb[key]
                    : false;
              } else if (
                existingDb["ارشيف"] === true &&
                originalRows?.[rawIndex] &&
                (key === "الشحن" || key === "عمولة المندوب")
              ) {
                const origRow = originalRows[rawIndex];
                const origFieldVal = String(
                  (key === "الشحن" ? origRow.shipping : origRow.repCommission) ?? ""
                ).trim();
                const origChangedByAutoRate =
                  origFieldVal !==
                  String((key === "الشحن" ? r.shipping : r.repCommission) ?? "").trim();
                mergedDb[key] = origChangedByAutoRate
                  ? existingVal ?? null
                  : incomingVal !== null && incomingVal !== undefined
                  ? incomingVal
                  : existingVal ?? null;
              } else if (NUMERIC_DB_COLUMNS.has(key)) {
                mergedDb[key] =
                  incomingVal !== null && incomingVal !== undefined
                    ? incomingVal
                    : existingVal ?? null;
              } else if (isEmptyDbValue(incomingVal)) {
                mergedDb[key] = existingVal ?? "";
              } else {
                mergedDb[key] = incomingVal;
              }
            });

            mergedDb["اليومية"] = rowDaily;
            mergedDb["كود الشحنة"] = rowCode;
            if (!mergedDb["حدث"]) mergedDb["حدث"] = "تحديث من ملف إكسل";

            preparedDbRows.push(mergedDb);
            updatedCount++;
          } else {
            // New row: if status is empty or "قيد", set it to "قيد التوصيل"
            const st = String(incomingDb["الحالة"] ?? "").trim();
            if (!st || st === "قيد") {
              incomingDb["الحالة"] = "قيد التوصيل";
            }
            if (!incomingDb["حدث"]) incomingDb["حدث"] = "استيراد من ملف إكسل";

            preparedDbRows.push(incomingDb);
            newCount++;
          }
        }

        if (allValidationIssues.length > 0) {
          if (cancelled) return;
          setValidationIssues(allValidationIssues);
          setErrorMsg(
            `تم إيقاف الرفع: وُجدت ${allValidationIssues.length.toLocaleString("en-US")} قيمة رقمية غير صالحة. يرجى تصحيحها في الملف أو الجدول ثم إعادة المحاولة.`
          );
          setPhase("error");
          return;
        }

        if (cancelled) return;

        setPlan({
          sourceLabel,
          dbRows: preparedDbRows,
          newCount,
          updatedCount,
          generatedCodeCount,
          skippedNoSenderCount,
          hadMissingCodes,
          targetDailies,
          styleByConflictKey,
          orderByDaily,
          generatedTempKeys,
        });
        setTotalCount(preparedDbRows.length);
        setPhase("confirm");
      } catch (err: any) {
        if (cancelled) return;
        setErrorMsg(err?.message || "تعذر تجهيز بيانات الرفع.");
        setPhase("error");
      }
    }

    preparePlan();

    return () => {
      cancelled = true;
    };
  }, [isOpen, rawRows, importedRowStyles, defaultDaily, currentUsername, sourceLabel]);

  const handleConfirmUpload = async () => {
    if (!plan || plan.dbRows.length === 0) return;

    setPhase("uploading");
    setErrorMsg("");
    setUploadedCount(0);
    setTotalCount(plan.dbRows.length);

    const result = await upsertInvoicesBatched(plan.dbRows, (done, total) => {
      setUploadedCount(done);
      setTotalCount(total);
    });

    if (result.error) {
      setUploadedCount(result.uploadedCount);
      setErrorMsg(
        `توقف الرفع عند خطأ بعد رفع ${result.uploadedCount.toLocaleString("en-US")} صف من أصل ${plan.dbRows.length.toLocaleString("en-US")}: ${result.error}`
      );
      setPhase("error");
      return;
    }

    let finalStyles = plan.styleByConflictKey;
    let finalOrder = plan.orderByDaily;

    // Replace temporary generated codes with each row's real database primary key (id)
    if (plan.generatedTempKeys.length > 0) {
      try {
        const freshMap = await fetchExistingRecordsByDailies(plan.targetDailies);
        const existingCodesByDaily = new Map<string, Set<string>>();
        freshMap.forEach((raw) => {
          const d = String(raw["اليومية"] ?? "").trim();
          const c = String(raw["كود الشحنة"] ?? "").trim();
          if (!d || !c) return;
          if (!existingCodesByDaily.has(d)) existingCodesByDaily.set(d, new Set());
          existingCodesByDaily.get(d)!.add(c);
        });

        const replacements = new Map<string, string>(); // `${daily}|||${tempCode}` -> realId
        const updates: Array<{ id: number; daily: string; tempCode: string; newCode: string }> = [];

        for (const { daily, tempCode } of plan.generatedTempKeys) {
          const raw = freshMap.get(`${daily}|||${tempCode}`);
          if (!raw || raw.id === undefined || raw.id === null) continue;
          const idNum = Number(raw.id);
          if (!Number.isFinite(idNum)) continue;
          const newCode = String(idNum);
          const dailyCodes = existingCodesByDaily.get(daily);
          if (newCode === tempCode || dailyCodes?.has(newCode)) continue;
          dailyCodes?.add(newCode);
          updates.push({ id: idNum, daily, tempCode, newCode });
        }

        const CONCURRENCY = 10;
        for (let i = 0; i < updates.length; i += CONCURRENCY) {
          const batch = updates.slice(i, i + CONCURRENCY);
          await Promise.all(
            batch.map(async (u) => {
              try {
                await updateInvoiceFields(u.id, { code: u.newCode });
                replacements.set(`${u.daily}|||${u.tempCode}`, u.newCode);
              } catch {
                // Keep temp code safely if single row update failed
              }
            })
          );
        }

        if (replacements.size > 0) {
          const remappedStyles: Record<string, ImportedRowStyleData> = {};
          Object.entries(plan.styleByConflictKey).forEach(([k, v]) => {
            const newCode = replacements.get(k);
            if (newCode) {
              const dailyPart = k.split("|||")[0];
              remappedStyles[`${dailyPart}|||${newCode}`] = v;
            } else {
              remappedStyles[k] = v;
            }
          });
          finalStyles = remappedStyles;

          const remappedOrder: Record<string, string[]> = {};
          Object.keys(plan.orderByDaily).forEach((daily) => {
            const rawCodes = plan.orderByDaily[daily];
            const codes: string[] = Array.isArray(rawCodes) ? rawCodes : [];
            remappedOrder[daily] = codes.map(
              (code) => replacements.get(`${daily}|||${code}`) || code
            );
          });
          finalOrder = remappedOrder;
        }
      } catch {
        // Upload itself already succeeded; keep temp codes if follow-up lookup failed
      }
    }

    setUploadedCount(result.uploadedCount);
    setPhase("done");
    onSuccess(
      plan.targetDailies,
      result.uploadedCount,
      finalStyles,
      finalOrder
    );
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && phase !== "uploading") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, phase, onClose]);

  if (!isOpen) return null;

  const progressPct =
    totalCount > 0 ? Math.min(100, Math.round((uploadedCount / totalCount) * 100)) : 0;

  return (
    <div
      className="fixed inset-0 bg-black/72 z-[140] flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center shrink-0">
              <UploadCloud className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                تأكيد الرفع إلى قاعدة البيانات
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {sourceLabel}
              </p>
            </div>
          </div>

          {phase !== "uploading" && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              title="إغلاق"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {phase === "preparing" && (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="font-bold">جاري مقارنة البيانات مع السجلات الحالية في قاعدة البيانات...</p>
            </div>
          )}

          {phase === "confirm" && plan && (
            <>
              {/* Stats Summary Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                  <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    شحنات جديدة
                  </div>
                  <div className="text-xl font-black font-mono tabular-nums text-emerald-800 dark:text-emerald-200 mt-0.5">
                    {plan.newCount.toLocaleString("en-US")}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60">
                  <div className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    شحنات محدّثة (دمج آمن)
                  </div>
                  <div className="text-xl font-black font-mono tabular-nums text-blue-800 dark:text-blue-200 mt-0.5">
                    {plan.updatedCount.toLocaleString("en-US")}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-1.5 text-[11.5px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400 font-semibold flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
                    اليوميات المستهدفة:
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white truncate max-w-[230px]">
                    {plan.targetDailies.join("، ")}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    أكواد مولّدة تلقائياً:
                  </span>
                  <span className="font-mono font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                    {plan.generatedCodeCount.toLocaleString("en-US")}
                  </span>
                </div>
                {plan.skippedNoSenderCount > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-400 font-semibold">
                      صفوف مستبعدة (بدون الراسل):
                    </span>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                      {plan.skippedNoSenderCount.toLocaleString("en-US")}
                    </span>
                  </div>
                )}
              </div>

              {/* Mandatory Warning about uploading files without codes twice */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/70 flex items-start gap-2.5 text-amber-900 dark:text-amber-200 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-[11.5px] font-bold">
                  تنبيه مهم: رفع ملف بدون أكواد مرتين سيؤدي إلى تكرار الشحنات لأن كل صف بدون كود يحصل على كود جديد تلقائياً ({plan.generatedCodeCount > 0 ? "تم توليد أكواد في هذا الملف" : "ينطبق على الملفات الخالية من الأكواد"}).
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                سيتم الرفع على دفعات من {UPSERT_BATCH_SIZE} صف باستخدام مفتاح (اليومية، كود الشحنة) مع الحفاظ على القيم المحفوظة مسبقاً عند وجود خلايا فارغة في الملف. الصفوف الجديدة ذات الحالة الفارغة أو «قيد» ستُضبط إلى «قيد التوصيل».
              </p>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleConfirmUpload}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>
                    تأكيد ورفع {plan.dbRows.length.toLocaleString("en-US")} شحنة
                  </span>
                </button>
              </div>
            </>
          )}

          {phase === "uploading" && (
            <div className="py-6 space-y-4">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-800 dark:text-slate-100">
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
                  <span>جاري رفع الدفعات إلى قاعدة البيانات...</span>
                </span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  {progressPct}%
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-200 rounded-full"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <p className="text-center text-[11.5px] font-bold text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                تم رفع {uploadedCount.toLocaleString("en-US")} من {totalCount.toLocaleString("en-US")} شحنة
              </p>
            </div>
          )}

          {phase === "error" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 leading-relaxed font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>

              {validationIssues.length > 0 && (
                <div className="border border-rose-200 dark:border-rose-900/60 rounded-xl overflow-hidden">
                  <div className="px-3 py-2 bg-rose-100/70 dark:bg-rose-950/60 text-[11px] font-extrabold text-rose-900 dark:text-rose-200 flex items-center justify-between">
                    <span>تفاصيل القيم الرقمية غير الصالحة</span>
                    <span className="font-mono tabular-nums">
                      {validationIssues.length.toLocaleString("en-US")} خطأ
                    </span>
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-rose-100 dark:divide-rose-900/40 bg-white dark:bg-slate-900">
                    {validationIssues.map((issue, i) => (
                      <div
                        key={`${issue.rowNumber}-${issue.columnLabel}-${i}`}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-[11.5px]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200 font-mono font-extrabold tabular-nums shrink-0">
                            صف {issue.rowNumber}
                          </span>
                          <span className="font-bold text-slate-700 dark:text-slate-200 shrink-0">
                            {issue.columnLabel}
                          </span>
                        </div>
                        <span
                          className="font-mono font-bold text-rose-600 dark:text-rose-400 truncate max-w-[180px]"
                          title={issue.rawValue}
                        >
                          «{issue.rawValue}»
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-xs font-extrabold cursor-pointer hover:opacity-90"
                >
                  حسناً
                </button>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="py-5 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  تم الرفع بنجاح
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-bold">
                  تم رفع {uploadedCount.toLocaleString("en-US")} شحنة إلى قاعدة البيانات وإعادة تحميل اليومية.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
