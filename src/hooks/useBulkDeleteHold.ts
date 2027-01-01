import type React from "react";
import type { InvoiceRow, ActionHistoryEntry } from "../types";
import {
  BULK_UPDATE_BATCH_SIZE,
  DELETE_BATCH_SIZE,
  updateInvoicesBatchVerified,
  deleteInvoicesByIdsVerified,
  fetchDailySummaries,
  fetchRawInvoicesByIds,
  updateInvoiceFields,
  verifyInvoicesStillExist,
} from "../utils/invoicesApi";
import { verifyCurrentUserPassword } from "../utils/supabaseClient";
import { buildSearchIndex, resolveAdjustedPrice } from "../utils/helpers";

// معالجات التعليق والنسخ والحذف الجماعي الموثّق.
// نُقلت حرفيًا من App.tsx بدون أي تغيير في السلوك.
export interface UseBulkDeleteHoldParams {
  selectedRowIds: any;
  setOpenColorPicker: any;
  setHoldReasonInput: any;
  setHoldReasonError: any;
  setIsSubmittingHold: any;
  setIsHoldModalOpen: any;
  holdReasonInput: any;
  invoices: any;
  supervisorNameRef: any;
  buildHistoryEntry: any;
  getColumnDisplayLabel: any;
  setInvoices: any;
  showToast: any;
  setModifiedCells: any;
  setHistory: any;
  setSelectedRowIds: any;
  filteredInvoices: any;
  colConfigs: any;
  canDeleteShipments: any;
  setDeletePassword: any;
  setDeletePasswordError: any;
  setShowDeletePassword: any;
  setIsDeleteConfirmOpen: any;
  setDeleteProgress: any;
  rowStyles: any;
  setRowStyles: any;
  activeCell: any;
  setActiveCell: any;
  setDailySummaries: any;
  deletePassword: any;
  setIsVerifyingDeletePassword: any;
  runWithSupervisor: any;
  dailyMode: any;
  setIsArchiveConfirmOpen: any;
}

export function useBulkDeleteHold({
  selectedRowIds,
  setOpenColorPicker,
  setHoldReasonInput,
  setHoldReasonError,
  setIsSubmittingHold,
  setIsHoldModalOpen,
  holdReasonInput,
  invoices,
  supervisorNameRef,
  buildHistoryEntry,
  getColumnDisplayLabel,
  setInvoices,
  showToast,
  setModifiedCells,
  setHistory,
  setSelectedRowIds,
  filteredInvoices,
  colConfigs,
  canDeleteShipments,
  setDeletePassword,
  setDeletePasswordError,
  setShowDeletePassword,
  setIsDeleteConfirmOpen,
  setDeleteProgress,
  rowStyles,
  setRowStyles,
  activeCell,
  setActiveCell,
  setDailySummaries,
  deletePassword,
  setIsVerifyingDeletePassword,
  runWithSupervisor,
  dailyMode,
  setIsArchiveConfirmOpen,
}: UseBulkDeleteHoldParams) {
  const handleBulkHold = () => {
    if (selectedRowIds.size === 0) return;
    setOpenColorPicker(null);
    setHoldReasonInput("");
    setHoldReasonError("");
    setIsSubmittingHold(false);
    setIsHoldModalOpen(true);
  };

  const handleConfirmBulkHold = async (e: React.FormEvent) => {
    e.preventDefault();
    const reason = holdReasonInput.trim();
    if (!reason) {
      setHoldReasonError("يرجى كتابة سبب التعليق قبل التأكيد.");
      return;
    }
    if (selectedRowIds.size === 0) {
      setIsHoldModalOpen(false);
      return;
    }

    const targetIds = new Set<number>(Array.from(selectedRowIds) as number[]);
    const eventLabel = `تعليق: ${reason}`;
    const pendingItems: Array<{
      original: InvoiceRow;
      updated: InvoiceRow;
      patch: Partial<InvoiceRow>;
      mods: Record<string, string>;
      entries: ActionHistoryEntry[];
    }> = [];

    invoices.forEach((r) => {
      if (!targetIds.has(r._id)) return;
      const oldStatus = String(r.status || "");
      const prevAdjusted = String(r.adjustedPrice || "");
      const prevReason = String(r.statusReason || "");

      const resolved = resolveAdjustedPrice(
        oldStatus,
        "معلق",
        String(r.amount || ""),
        prevAdjusted,
        undefined,
        prevReason
      );

      const updated: InvoiceRow = {
        ...r,
        status: "معلق",
        statusReason: reason,
        adjustedPrice: resolved.adjustedPrice,
        employeeName: supervisorNameRef.current,
        event: eventLabel,
      };
      updated._search = buildSearchIndex(updated);

      const patch: Partial<InvoiceRow> = {
        status: "معلق",
        statusReason: reason,
        employeeName: supervisorNameRef.current,
        event: eventLabel,
      };

      const mods: Record<string, string> = {};
      const entries: ActionHistoryEntry[] = [];

      if (oldStatus !== "معلق") {
        mods[`${r._id}_status`] = oldStatus;
        entries.push(
          buildHistoryEntry({
            actionType: "cell_edit",
            row: r,
            id: r._id,
            col: "status",
            colLabel: getColumnDisplayLabel("status"),
            oldVal: oldStatus,
            newVal: "معلق",
            eventLabel,
          })
        );
      }

      if (prevReason !== reason) {
        mods[`${r._id}_statusReason`] = prevReason;
        entries.push(
          buildHistoryEntry({
            actionType: "cell_edit",
            row: r,
            id: r._id,
            col: "statusReason",
            colLabel: getColumnDisplayLabel("statusReason"),
            oldVal: prevReason,
            newVal: reason,
            eventLabel,
          })
        );
      }

      if (resolved.adjustedPrice !== prevAdjusted) {
        mods[`${r._id}_adjustedPrice`] = prevAdjusted;
        patch.adjustedPrice = resolved.adjustedPrice;
        entries.push(
          buildHistoryEntry({
            actionType: "cell_edit",
            row: r,
            id: r._id,
            col: "adjustedPrice",
            colLabel: getColumnDisplayLabel("adjustedPrice"),
            oldVal: prevAdjusted,
            newVal: resolved.adjustedPrice,
            eventLabel,
          })
        );
      }

      pendingItems.push({ original: r, updated, patch, mods, entries });
    });

    if (pendingItems.length === 0) {
      setIsHoldModalOpen(false);
      return;
    }

    setIsSubmittingHold(true);
    setHoldReasonError("");

    const updatedMap = new Map(pendingItems.map((i) => [i.updated._id, i.updated]));
    setInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));

    const failedIds = new Set<number>();
    const origMap = new Map(pendingItems.map((i) => [i.original._id, i.original]));
    const okEntries: ActionHistoryEntry[] = [];
    const okMods: Record<string, string> = {};
    let okCount = 0;
    let firstErr = "";

    for (const item of pendingItems) {
      try {
        await updateInvoiceFields(item.original._id, item.patch);
        okEntries.push(...item.entries);
        Object.assign(okMods, item.mods);
        okCount += 1;
      } catch (err: any) {
        failedIds.add(item.original._id);
        if (!firstErr) firstErr = err?.message || String(err);
      }
    }

    if (failedIds.size > 0) {
      setInvoices((prev) =>
        prev.map((r) => (failedIds.has(r._id) ? origMap.get(r._id) || r : r))
      );
      showToast(
        `فشل حفظ تعليق ${failedIds.size} شحنة في القاعدة (تم التراجع): ${firstErr}`
      );
    }

    if (Object.keys(okMods).length > 0) {
      setModifiedCells((prevMod) => {
        const copy = { ...prevMod };
        Object.entries(okMods).forEach(([k, v]) => {
          if (!(k in copy)) copy[k] = v;
        });
        return copy;
      });
    }

    if (okEntries.length > 0) {
      setHistory((prev) => [...prev, ...okEntries]);
    }

    setIsSubmittingHold(false);
    setIsHoldModalOpen(false);
    setHoldReasonInput("");
    if (okCount > 0) {
      setSelectedRowIds(new Set());
      showToast(`تم تعليق ${okCount} شحنة وتسجيل السبب في سجل التغييرات`);
    }
  };

  const handleCopySelectedShipments = async () => {
    if (selectedRowIds.size === 0) return;
    const selectedRows = filteredInvoices.filter((r) => selectedRowIds.has(r._id));
    if (selectedRows.length === 0) {
      showToast("لا توجد شحنات محددة ظاهرة للنسخ.");
      return;
    }

    const visibleCols = colConfigs.filter((c) => c.visible && c.key !== "quickRep");
    const copyCols =
      visibleCols.length > 0
        ? visibleCols
        : colConfigs.filter((c) => c.key !== "quickRep");

    const sanitizeCell = (val: unknown) =>
      String(val ?? "").replace(/[\r\n\t]+/g, " ").trim();

    const headerLine = copyCols.map((c) => sanitizeCell(c.label || c.key)).join("\t");
    const dataLines = selectedRows.map((row) =>
      copyCols.map((col) => sanitizeCell((row as any)[col.key])).join("\t")
    );
    const tsvText = [headerLine, ...dataLines].join("\n");

    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(tsvText);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement("textarea");
        ta.value = tsvText;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        ta.style.pointerEvents = "none";
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      showToast(
        `تم نسخ ${selectedRows.length.toLocaleString("en-US")} ${
          selectedRows.length === 1 ? "شحنة محددة" : "شحنات محددة"
        }`
      );
    } else {
      showToast("تعذر النسخ إلى الحافظة.");
    }
  };

  const handleBulkDelete = () => {
    if (selectedRowIds.size === 0) return;
    if (!canDeleteShipments) {
      showToast("صلاحية المشرف تقتصر على التعليق فقط ولا يُسمح بالحذف.");
      return;
    }
    setOpenColorPicker(null);
    setDeletePassword("");
    setDeletePasswordError("");
    setShowDeletePassword(false);
    setIsDeleteConfirmOpen(true);
  };

  const runVerifiedBulkDelete = (rowsToDelete: InvoiceRow[]) => {
    if (rowsToDelete.length === 0) return;

    const allIds = rowsToDelete.map((r) => r._id);
    const total = rowsToDelete.length;

    setDeleteProgress({
      isOpen: true,
      phase: "fetching",
      total,
      processed: 0,
      deletedCount: 0,
      failedCount: 0,
      statusText: "جاري تحضير النسخة الاحتياطية من قاعدة البيانات قبل الحذف...",
      errors: [],
      remainingRows: rowsToDelete,
    });

    (async () => {
      const errors: string[] = [];
      const addUniqueError = (msg: string) => {
        const clean = msg.trim();
        if (clean && !errors.includes(clean)) {
          errors.push(clean);
        }
      };

      const rawBackupMap = new Map<number, Record<string, any>>();
      const idsReadyToDelete: number[] = [];
      let fetchFailedCount = 0;

      // Phase 1: Batch fetch full raw records for safe Undo backup
      for (let i = 0; i < allIds.length; i += DELETE_BATCH_SIZE) {
        const chunk = allIds.slice(i, i + DELETE_BATCH_SIZE);
        try {
          const chunkMap = await fetchRawInvoicesByIds(chunk);
          chunkMap.forEach((raw, id) => rawBackupMap.set(id, raw));
          idsReadyToDelete.push(...chunk);
        } catch (err: any) {
          fetchFailedCount += chunk.length;
          addUniqueError(
            err?.message || "تعذر قراءة دفعة من البيانات من قاعدة البيانات قبل الحذف."
          );
        }

        const processed = Math.min(total, i + chunk.length);
        setDeleteProgress((prev) => ({
          ...prev,
          phase: "fetching",
          processed,
          failedCount: fetchFailedCount,
          statusText: `جاري تجهيز البيانات الاحتياطية: ${processed.toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
          errors: [...errors],
        }));
      }

      // Phase 2: Batch delete in Supabase using .select("id") to detect RLS/silent failures
      const confirmedDeletedByBatch = new Set<number>();
      let processedDelete = 0;

      if (idsReadyToDelete.length > 0) {
        setDeleteProgress((prev) => ({
          ...prev,
          phase: "deleting",
          processed: 0,
          statusText: "جاري تنفيذ الحذف على دفعات داخل قاعدة البيانات...",
        }));

        for (let i = 0; i < idsReadyToDelete.length; i += DELETE_BATCH_SIZE) {
          const chunk = idsReadyToDelete.slice(i, i + DELETE_BATCH_SIZE);
          try {
            const deletedIds = await deleteInvoicesByIdsVerified(chunk);
            deletedIds.forEach((id) => confirmedDeletedByBatch.add(id));
          } catch (err: any) {
            addUniqueError(
              `خطأ أثناء حذف دفعة من قاعدة البيانات: ${err?.message || String(err)}`
            );
          }

          processedDelete = Math.min(idsReadyToDelete.length, i + chunk.length);
          setDeleteProgress((prev) => ({
            ...prev,
            phase: "deleting",
            processed: processedDelete,
            deletedCount: confirmedDeletedByBatch.size,
            statusText: `جاري الحذف من القاعدة: ${processedDelete.toLocaleString("en-US")} / ${idsReadyToDelete.length.toLocaleString("en-US")}`,
            errors: [...errors],
          }));
        }
      }

      // Phase 3: Final direct DB verification so NO row is removed from UI unless truly gone
      setDeleteProgress((prev) => ({
        ...prev,
        phase: "verifying",
        statusText: "جاري التحقق النهائي من قاعدة البيانات للتأكد من اختفاء السجلات...",
      }));

      let verifiedDeletedIds = new Set<number>();
      let verificationSucceeded = false;

      try {
        const stillExistingList = await verifyInvoicesStillExist(allIds);
        const stillExistingSet = new Set<number>(stillExistingList);
        verificationSucceeded = true;

        for (const id of allIds) {
          if (!stillExistingSet.has(id)) {
            verifiedDeletedIds.add(id);
          }
        }

        if (stillExistingSet.size > 0) {
          const silentRlsBlocked =
            stillExistingSet.size > 0 && errors.length === 0;
          if (silentRlsBlocked) {
            addUniqueError(
              `لا تزال ${stillExistingSet.size.toLocaleString("en-US")} شحنة موجودة في قاعدة البيانات. قد تكون صلاحيات الحذف (RLS) تمنع حذفها أو تعذر إتمام العملية.`
            );
          } else {
            addUniqueError(
              `لا تزال ${stillExistingSet.size.toLocaleString("en-US")} شحنة موجودة في قاعدة البيانات بعد التحقق النهائي.`
            );
          }
        }
      } catch (err: any) {
        verificationSucceeded = false;
        addUniqueError(
          err?.message || "تعذر الاتصال بقاعدة البيانات للتحقق من إتمام الحذف."
        );
      }

      // Remove from table ONLY the IDs verified absent from Supabase
      const remainingRows = verificationSucceeded
        ? rowsToDelete.filter((r) => !verifiedDeletedIds.has(r._id))
        : rowsToDelete;

      if (verifiedDeletedIds.size > 0) {
        const deletedEntries: ActionHistoryEntry[] = rowsToDelete
          .filter((r) => verifiedDeletedIds.has(r._id))
          .map((row) =>
            buildHistoryEntry({
              actionType: "delete",
              row,
              id: row._id,
              col: "row",
              colLabel: "حذف شحنة",
              oldVal: row.code || row.customerName || "",
              newVal: "محذوفة",
              eventLabel: "حذف مؤكد من قاعدة البيانات",
              deletedRow: { ...row },
              deletedRawDbRow: rawBackupMap.get(row._id),
              deletedRowStyle: rowStyles[row._id]
                ? { ...rowStyles[row._id] }
                : undefined,
            })
          );

        setInvoices((prev) =>
          prev.filter((r) => !verifiedDeletedIds.has(r._id))
        );
        setSelectedRowIds((prev) => {
          const next = new Set(prev);
          verifiedDeletedIds.forEach((id) => next.delete(id));
          return next;
        });
        setRowStyles((prev) => {
          const next = { ...prev };
          verifiedDeletedIds.forEach((id) => {
            delete next[id];
          });
          return next;
        });
        setHistory((prev) => [...prev, ...deletedEntries]);

        if (activeCell && verifiedDeletedIds.has(activeCell.rowId)) {
          setActiveCell(null);
        }

        // Refresh daily counts from Supabase so header counts match the database immediately
        try {
          const freshSummaries = await fetchDailySummaries();
          setDailySummaries(freshSummaries);
        } catch {
          // Non-blocking summary refresh
        }
      }

      const hasErrors = !verificationSucceeded || remainingRows.length > 0 || errors.length > 0;

      if (!hasErrors) {
        setDeleteProgress({
          isOpen: true,
          phase: "success",
          total,
          processed: total,
          deletedCount: verifiedDeletedIds.size,
          failedCount: 0,
          statusText: "تم التحقق الكامل من قاعدة البيانات: حُذفت جميع الشحنات بأمان.",
          errors: [],
          remainingRows: [],
        });
      } else {
        setDeleteProgress({
          isOpen: true,
          phase: "error",
          total,
          processed: total,
          deletedCount: verifiedDeletedIds.size,
          failedCount: remainingRows.length,
          statusText: "اكتمل الفحص مع وجود أخطاء أو شحنات لم تُحذف بعد.",
          errors,
          remainingRows,
        });
      }
    })();
  };

  const executeBulkDelete = async () => {
    if (!canDeleteShipments) {
      setIsDeleteConfirmOpen(false);
      showToast("المدير فقط يمكنه حذف الشحنات.");
      return;
    }
    if (selectedRowIds.size === 0) {
      setIsDeleteConfirmOpen(false);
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
        err?.message || "كلمة المرور غير صحيحة. لم يتم تنفيذ الحذف."
      );
      setIsVerifyingDeletePassword(false);
      return;
    } finally {
      setIsVerifyingDeletePassword(false);
    }

    const idsToDelete = new Set<number>(Array.from(selectedRowIds) as number[]);
    const rowsToDelete = invoices.filter((r) => idsToDelete.has(r._id));
    setDeletePassword("");
    setDeletePasswordError("");
    setShowDeletePassword(false);
    setIsDeleteConfirmOpen(false);

    runWithSupervisor(() => {
      runVerifiedBulkDelete(rowsToDelete);
    });
  };

  // ─── أرشفة / إلغاء أرشفة الشحنات المحددة (عمود "ارشيف") ───
  const handleBulkArchive = () => {
    if (selectedRowIds.size === 0) return;
    if (!canDeleteShipments) {
      showToast("الأرشفة متاحة للمدير فقط.");
      return;
    }
    setOpenColorPicker(null);
    setIsArchiveConfirmOpen(true);
  };

  const runBulkArchive = async (ids: number[], archive: boolean) => {
    const updated = new Set<number>();
    let failMessage = "";
    showToast(archive ? "جاري أرشفة الشحنات..." : "جاري إلغاء الأرشفة...");

    for (let i = 0; i < ids.length; i += BULK_UPDATE_BATCH_SIZE) {
      const chunk = ids.slice(i, i + BULK_UPDATE_BATCH_SIZE);
      try {
        const ok = await updateInvoicesBatchVerified(chunk, { "ارشيف": archive });
        ok.forEach((id) => updated.add(id));
      } catch (err: any) {
        failMessage = err?.message || "تعذر الاتصال بقاعدة البيانات.";
        break;
      }
    }

    if (updated.size > 0) {
      // الصفوف التي تغيّر وضعها تخرج من العرض الحالي (نشطة ⇄ مؤرشفة)
      setInvoices((prev: InvoiceRow[]) => prev.filter((r) => !updated.has(r._id)));
      setSelectedRowIds((prev: Set<number>) => {
        const next = new Set(prev);
        updated.forEach((id) => next.delete(id));
        return next;
      });
      try {
        const freshSummaries = await fetchDailySummaries();
        setDailySummaries(freshSummaries);
      } catch {
        // تحديث عدادات اليوميات غير حاسم
      }
    }

    const failed = ids.length - updated.size;
    const n = updated.size.toLocaleString("en-US");
    if (failed === 0) {
      showToast(archive ? `تمت أرشفة ${n} شحنة.` : `تم إلغاء أرشفة ${n} شحنة.`);
    } else {
      showToast(
        `تم تنفيذ ${n} شحنة وتعذر ${failed.toLocaleString("en-US")}${failMessage ? `: ${failMessage}` : " (لا توجد صلاحية أو لم تعد موجودة)."}`
      );
    }
  };

  const executeBulkArchive = async () => {
    if (!canDeleteShipments) {
      setIsArchiveConfirmOpen(false);
      showToast("الأرشفة متاحة للمدير فقط.");
      return;
    }
    const ids = Array.from(selectedRowIds) as number[];
    setIsArchiveConfirmOpen(false);
    if (ids.length === 0) return;
    const archive = dailyMode !== "archived";
    runWithSupervisor(() => {
      runBulkArchive(ids, archive);
    });
  };

  return {
    handleBulkArchive,
    executeBulkArchive,
    handleBulkHold,
    handleConfirmBulkHold,
    handleCopySelectedShipments,
    handleBulkDelete,
    runVerifiedBulkDelete,
    executeBulkDelete,
  };
}
