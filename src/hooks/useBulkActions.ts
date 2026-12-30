import type { InvoiceRow, ActionHistoryEntry } from "../types";
import type { BulkChangePreviewItem } from "../components/dialogs/BulkConfirmModal";
import type { BulkUpdateProgressItem } from "../components/dialogs/BulkUpdateProgressModal";
import {
  BULK_UPDATE_BATCH_SIZE,
  fetchDailySummaries,
  updateInvoicesBatchVerified,
  verifyInvoicesUpdatedInDb,
} from "../utils/invoicesApi";
import { NUMERIC_DB_COLUMNS, ROW_TO_DB_COLUMNS, parseNumericValue, rowToDb } from "../utils/invoiceMapper";
import { buildSearchIndex, resolveAdjustedPrice } from "../utils/helpers";

// معالجات التحديث الجماعي (تعيين مندوب/حالة، معاينة التأكيد، التنفيذ الموثّق).
// نُقلت حرفيًا من App.tsx بدون أي تغيير في السلوك.
export interface UseBulkActionsParams {
  quickRepName: any;
  selectedRowIds: any;
  runWithSupervisor: any;
  setInvoices: any;
  setModifiedCells: any;
  supervisorNameRef: any;
  setSelectedRowIds: any;
  getColumnDisplayLabel: any;
  invoices: any;
  showToast: any;
  qrModalSelectedIds: any;
  bulkModalSelectedIds: any;
  bulkSourceInvoices: any;
  qrSourceInvoices: any;
  setPendingPriceInput: any;
  buildPricePromptItems: any;
  setPendingBulkConfirm: any;
  setBulkUpdateProgress: any;
  isBulkSameScopeAsMain: any;
  setBulkLoadedInvoices: any;
  isQrSameScopeAsMain: any;
  setQrLoadedInvoices: any;
  setQrScannedRows: any;
  setHistory: any;
  setDailySummaries: any;
  setBulkRepName: any;
  setBulkStatusName: any;
  setBulkCustomCol: any;
  setBulkCustomVal: any;
  setQrModalSelectedIds: any;
  setQrModalSelectedRepInput: any;
  setQrModalSelectedStatusInput: any;
  setQrModalCustomCol: any;
  setQrModalCustomVal: any;
  setBulkModalSelectedIds: any;
  setBulkModalSelectedRepInput: any;
  setBulkModalSelectedStatusInput: any;
  setBulkModalCustomCol: any;
  setBulkModalCustomVal: any;
  pendingBulkConfirm: any;
  buildHistoryEntry: any;
  bulkUpdateMatchedInvoices: any;
}

export function useBulkActions({
  quickRepName,
  selectedRowIds,
  runWithSupervisor,
  setInvoices,
  setModifiedCells,
  supervisorNameRef,
  setSelectedRowIds,
  getColumnDisplayLabel,
  invoices,
  showToast,
  qrModalSelectedIds,
  bulkModalSelectedIds,
  bulkSourceInvoices,
  qrSourceInvoices,
  setPendingPriceInput,
  buildPricePromptItems,
  setPendingBulkConfirm,
  setBulkUpdateProgress,
  isBulkSameScopeAsMain,
  setBulkLoadedInvoices,
  isQrSameScopeAsMain,
  setQrLoadedInvoices,
  setQrScannedRows,
  setHistory,
  setDailySummaries,
  setBulkRepName,
  setBulkStatusName,
  setBulkCustomCol,
  setBulkCustomVal,
  setQrModalSelectedIds,
  setQrModalSelectedRepInput,
  setQrModalSelectedStatusInput,
  setQrModalCustomCol,
  setQrModalCustomVal,
  setBulkModalSelectedIds,
  setBulkModalSelectedRepInput,
  setBulkModalSelectedStatusInput,
  setBulkModalCustomCol,
  setBulkModalCustomVal,
  pendingBulkConfirm,
  buildHistoryEntry,
  bulkUpdateMatchedInvoices,
}: UseBulkActionsParams) {
  const handleBulkRepAssign = () => {
    if (!quickRepName.trim()) {
      alert("برجاء كتابة اسم المندوب في مربع التوزيع");
      return;
    }
    if (selectedRowIds.size === 0) {
      alert("برجاء تحديد الفواتير المراد تعديلها");
      return;
    }

    runWithSupervisor(() => {
      setInvoices((prev) =>
        prev.map((r) => {
          if (selectedRowIds.has(r._id)) {
            const modKey = `${r._id}_rep`;
            setModifiedCells((prevMod) => ({
              ...prevMod,
              [modKey]: prevMod[modKey] || r.rep
            }));
            const updated = {
              ...r,
              rep: quickRepName,
              employeeName: supervisorNameRef.current,
              event: "تعديل مندوب جماعي"
            };
            updated._search = buildSearchIndex(updated);
            return updated;
          }
          return r;
        })
      );
      setSelectedRowIds(new Set());
      alert(`تم بنجاح تعيين المندوب لـ ${selectedRowIds.size} شحنة.`);
    });
  };

  const buildBulkPreviewItems = (
    repName: string,
    statusName: string,
    targetIds: Set<number>,
    priceMap?: Record<number, string>,
    sourceRows?: InvoiceRow[],
    customCol?: string,
    customVal?: string
  ): BulkChangePreviewItem[] => {
    const items: BulkChangePreviewItem[] = [];
    const adjustedLabel = getColumnDisplayLabel("adjustedPrice");
    const rows = sourceRows || invoices;
    const cleanCustomCol = (customCol || "").trim();
    const cleanCustomVal = (customVal || "").trim();

    rows.forEach((r) => {
      if (!targetIds.has(r._id)) return;
      const changes: BulkChangePreviewItem["changes"] = [];
      let statusChangedAdjusted = false;
      let statusChangedReason = false;

      if (repName) {
        const oldRep = (r.rep || "").trim();
        if (oldRep !== repName) {
          changes.push({ field: "المندوب", before: oldRep, after: repName });
        }
      }

      if (statusName) {
        const oldStatus = (r.status || "").trim();
        const prevAdjusted = String(r.adjustedPrice || "");
        const prevReason = String(r.statusReason || "");
        const resolved = resolveAdjustedPrice(
          oldStatus,
          statusName,
          String(r.amount || ""),
          prevAdjusted,
          priceMap?.[r._id],
          prevReason
        );

        if (oldStatus !== statusName) {
          changes.push({ field: "الحالة", before: oldStatus, after: statusName });
        }
        if (resolved.adjustedPrice !== prevAdjusted) {
          statusChangedAdjusted = true;
          changes.push({
            field: adjustedLabel,
            before: prevAdjusted,
            after: resolved.adjustedPrice,
          });
        }
        if (resolved.statusReason !== prevReason) {
          statusChangedReason = true;
          changes.push({
            field: "سبب الحالة",
            before: prevReason,
            after: resolved.statusReason,
          });
        }
      }

      if (cleanCustomCol && cleanCustomVal) {
        const alreadyHandled =
          (cleanCustomCol === "rep" && Boolean(repName)) ||
          (cleanCustomCol === "status" && Boolean(statusName)) ||
          (cleanCustomCol === "adjustedPrice" && statusChangedAdjusted) ||
          (cleanCustomCol === "statusReason" && statusChangedReason);
        if (!alreadyHandled) {
          const oldVal = String((r as Record<string, any>)[cleanCustomCol] ?? "").trim();
          if (oldVal !== cleanCustomVal) {
            changes.push({
              field: getColumnDisplayLabel(cleanCustomCol),
              before: oldVal,
              after: cleanCustomVal,
            });
          }
        }
      }

      if (changes.length > 0) {
        items.push({
          id: r._id,
          m: String(r.m || ""),
          code: String(r.code || ""),
          customerName: String(r.customerName || "غير محدد"),
          changes,
        });
      }
    });

    return items;
  };

  const openBulkConfirmPreview = (
    target: "main" | "modal" | "qr",
    rawRepName: string,
    rawStatusName: string,
    rawCustomCol?: string,
    rawCustomVal?: string
  ) => {
    const repName = (rawRepName || "").trim();
    const statusName = (rawStatusName || "").trim();
    const customCol = (rawCustomCol || "").trim();
    const customVal = (rawCustomVal || "").trim();
    const hasCustom = customCol !== "" && customVal !== "";
    if (!repName && !statusName && !hasCustom) return;

    if (hasCustom) {
      const dbCol = ROW_TO_DB_COLUMNS[customCol];
      if (!dbCol) {
        showToast("العمود المحدد غير قابل للتعديل.");
        return;
      }
      if (NUMERIC_DB_COLUMNS.has(dbCol)) {
        const parsed = parseNumericValue(customVal);
        if (parsed.error) {
          showToast(
            `قيمة رقمية غير صالحة في عمود «${getColumnDisplayLabel(customCol)}»: "${customVal}"`
          );
          return;
        }
      }
    }

    const targetIds = new Set<number>(
      Array.from(
        target === "main"
          ? selectedRowIds
          : target === "qr"
          ? qrModalSelectedIds
          : bulkModalSelectedIds
      )
    );
    if (targetIds.size === 0) return;

    const sourceRows =
      target === "modal"
        ? bulkSourceInvoices
        : target === "qr"
        ? qrSourceInvoices
        : invoices;

    if (statusName) {
      const promptRows = sourceRows.filter((r) => {
        if (!targetIds.has(r._id)) return false;
        const oldStatus = (r.status || "").trim();
        const prevAdjusted = String(r.adjustedPrice || "").trim();
        if (oldStatus === statusName && prevAdjusted !== "") return false;
        return resolveAdjustedPrice(
          oldStatus,
          statusName,
          String(r.amount || ""),
          prevAdjusted,
          undefined,
          String(r.statusReason || "")
        ).needsPricePrompt;
      });

      if (promptRows.length > 0) {
        setPendingPriceInput({
          targetStatus: statusName,
          items: buildPricePromptItems(promptRows, statusName),
          onConfirm: (priceByRowId) => {
            const items = buildBulkPreviewItems(
              repName,
              statusName,
              targetIds,
              priceByRowId,
              sourceRows,
              hasCustom ? customCol : undefined,
              hasCustom ? customVal : undefined
            );
            setPendingBulkConfirm({
              target,
              repName,
              statusName,
              customCol: hasCustom ? customCol : undefined,
              customVal: hasCustom ? customVal : undefined,
              items,
              priceMap: priceByRowId,
            });
          },
        });
        return;
      }
    }

    const items = buildBulkPreviewItems(
      repName,
      statusName,
      targetIds,
      undefined,
      sourceRows,
      hasCustom ? customCol : undefined,
      hasCustom ? customVal : undefined
    );
    setPendingBulkConfirm({
      target,
      repName,
      statusName,
      customCol: hasCustom ? customCol : undefined,
      customVal: hasCustom ? customVal : undefined,
      items,
    });
  };

  const runVerifiedBulkUpdate = (
    itemsToUpdate: BulkUpdateProgressItem[],
    target: "main" | "modal" | "qr",
    batchSummaryLabel: string
  ) => {
    if (itemsToUpdate.length === 0) return;

    const total = itemsToUpdate.length;
    setBulkUpdateProgress({
      isOpen: true,
      phase: "preparing",
      target,
      batchSummaryLabel,
      total,
      processed: 0,
      updatedCount: 0,
      verifiedCount: 0,
      failedCount: 0,
      statusText: `جاري تجهيز وتجميع ${total.toLocaleString("en-US")} شحنة للتحديث السريع...`,
      errors: [],
      remainingItems: itemsToUpdate,
    });

    (async () => {
      const errors: string[] = [];
      const addUniqueError = (msg: string) => {
        const clean = msg.trim();
        if (!clean) return;
        if (errors.length < 40 && !errors.includes(clean)) {
          errors.push(clean);
        } else if (errors.length === 40 && !errors.includes("تم إخفاء بقية الأخطاء المتكررة.")) {
          errors.push("تم إخفاء بقية الأخطاء المتكررة.");
        }
      };

      const itemById = new Map<number, BulkUpdateProgressItem>();
      itemsToUpdate.forEach((it) => itemById.set(it.id, it));

      // Phase 1: Convert patches to DB payloads and group identical payloads into bulk batches
      const groups = new Map<
        string,
        { dbPatch: Record<string, any>; items: BulkUpdateProgressItem[] }
      >();
      const allColsToVerify = new Set<string>();
      const preparedEntries: Array<{ id: number; expectedDbPatch: Record<string, any> }> = [];
      const prepareFailedIds = new Set<number>();
      let touchesDaily = false;

      for (let i = 0; i < itemsToUpdate.length; i++) {
        const item = itemsToUpdate[i];
        try {
          const dbPatch = rowToDb(item.patch);
          const keys = Object.keys(dbPatch);
          if (keys.length === 0) {
            prepareFailedIds.add(item.id);
            continue;
          }
          keys.forEach((k) => {
            allColsToVerify.add(k);
            if (k === "اليومية") touchesDaily = true;
          });
          preparedEntries.push({ id: item.id, expectedDbPatch: dbPatch });

          const sortedSignatureObj: Record<string, any> = {};
          keys.sort().forEach((k) => {
            sortedSignatureObj[k] = dbPatch[k];
          });
          const signature = JSON.stringify(sortedSignatureObj);
          const existingGroup = groups.get(signature);
          if (existingGroup) {
            existingGroup.items.push(item);
          } else {
            groups.set(signature, { dbPatch, items: [item] });
          }
        } catch (err: any) {
          prepareFailedIds.add(item.id);
          const code = item.snapshot.code ? ` [${item.snapshot.code}]` : "";
          addUniqueError(`تعذر تجهيز الشحنة${code}: ${err?.message || String(err)}`);
        }
      }

      const groupCount = groups.size;
      setBulkUpdateProgress((prev) => ({
        ...prev,
        phase: "updating",
        processed: 0,
        failedCount: prepareFailedIds.size,
        statusText: `جاري تحديث ${preparedEntries.length.toLocaleString("en-US")} شحنة ضمن ${groupCount.toLocaleString("en-US")} دفعة سريعة...`,
        errors: [...errors],
      }));

      // Helper: execute a chunk update with automatic retry and recursive split on error
      // so one duplicate-key/constraint row never blocks the other 149 valid rows in its chunk
      const confirmedUpdatedIds = new Set<number>();
      const failedUpdateIds = new Set<number>(prepareFailedIds);
      let processedUpdateCount = prepareFailedIds.size;

      const formatRowError = (item: BulkUpdateProgressItem, err: any): string => {
        const codeLabel = item.snapshot.code ? `كود ${item.snapshot.code}` : `#${item.id}`;
        const rawCode = err?.code || "";
        const msg = err?.message || String(err);
        if (rawCode === "23505" || msg.includes("duplicate key") || msg.includes("unique")) {
          return `${codeLabel}: تعارض قيمة مكررة (اليومية + كود الشحنة موجود مسبقاً).`;
        }
        return `${codeLabel}: ${msg}`;
      };

      const runChunkWithSplit = async (
        chunkItems: BulkUpdateProgressItem[],
        dbPatch: Record<string, any>
      ): Promise<void> => {
        if (chunkItems.length === 0) return;
        const ids = chunkItems.map((it) => it.id);

        try {
          const updated = await updateInvoicesBatchVerified(ids, dbPatch);
          updated.forEach((id) => confirmedUpdatedIds.add(id));
          processedUpdateCount += chunkItems.length;
          setBulkUpdateProgress((prev) => ({
            ...prev,
            phase: "updating",
            processed: Math.min(total, processedUpdateCount),
            updatedCount: confirmedUpdatedIds.size,
            statusText: `جاري الحفظ في القاعدة: ${Math.min(total, processedUpdateCount).toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
          }));
          return;
        } catch (err: any) {
          const isUniqueOrConstraint =
            err?.code === "23505" ||
            err?.code === "23503" ||
            err?.code === "23514" ||
            err?.code === "22P02";

          // Retry transient errors once on the same chunk
          if (!isUniqueOrConstraint) {
            await new Promise((res) => window.setTimeout(res, 300));
            try {
              const updatedRetry = await updateInvoicesBatchVerified(ids, dbPatch);
              updatedRetry.forEach((id) => confirmedUpdatedIds.add(id));
              processedUpdateCount += chunkItems.length;
              setBulkUpdateProgress((prev) => ({
                ...prev,
                phase: "updating",
                processed: Math.min(total, processedUpdateCount),
                updatedCount: confirmedUpdatedIds.size,
                statusText: `جاري الحفظ في القاعدة: ${Math.min(total, processedUpdateCount).toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
              }));
              return;
            } catch {
              // Fall through to split strategy
            }
          }

          if (chunkItems.length === 1) {
            failedUpdateIds.add(chunkItems[0].id);
            processedUpdateCount += 1;
            addUniqueError(formatRowError(chunkItems[0], err));
            setBulkUpdateProgress((prev) => ({
              ...prev,
              phase: "updating",
              processed: Math.min(total, processedUpdateCount),
              updatedCount: confirmedUpdatedIds.size,
              failedCount: failedUpdateIds.size,
              statusText: `جاري الحفظ في القاعدة: ${Math.min(total, processedUpdateCount).toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
              errors: [...errors],
            }));
            return;
          }

          // Split into smaller sub-batches (e.g. 150 -> 25 -> 1)
          const subSize = chunkItems.length > 25 ? 25 : 1;
          for (let j = 0; j < chunkItems.length; j += subSize) {
            await runChunkWithSplit(chunkItems.slice(j, j + subSize), dbPatch);
          }
        }
      };

      // Phase 2: Run batched updates for every group
      for (const group of groups.values()) {
        for (let i = 0; i < group.items.length; i += BULK_UPDATE_BATCH_SIZE) {
          const chunk = group.items.slice(i, i + BULK_UPDATE_BATCH_SIZE);
          await runChunkWithSplit(chunk, group.dbPatch);
        }
      }

      // Phase 3: Directly read back ALL prepared rows from Supabase to prove every single row saved safely
      setBulkUpdateProgress((prev) => ({
        ...prev,
        phase: "verifying",
        processed: 0,
        statusText: `جاري التحقق المباشر من قاعدة البيانات (${preparedEntries.length.toLocaleString("en-US")} شحنة)...`,
      }));

      let verifiedIds = new Set<number>();
      let verificationSucceeded = false;

      if (preparedEntries.length > 0) {
        try {
          const verifyResult = await verifyInvoicesUpdatedInDb(
            preparedEntries,
            Array.from(allColsToVerify),
            (checked, verifyTotal) => {
              setBulkUpdateProgress((prev) => ({
                ...prev,
                phase: "verifying",
                processed: checked,
                verifiedCount: prev.verifiedCount,
                statusText: `جاري التحقق المباشر من القاعدة: ${checked.toLocaleString("en-US")} / ${verifyTotal.toLocaleString("en-US")}`,
              }));
            }
          );
          verifiedIds = verifyResult.verifiedIds;
          verificationSucceeded = true;

          if (verifyResult.mismatchedIds.size > 0) {
            const sample = Array.from(verifyResult.mismatchedIds)
              .slice(0, 5)
              .map((id) => itemById.get(id)?.snapshot.code || `#${id}`)
              .join("، ");
            addUniqueError(
              `لم تتطابق قيم ${verifyResult.mismatchedIds.size.toLocaleString("en-US")} شحنة في قاعدة البيانات بعد التحديث (قد تكون صلاحيات RLS تمنع تعديلها أو حدث تعارض): ${sample}`
            );
          }
          if (verifyResult.missingIds.size > 0) {
            addUniqueError(
              `تعذر العثور على ${verifyResult.missingIds.size.toLocaleString("en-US")} شحنة أثناء التحقق من قاعدة البيانات (ربما حُذفت).`
            );
          }
        } catch (err: any) {
          verificationSucceeded = false;
          // Fall back to IDs explicitly returned by .select("id") if final read failed
          verifiedIds = confirmedUpdatedIds;
          addUniqueError(
            err?.message || "تعذر إتمام التحقق النهائي من قاعدة البيانات."
          );
        }
      }

      // Commit ONLY rows verified updated in DB to local state, history, and modifiedCells
      const verifiedItems = itemsToUpdate.filter((it) => verifiedIds.has(it.id));
      const remainingItems = itemsToUpdate.filter((it) => !verifiedIds.has(it.id));

      if (verifiedItems.length > 0) {
        const updatedMap = new Map(verifiedItems.map((it) => [it.id, it.updated]));
        setInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));
        if (target === "modal" && !isBulkSameScopeAsMain) {
          setBulkLoadedInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));
        }
        if (target === "qr") {
          if (!isQrSameScopeAsMain) {
            setQrLoadedInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));
          }
          setQrScannedRows((prev) => prev.map((r) => updatedMap.get(r._id) || r));
        }

        const okModEntries: Array<{ key: string; oldVal: string }> = [];
        const okHistoryEntries: ActionHistoryEntry[] = [];
        verifiedItems.forEach((it) => {
          okModEntries.push(...it.modKeys);
          okHistoryEntries.push(...it.entries);
        });

        if (okModEntries.length > 0) {
          setModifiedCells((prevMod) => {
            const copy = { ...prevMod };
            okModEntries.forEach(({ key, oldVal }) => {
              if (!(key in copy)) copy[key] = oldVal;
            });
            return copy;
          });
        }
        if (okHistoryEntries.length > 0) {
          setHistory((prev) => [...prev, ...okHistoryEntries]);
        }

        if (touchesDaily) {
          fetchDailySummaries()
            .then((freshSummaries) => setDailySummaries(freshSummaries))
            .catch(() => {});
        }
      }

      if (remainingItems.length === 0 && verificationSucceeded) {
        if (target === "main") {
          setSelectedRowIds(new Set());
          setBulkRepName("");
          setBulkStatusName("");
          setBulkCustomCol("daily");
          setBulkCustomVal("");
        } else if (target === "qr") {
          setQrModalSelectedIds(new Set());
          setQrModalSelectedRepInput("");
          setQrModalSelectedStatusInput("");
          setQrModalCustomCol("daily");
          setQrModalCustomVal("");
        } else {
          setBulkModalSelectedIds(new Set());
          setBulkModalSelectedRepInput("");
          setBulkModalSelectedStatusInput("");
          setBulkModalCustomCol("daily");
          setBulkModalCustomVal("");
        }

        setBulkUpdateProgress({
          isOpen: true,
          phase: "success",
          target,
          batchSummaryLabel,
          total,
          processed: total,
          updatedCount: confirmedUpdatedIds.size,
          verifiedCount: verifiedItems.length,
          failedCount: 0,
          statusText: `تم تحديث والتحقق من ${verifiedItems.length.toLocaleString("en-US")} شحنة بنجاح 100%`,
          errors: [],
          remainingItems: [],
        });
        showToast(
          `تم حفظ والتحقق من تحديث ${verifiedItems.length.toLocaleString("en-US")} شحنة بأمان`
        );
      } else {
        setBulkUpdateProgress({
          isOpen: true,
          phase: "error",
          target,
          batchSummaryLabel,
          total,
          processed: total,
          updatedCount: confirmedUpdatedIds.size,
          verifiedCount: verifiedItems.length,
          failedCount: remainingItems.length,
          statusText: `تم تأكيد ${verifiedItems.length.toLocaleString("en-US")} وتبقي ${remainingItems.length.toLocaleString("en-US")} شحنة بدون تأكيد`,
          errors,
          remainingItems,
        });
        showToast(
          `تم تأكيد ${verifiedItems.length.toLocaleString("en-US")} شحنة وتبقي ${remainingItems.length.toLocaleString("en-US")} شحنة بدون تأكيد`
        );
      }
    })();
  };

  const executePendingBulkConfirm = () => {
    if (!pendingBulkConfirm) return;
    const { target, repName, statusName, customCol, customVal, items, priceMap } =
      pendingBulkConfirm;
    if (items.length === 0) {
      setPendingBulkConfirm(null);
      return;
    }

    const cleanCustomCol = (customCol || "").trim();
    const cleanCustomVal = (customVal || "").trim();
    const hasCustom = cleanCustomCol !== "" && cleanCustomVal !== "";
    const customColLabel = hasCustom ? getColumnDisplayLabel(cleanCustomCol) : "";

    const targetIds = new Set(items.map((i) => i.id));
    setPendingBulkConfirm(null);

    runWithSupervisor(async () => {
      const pendingItems: BulkUpdateProgressItem[] = [];
      const bulkEventLabel =
        target === "modal"
          ? "تعديل جماعي (أكواد)"
          : target === "qr"
          ? "مسح باركود (تحديث)"
          : "تحديث جماعي";
      const sourceRows =
        target === "modal"
          ? bulkSourceInvoices
          : target === "qr"
          ? qrSourceInvoices
          : invoices;

      const labelParts = new Set<string>();

      sourceRows.forEach((r) => {
        if (!targetIds.has(r._id)) return;

        let nextRep = r.rep;
        let nextStatus = r.status;
        let nextAdjusted = String(r.adjustedPrice || "");
        let nextReason = String(r.statusReason || "");
        let statusChangedAdjusted = false;
        let statusChangedReason = false;
        let appliedCustom = false;
        const eventParts: string[] = [];
        const modKeys: Array<{ key: string; oldVal: string }> = [];
        const patch: Partial<InvoiceRow> = {
          employeeName: supervisorNameRef.current,
        };
        const rowEntries: ActionHistoryEntry[] = [];

        if (repName && (r.rep || "").trim() !== repName) {
          modKeys.push({ key: `${r._id}_rep`, oldVal: r.rep });
          rowEntries.push(
            buildHistoryEntry({
              actionType: "bulk_update",
              row: r,
              id: r._id,
              col: "rep",
              colLabel: getColumnDisplayLabel("rep"),
              oldVal: r.rep || "",
              newVal: repName,
              eventLabel: bulkEventLabel,
            })
          );
          nextRep = repName;
          patch.rep = repName;
          eventParts.push("مندوب");
          labelParts.add("المندوب");
        }

        if (statusName) {
          const oldStatus = (r.status || "").trim();
          const prevAdjusted = String(r.adjustedPrice || "");
          const prevReason = String(r.statusReason || "");
          const resolved = resolveAdjustedPrice(
            oldStatus,
            statusName,
            String(r.amount || ""),
            prevAdjusted,
            priceMap?.[r._id],
            prevReason
          );
          nextAdjusted = resolved.adjustedPrice;
          nextReason = resolved.statusReason;

          if (oldStatus !== statusName) {
            modKeys.push({ key: `${r._id}_status`, oldVal: r.status });
            rowEntries.push(
              buildHistoryEntry({
                actionType: "bulk_update",
                row: r,
                id: r._id,
                col: "status",
                colLabel: getColumnDisplayLabel("status"),
                oldVal: r.status || "",
                newVal: statusName,
                eventLabel: bulkEventLabel,
              })
            );
            nextStatus = statusName;
            patch.status = statusName;
            eventParts.push("حالة");
            labelParts.add("الحالة");
          }
          if (nextAdjusted !== prevAdjusted) {
            statusChangedAdjusted = true;
            modKeys.push({ key: `${r._id}_adjustedPrice`, oldVal: prevAdjusted });
            rowEntries.push(
              buildHistoryEntry({
                actionType: "bulk_update",
                row: r,
                id: r._id,
                col: "adjustedPrice",
                colLabel: getColumnDisplayLabel("adjustedPrice"),
                oldVal: prevAdjusted,
                newVal: nextAdjusted,
                eventLabel: bulkEventLabel,
              })
            );
            patch.adjustedPrice = nextAdjusted;
            eventParts.push("المدفوع");
            labelParts.add("المدفوع");
          }
          if (nextReason !== prevReason) {
            statusChangedReason = true;
            modKeys.push({ key: `${r._id}_statusReason`, oldVal: prevReason });
            patch.statusReason = nextReason;
          }
        }

        if (hasCustom) {
          const alreadyHandled =
            (cleanCustomCol === "rep" && Boolean(repName)) ||
            (cleanCustomCol === "status" && Boolean(statusName)) ||
            (cleanCustomCol === "adjustedPrice" && statusChangedAdjusted) ||
            (cleanCustomCol === "statusReason" && statusChangedReason);
          if (!alreadyHandled) {
            const oldCustomRaw = String((r as Record<string, any>)[cleanCustomCol] ?? "");
            const oldCustomVal = oldCustomRaw.trim();
            if (oldCustomVal !== cleanCustomVal) {
              modKeys.push({ key: `${r._id}_${cleanCustomCol}`, oldVal: oldCustomRaw });
              rowEntries.push(
                buildHistoryEntry({
                  actionType: "bulk_update",
                  row: r,
                  id: r._id,
                  col: cleanCustomCol,
                  colLabel: customColLabel,
                  oldVal: oldCustomVal,
                  newVal: cleanCustomVal,
                  eventLabel: bulkEventLabel,
                })
              );
              (patch as Record<string, any>)[cleanCustomCol] = cleanCustomVal;
              appliedCustom = true;
              eventParts.push(customColLabel);
              labelParts.add(customColLabel);
            }
          }
        }

        if (eventParts.length === 0) return;

        patch.event =
          target === "modal"
            ? `تعديل جماعي (${eventParts.join(" و")})`
            : target === "qr"
            ? `مسح باركود (${eventParts.join(" و")})`
            : `تحديث ${eventParts.join(" و")} جماعي`;

        const updated: InvoiceRow = {
          ...r,
          rep: nextRep,
          status: nextStatus,
          adjustedPrice: nextAdjusted,
          statusReason: nextReason,
          employeeName: supervisorNameRef.current,
          event: patch.event,
        };
        if (appliedCustom) {
          (updated as Record<string, any>)[cleanCustomCol] = cleanCustomVal;
        }
        updated._search = buildSearchIndex(updated);

        pendingItems.push({
          id: r._id,
          patch,
          updated,
          snapshot: r,
          entries: rowEntries,
          modKeys,
        });
      });

      if (pendingItems.length === 0) return;

      const summaryTitle =
        labelParts.size > 0
          ? `جاري تحديث (${Array.from(labelParts).join(" + ")}) والتحقق من القاعدة`
          : "جاري التحديث والتحقق من قاعدة البيانات";

      runVerifiedBulkUpdate(pendingItems, target, summaryTitle);
    });
  };

  const applyBulkStatusDirect = (
    targetIds: Set<number>,
    status: string,
    eventLabel: string,
    clearSelection: (() => void) | null,
    doneMessage: string,
    priceMap?: Record<number, string>
  ) => {
    const cleanedNewVal = status.trim();
    const promptRows = invoices.filter((r) => {
      if (!targetIds.has(r._id)) return false;
      const oldStatus = (r.status || "").trim();
      const prevAdjusted = String(r.adjustedPrice || "").trim();
      if (oldStatus === cleanedNewVal && prevAdjusted !== "") return false;
      return resolveAdjustedPrice(
        oldStatus,
        cleanedNewVal,
        String(r.amount || ""),
        prevAdjusted,
        priceMap?.[r._id],
        String(r.statusReason || "")
      ).needsPricePrompt;
    });

    if (promptRows.length > 0) {
      setPendingPriceInput({
        targetStatus: cleanedNewVal,
        items: buildPricePromptItems(promptRows, cleanedNewVal),
        onConfirm: (enteredPrices) => {
          applyBulkStatusDirect(
            targetIds,
            cleanedNewVal,
            eventLabel,
            clearSelection,
            doneMessage,
            enteredPrices
          );
        },
      });
      return;
    }

    runWithSupervisor(() => {
      const modUpdates: Record<string, string> = {};
      setInvoices((prev) =>
        prev.map((r) => {
          if (!targetIds.has(r._id)) return r;
          const oldVal = (r.status || "").trim();
          const prevAdjusted = String(r.adjustedPrice || "");
          const prevReason = String(r.statusReason || "");
          const resolved = resolveAdjustedPrice(
            oldVal,
            cleanedNewVal,
            String(r.amount || ""),
            prevAdjusted,
            priceMap?.[r._id],
            prevReason
          );

          modUpdates[`${r._id}_status`] = r.status;
          if (resolved.adjustedPrice !== prevAdjusted) {
            modUpdates[`${r._id}_adjustedPrice`] = prevAdjusted;
          }
          if (resolved.statusReason !== prevReason) {
            modUpdates[`${r._id}_statusReason`] = prevReason;
          }

          const updated = {
            ...r,
            status,
            adjustedPrice: resolved.adjustedPrice,
            statusReason: resolved.statusReason,
            employeeName: supervisorNameRef.current,
            event: eventLabel,
          };
          updated._search = buildSearchIndex(updated);
          return updated;
        })
      );

      if (Object.keys(modUpdates).length > 0) {
        setModifiedCells((prevMod) => {
          const copy = { ...prevMod };
          Object.entries(modUpdates).forEach(([k, v]) => {
            if (!(k in copy)) copy[k] = v;
          });
          return copy;
        });
      }

      clearSelection?.();
      alert(doneMessage);
    });
  };

  const handleBulkRepAssignWithName = (repName: string) => {
    openBulkConfirmPreview("main", repName, "");
  };

  const handleBulkStatusAssign = (status: string) => {
    if (selectedRowIds.size === 0) {
      alert("برجاء تحديد فواتير أولاً");
      return;
    }
    const targetIds = new Set<number>(Array.from(selectedRowIds));
    applyBulkStatusDirect(
      targetIds,
      status,
      "تعديل حالة جماعي",
      () => setSelectedRowIds(new Set()),
      `تم بنجاح تحديث حالة ${targetIds.size} شحنة إلى "${status}".`
    );
  };

  const handleModalBulkRepAssign = (repName: string) => {
    const trimmedRepName = (repName || "").trim();
    if (!trimmedRepName) {
      alert("برجاء كتابة أو اختيار اسم المندوب أولاً من قائمة التعيين");
      return;
    }
    if (bulkUpdateMatchedInvoices.length === 0) {
      alert("لا توجد شحنات متطابقة لتعديلها");
      return;
    }

    runWithSupervisor(() => {
      const matchedIds = new Set(bulkUpdateMatchedInvoices.map((inv) => inv._id));

      setInvoices((prev) =>
        prev.map((r) => {
          if (matchedIds.has(r._id)) {
            const modKey = `${r._id}_rep`;
            setModifiedCells((prevMod) => ({
              ...prevMod,
              [modKey]: prevMod[modKey] || r.rep
            }));
            const updated = {
              ...r,
              rep: trimmedRepName,
              employeeName: supervisorNameRef.current,
              event: "تعديل مندوب جماعي (أكواد)"
            };
            updated._search = buildSearchIndex(updated);
            return updated;
          }
          return r;
        })
      );
      alert(`تم بنجاح تعيين المندوب "${trimmedRepName}" لـ ${matchedIds.size} شحنة من الشحنات المتطابقة.`);
    });
  };

  const handleModalBulkStatusAssign = (status: string) => {
    if (bulkUpdateMatchedInvoices.length === 0) {
      alert("لا توجد شحنات متطابقة لتعديلها");
      return;
    }
    const matchedIds = new Set<number>(bulkUpdateMatchedInvoices.map((inv) => inv._id));
    applyBulkStatusDirect(
      matchedIds,
      status,
      "تعديل حالة جماعي (أكواد)",
      null,
      `تم بنجاح تحديث حالة ${matchedIds.size} شحنة متطابقة إلى "${status}".`
    );
  };

  const handleModalSelectedRepAssign = (repName: string) => {
    const trimmedRepName = (repName || "").trim();
    if (!trimmedRepName) {
      alert("برجاء كتابة أو اختيار اسم المندوب أولاً من قائمة التعيين");
      return;
    }
    if (bulkModalSelectedIds.size === 0) {
      alert("برجاء اختيار بعض الشحنات من الجدول أولاً");
      return;
    }

    runWithSupervisor(() => {
      setInvoices((prev) =>
        prev.map((r) => {
          if (bulkModalSelectedIds.has(r._id)) {
            const modKey = `${r._id}_rep`;
            setModifiedCells((prevMod) => ({
              ...prevMod,
              [modKey]: prevMod[modKey] || r.rep
            }));
            const updated = {
              ...r,
              rep: trimmedRepName,
              employeeName: supervisorNameRef.current,
              event: "تعديل مندوب جماعي (تحديد شحنات)"
            };
            updated._search = buildSearchIndex(updated);
            return updated;
          }
          return r;
        })
      );
      alert(`تم بنجاح تعيين المندوب "${trimmedRepName}" لـ ${bulkModalSelectedIds.size} شحنة محددة.`);
      setBulkModalSelectedIds(new Set());
    });
  };

  const handleModalSelectedStatusAssign = (status: string) => {
    if (bulkModalSelectedIds.size === 0) {
      alert("برجاء اختيار بعض الشحنات من الجدول أولاً");
      return;
    }
    const targetIds = new Set<number>(Array.from(bulkModalSelectedIds));
    applyBulkStatusDirect(
      targetIds,
      status,
      "تعديل حالة جماعي (تحديد شحنات)",
      () => setBulkModalSelectedIds(new Set()),
      `تم بنجاح تحديث حالة ${targetIds.size} شحنة محددة إلى "${status}".`
    );
  };

  return {
    handleBulkRepAssign,
    buildBulkPreviewItems,
    openBulkConfirmPreview,
    runVerifiedBulkUpdate,
    executePendingBulkConfirm,
    applyBulkStatusDirect,
    handleBulkRepAssignWithName,
    handleBulkStatusAssign,
    handleModalBulkRepAssign,
    handleModalBulkStatusAssign,
    handleModalSelectedRepAssign,
    handleModalSelectedStatusAssign,
  };
}
