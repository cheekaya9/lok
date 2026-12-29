import { useState, useEffect, useMemo, useRef, useDeferredValue, useCallback } from "react";
import type { InvoiceRow } from "../types";
import {
  fetchInvoicesByDailies,
  isAbortError,
  type DailyArchiveMode,
  type DailySummaries,
} from "../utils/invoicesApi";
import { sortRowsByExcelOrder } from "../utils/excelRowOrder";
import { normalizeSearchDigits } from "../utils/searchDigits";
import { MIN_BULK_PHONE_DIGITS, BULK_MODAL_INITIAL_VISIBLE_ROWS } from "../constants/tableConfig";

// حالة نافذة «التحديث الجماعي»: البحث، فلاتر اليومية والمندوب، تحميل الشحنات، والتحديد داخل النافذة.
// نُقلت حرفيًا من App.tsx بدون أي تغيير في السلوك.
export interface UseBulkUpdateParams {
  invoices: InvoiceRow[];
  dailyMode: DailyArchiveMode;
  selectedDailies: string[];
  dailySummaries: DailySummaries;
  isBulkUpdateModalOpen: boolean;
}

export function useBulkUpdate({
  invoices,
  dailyMode,
  selectedDailies,
  dailySummaries,
  isBulkUpdateModalOpen,
}: UseBulkUpdateParams) {
  const [bulkUpdateMode, setBulkUpdateMode] = useState<"code" | "phone_any" | "other">("code");
  const [bulkUpdateSearchField, setBulkUpdateSearchField] = useState<string>("code");
  const [bulkUpdateInputText, setBulkUpdateInputText] = useState<string>("");
  const [bulkPhoneSearchTerms, setBulkPhoneSearchTerms] = useState<string[]>([]);
  const [bulkPhoneCurrentInput, setBulkPhoneCurrentInput] = useState<string>("");
  const deferredBulkPhoneInput = useDeferredValue(bulkPhoneCurrentInput);
  const [bulkPhoneInputHint, setBulkPhoneInputHint] = useState<string>("");
  const [bulkModalVisibleLimit, setBulkModalVisibleLimit] = useState<number>(
    BULK_MODAL_INITIAL_VISIBLE_ROWS
  );
  const bulkPhoneInputRef = useRef<HTMLInputElement | null>(null);
  const [bulkModalRepInput, setBulkModalRepInput] = useState<string>("");
  const [bulkModalSelectedIds, setBulkModalSelectedIds] = useState<Set<number>>(new Set());
  const [bulkModalSelectedRepInput, setBulkModalSelectedRepInput] = useState<string>("");
  const [bulkModalSelectedStatusInput, setBulkModalSelectedStatusInput] = useState<string>("");
  const [bulkModalCustomCol, setBulkModalCustomCol] = useState<string>("daily");
  const [bulkModalCustomVal, setBulkModalCustomVal] = useState<string>("");

  // Independent Daily (active/archived multi-select) & Rep filter states inside Bulk Update modal
  const [bulkDailyMode, setBulkDailyMode] = useState<DailyArchiveMode>("active");
  const [bulkSelectedDailies, setBulkSelectedDailies] = useState<string[]>([]);
  const [bulkLoadedInvoices, setBulkLoadedInvoices] = useState<InvoiceRow[]>([]);
  const [isBulkDailiesLoading, setIsBulkDailiesLoading] = useState<boolean>(false);
  const [bulkDailiesError, setBulkDailiesError] = useState<string>("");
  const [bulkRepFilter, setBulkRepFilter] = useState<string>("");
  const bulkLoadAbortRef = useRef<AbortController | null>(null);
  const bulkLoadSeqRef = useRef<number>(0);

  const addBulkPhoneSearchTerms = useCallback((rawText: string) => {
    const parts = rawText
      .split(/[\n,\s\t]+/)
      .map((val) => val.trim())
      .filter((val) => val.length > 0);
    if (parts.length === 0) return false;

    const validParts = parts.filter(
      (part) => normalizeSearchDigits(part).length >= MIN_BULK_PHONE_DIGITS
    );
    if (validParts.length === 0) {
      setBulkPhoneInputHint(
        `يرجى إدخال ${MIN_BULK_PHONE_DIGITS} أرقام على الأقل للبحث السريع.`
      );
      return false;
    }

    setBulkPhoneInputHint("");
    setBulkPhoneSearchTerms((prev) => {
      const seen = new Set(prev.map((p) => normalizeSearchDigits(p)));
      const next = [...prev];
      for (const part of validParts) {
        const key = normalizeSearchDigits(part);
        if (!seen.has(key)) {
          seen.add(key);
          next.push(part);
        }
      }
      return next;
    });
    return true;
  }, []);

  const clearBulkUpdateSearch = useCallback(() => {
    setBulkUpdateInputText("");
    setBulkPhoneSearchTerms([]);
    setBulkPhoneCurrentInput("");
    setBulkPhoneInputHint("");
    setBulkModalVisibleLimit(BULK_MODAL_INITIAL_VISIBLE_ROWS);
  }, []);

  const bulkUpdateActiveField =
    bulkUpdateMode === "code" ? "code" : bulkUpdateSearchField;

  // Check if Bulk Update modal's daily scope matches the main table's already-loaded scope
  const isBulkSameScopeAsMain = useMemo(() => {
    if (bulkDailyMode !== dailyMode) return false;
    if (bulkSelectedDailies.length !== selectedDailies.length) return false;
    const mainSet = new Set(selectedDailies);
    return bulkSelectedDailies.every((d) => mainSet.has(d));
  }, [bulkDailyMode, bulkSelectedDailies, dailyMode, selectedDailies]);

  // Initialize modal daily scope to active daily & rep filter to "all" whenever opened
  useEffect(() => {
    if (!isBulkUpdateModalOpen) {
      bulkLoadAbortRef.current?.abort();
      bulkLoadAbortRef.current = null;
      return;
    }
    setBulkDailyMode("active");
    setBulkRepFilter("");
    setBulkDailiesError("");
    if (dailyMode === "active" && selectedDailies.length > 0) {
      setBulkSelectedDailies([...selectedDailies]);
    } else if (dailySummaries.active.length > 0) {
      setBulkSelectedDailies([dailySummaries.active[0].daily]);
    } else {
      setBulkSelectedDailies([]);
    }
  }, [isBulkUpdateModalOpen]);

  // Load invoices when modal selects different dailies or archived mode
  useEffect(() => {
    if (!isBulkUpdateModalOpen) return;

    bulkLoadAbortRef.current?.abort();
    bulkLoadAbortRef.current = null;

    if (bulkSelectedDailies.length === 0) {
      setBulkLoadedInvoices([]);
      setIsBulkDailiesLoading(false);
      setBulkDailiesError("");
      return;
    }

    if (isBulkSameScopeAsMain) {
      setIsBulkDailiesLoading(false);
      setBulkDailiesError("");
      return;
    }

    const controller = new AbortController();
    bulkLoadAbortRef.current = controller;
    const seq = ++bulkLoadSeqRef.current;

    setIsBulkDailiesLoading(true);
    setBulkDailiesError("");

    fetchInvoicesByDailies(bulkSelectedDailies, bulkDailyMode, controller.signal)
      .then((rows) => {
        if (seq !== bulkLoadSeqRef.current || controller.signal.aborted) return;
        setBulkLoadedInvoices(sortRowsByExcelOrder(rows, bulkSelectedDailies));
      })
      .catch((err: any) => {
        if (seq !== bulkLoadSeqRef.current || controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setBulkDailiesError(err?.message || "تعذر تحميل بيانات اليوميات المحددة.");
        setBulkLoadedInvoices([]);
      })
      .finally(() => {
        if (seq === bulkLoadSeqRef.current) {
          setIsBulkDailiesLoading(false);
          bulkLoadAbortRef.current = null;
        }
      });

    return () => {
      controller.abort();
    };
  }, [isBulkUpdateModalOpen, bulkSelectedDailies, bulkDailyMode, isBulkSameScopeAsMain]);

  // Active source dataset for the Bulk Update modal
  const bulkSourceInvoices = useMemo(() => {
    if (bulkSelectedDailies.length === 0) return [];
    return isBulkSameScopeAsMain ? invoices : bulkLoadedInvoices;
  }, [bulkSelectedDailies.length, isBulkSameScopeAsMain, invoices, bulkLoadedInvoices]);

  // Available reps inside the selected modal dailies (with counts)
  const bulkAvailableReps = useMemo(() => {
    const counts = new Map<string, number>();
    let withoutRepCount = 0;
    for (let i = 0; i < bulkSourceInvoices.length; i++) {
      const repName = (bulkSourceInvoices[i].rep || "").trim();
      if (!repName) {
        withoutRepCount++;
      } else {
        counts.set(repName, (counts.get(repName) || 0) + 1);
      }
    }
    const items = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));
    return { items, withoutRepCount };
  }, [bulkSourceInvoices]);

  // Reset rep filter if the selected rep doesn't exist in newly loaded dailies
  useEffect(() => {
    if (!bulkRepFilter || bulkRepFilter === "__EMPTY__") return;
    if (isBulkDailiesLoading) return;
    const stillExists = bulkAvailableReps.items.some((item) => item.name === bulkRepFilter);
    if (!stillExists) {
      setBulkRepFilter("");
    }
  }, [bulkAvailableReps, bulkRepFilter, isBulkDailiesLoading]);

  // Pre-normalized digit index built ONLY when modal is open in phone mode & source changes
  const bulkPhoneSearchIndex = useMemo(() => {
    if (!isBulkUpdateModalOpen || bulkUpdateMode !== "phone_any") return [];
    const index: Array<{
      row: InvoiceRow;
      repTrimmed: string;
      phoneDigits: string;
      altPhoneDigits: string;
    }> = [];
    for (let i = 0; i < bulkSourceInvoices.length; i++) {
      const row = bulkSourceInvoices[i];
      const phoneDigits = normalizeSearchDigits(String(row.phone ?? ""));
      const altPhoneDigits = normalizeSearchDigits(String(row.altPhone ?? ""));
      if (phoneDigits || altPhoneDigits) {
        index.push({
          row,
          repTrimmed: (row.rep || "").trim(),
          phoneDigits,
          altPhoneDigits,
        });
      }
    }
    return index;
  }, [bulkSourceInvoices, isBulkUpdateModalOpen, bulkUpdateMode]);

  // Effective phone search digit terms (committed chips + deferred live query >= 4 digits)
  const bulkPhoneEffectiveDigitTerms = useMemo(() => {
    const unique: string[] = [];
    const seen = new Set<string>();
    const pushTerm = (raw: string) => {
      const digits = normalizeSearchDigits(raw);
      if (digits.length < MIN_BULK_PHONE_DIGITS) return;
      if (!seen.has(digits)) {
        seen.add(digits);
        unique.push(digits);
      }
    };
    for (let i = 0; i < bulkPhoneSearchTerms.length; i++) {
      pushTerm(bulkPhoneSearchTerms[i]);
    }
    if (deferredBulkPhoneInput) {
      const liveParts = deferredBulkPhoneInput.split(/[\n,\s\t]+/);
      for (let i = 0; i < liveParts.length; i++) {
        pushTerm(liveParts[i]);
      }
    }
    return unique;
  }, [bulkPhoneSearchTerms, deferredBulkPhoneInput]);

  // Pre-sorted longest-first for fast cell highlighting without sorting per row
  const bulkPhoneHighlightTerms = useMemo(() => {
    if (bulkPhoneEffectiveDigitTerms.length === 0) return [];
    return [...bulkPhoneEffectiveDigitTerms].sort((a, b) => b.length - a.length);
  }, [bulkPhoneEffectiveDigitTerms]);

  const bulkPhoneCurrentDigitsCount = useMemo(
    () => normalizeSearchDigits(bulkPhoneCurrentInput).length,
    [bulkPhoneCurrentInput]
  );

  // Split pasted keys for bulk update (preserve spaces for non-code text columns)
  const bulkUpdateParsedValues = useMemo(() => {
    if (bulkUpdateMode === "phone_any") {
      return bulkPhoneEffectiveDigitTerms;
    }
    const isSpaceDelimitedField =
      bulkUpdateActiveField === "code" ||
      bulkUpdateActiveField === "m" ||
      bulkUpdateActiveField === "phone" ||
      bulkUpdateActiveField === "altPhone";
    const splitter = isSpaceDelimitedField ? /[\n,\s\t]+/ : /[\n,\t]+/;
    const unique = new Set(
      bulkUpdateInputText
        .split(splitter)
        .map((val) => val.trim())
        .filter((val) => val.length > 0)
    );
    return Array.from(unique);
  }, [bulkUpdateMode, bulkPhoneEffectiveDigitTerms, bulkUpdateInputText, bulkUpdateActiveField]);

  // Find matched invoices for bulk update (filtered by selected dailies + rep filter + search query)
  const bulkUpdateMatchedInvoices = useMemo(() => {
    if (!isBulkUpdateModalOpen || bulkSelectedDailies.length === 0) return [];

    const hasRepFilter = bulkRepFilter !== "";
    const matchesRep = (repVal: string) => {
      if (!hasRepFilter) return true;
      const trimmed = (repVal || "").trim();
      return bulkRepFilter === "__EMPTY__" ? trimmed === "" : trimmed === bulkRepFilter;
    };

    // If user selected a specific rep with no search query, show all shipments for that rep
    if (bulkUpdateParsedValues.length === 0) {
      if (!hasRepFilter) return [];
      return bulkSourceInvoices.filter((row) => matchesRep(row.rep));
    }

    if (bulkUpdateMode === "phone_any") {
      const terms = bulkPhoneEffectiveDigitTerms;
      const termCount = terms.length;
      if (termCount === 0) {
        if (!hasRepFilter) return [];
        return bulkSourceInvoices.filter((row) => matchesRep(row.rep));
      }
      const matched: InvoiceRow[] = [];
      for (let i = 0; i < bulkPhoneSearchIndex.length; i++) {
        const entry = bulkPhoneSearchIndex[i];
        if (hasRepFilter) {
          const isMatchRep =
            bulkRepFilter === "__EMPTY__"
              ? entry.repTrimmed === ""
              : entry.repTrimmed === bulkRepFilter;
          if (!isMatchRep) continue;
        }
        const p = entry.phoneDigits;
        const ap = entry.altPhoneDigits;
        for (let j = 0; j < termCount; j++) {
          const term = terms[j];
          if ((p && p.includes(term)) || (ap && ap.includes(term))) {
            matched.push(entry.row);
            break;
          }
        }
      }
      return matched;
    }

    const lookupSet = new Set(bulkUpdateParsedValues);
    return bulkSourceInvoices.filter((row) => {
      if (!matchesRep(row.rep)) return false;
      const rawVal = (row as unknown as Record<string, unknown>)[bulkUpdateActiveField];
      const valueToCompare = String(rawVal ?? "").trim();
      return valueToCompare !== "" && lookupSet.has(valueToCompare);
    });
  }, [
    isBulkUpdateModalOpen,
    bulkSelectedDailies.length,
    bulkSourceInvoices,
    bulkRepFilter,
    bulkUpdateMode,
    bulkUpdateParsedValues,
    bulkPhoneEffectiveDigitTerms,
    bulkPhoneSearchIndex,
    bulkUpdateActiveField,
  ]);

  const bulkUpdateVisibleInvoices = useMemo(() => {
    if (bulkUpdateMatchedInvoices.length <= bulkModalVisibleLimit) {
      return bulkUpdateMatchedInvoices;
    }
    return bulkUpdateMatchedInvoices.slice(0, bulkModalVisibleLimit);
  }, [bulkUpdateMatchedInvoices, bulkModalVisibleLimit]);

  // Reset visible row cap when search query or modal filters change
  useEffect(() => {
    setBulkModalVisibleLimit(BULK_MODAL_INITIAL_VISIBLE_ROWS);
  }, [
    bulkUpdateMode,
    bulkPhoneEffectiveDigitTerms,
    bulkUpdateInputText,
    bulkRepFilter,
    bulkSelectedDailies,
    bulkDailyMode,
  ]);

  // Clear bulkModalSelectedIds and staged inputs when modal closes or matched invoices change
  useEffect(() => {
    setBulkModalSelectedIds(new Set());
    setBulkModalSelectedRepInput("");
    setBulkModalSelectedStatusInput("");
    setBulkModalCustomCol("daily");
    setBulkModalCustomVal("");
  }, [isBulkUpdateModalOpen, bulkUpdateMatchedInvoices]);

  return {
    addBulkPhoneSearchTerms,
    bulkAvailableReps,
    bulkDailiesError,
    bulkDailyMode,
    bulkModalCustomCol,
    bulkModalCustomVal,
    bulkModalSelectedIds,
    bulkModalSelectedRepInput,
    bulkModalSelectedStatusInput,
    bulkPhoneCurrentDigitsCount,
    bulkPhoneCurrentInput,
    bulkPhoneHighlightTerms,
    bulkPhoneInputHint,
    bulkPhoneInputRef,
    bulkPhoneSearchTerms,
    bulkRepFilter,
    bulkSelectedDailies,
    bulkSourceInvoices,
    bulkUpdateActiveField,
    bulkUpdateInputText,
    bulkUpdateMatchedInvoices,
    bulkUpdateMode,
    bulkUpdateParsedValues,
    bulkUpdateSearchField,
    bulkUpdateVisibleInvoices,
    clearBulkUpdateSearch,
    isBulkDailiesLoading,
    isBulkSameScopeAsMain,
    setBulkDailiesError,
    setBulkDailyMode,
    setBulkLoadedInvoices,
    setBulkModalCustomCol,
    setBulkModalCustomVal,
    setBulkModalSelectedIds,
    setBulkModalSelectedRepInput,
    setBulkModalSelectedStatusInput,
    setBulkModalVisibleLimit,
    setBulkPhoneCurrentInput,
    setBulkPhoneInputHint,
    setBulkPhoneSearchTerms,
    setBulkRepFilter,
    setBulkSelectedDailies,
    setBulkUpdateInputText,
    setBulkUpdateMode,
    setBulkUpdateSearchField,
  };
}
