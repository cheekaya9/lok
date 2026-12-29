import type { InvoiceRow } from "../types";

export const EXCEL_ROW_ORDER_STORAGE_KEY = "lok_excel_row_order_by_daily";

export const readExcelRowOrderMap = (): Record<string, string[]> => {
  try {
    const raw = localStorage.getItem(EXCEL_ROW_ORDER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, string[]>;
  } catch {
    return {};
  }
};

export const saveExcelRowOrderForDailies = (
  incomingOrderByDaily: Record<string, string[]>,
  opts: { replaceExisting: boolean }
) => {
  try {
    const current = readExcelRowOrderMap();
    const next: Record<string, string[]> = { ...current };

    Object.entries(incomingOrderByDaily).forEach(([rawDaily, rawCodes]) => {
      const daily = rawDaily.trim();
      if (!daily || !Array.isArray(rawCodes) || rawCodes.length === 0) return;

      const cleanedIncoming: string[] = [];
      const incomingSeen = new Set<string>();
      for (const c of rawCodes) {
        const code = String(c ?? "").trim();
        if (code && !incomingSeen.has(code)) {
          incomingSeen.add(code);
          cleanedIncoming.push(code);
        }
      }
      if (cleanedIncoming.length === 0) return;

      if (opts.replaceExisting || !Array.isArray(next[daily]) || next[daily].length === 0) {
        next[daily] = cleanedIncoming;
      } else {
        const existing = next[daily];
        const existingSet = new Set(existing);
        const merged = [...existing];
        for (const code of cleanedIncoming) {
          if (!existingSet.has(code)) {
            existingSet.add(code);
            merged.push(code);
          }
        }
        next[daily] = merged;
      }
    });

    localStorage.setItem(EXCEL_ROW_ORDER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Non-fatal: ignore localStorage quota or serialization errors
  }
};

export const sortRowsByExcelOrder = (
  rows: InvoiceRow[],
  dailiesOrder?: string[]
): InvoiceRow[] => {
  if (rows.length <= 1) return rows;
  const orderMap = readExcelRowOrderMap();

  const dailyRank = new Map<string, number>();
  if (dailiesOrder && dailiesOrder.length > 0) {
    dailiesOrder.forEach((d, idx) => {
      const trimmed = d.trim();
      if (trimmed && !dailyRank.has(trimmed)) dailyRank.set(trimmed, idx);
    });
  }

  let hasAnySavedOrder = false;
  const codeRankByDaily = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const daily = (row.daily || "").trim();
    if (!daily || codeRankByDaily.has(daily)) continue;
    const savedCodes = orderMap[daily];
    if (Array.isArray(savedCodes) && savedCodes.length > 0) {
      hasAnySavedOrder = true;
      const codeMap = new Map<string, number>();
      savedCodes.forEach((c, idx) => {
        if (!codeMap.has(c)) codeMap.set(c, idx);
      });
      codeRankByDaily.set(daily, codeMap);
    } else {
      codeRankByDaily.set(daily, new Map<string, number>());
    }
  }

  if (!hasAnySavedOrder) return rows;

  const indexed = rows.map((row, originalIdx) => {
    const daily = (row.daily || "").trim();
    const code = (row.code || "").trim();
    const dRank = dailyRank.get(daily) ?? Number.MAX_SAFE_INTEGER;
    const codeMap = codeRankByDaily.get(daily);
    const cRank = codeMap?.get(code);
    return {
      row,
      originalIdx,
      dRank,
      cRank: cRank !== undefined ? cRank : Number.MAX_SAFE_INTEGER,
    };
  });

  indexed.sort((a, b) => {
    if (dailyRank.size > 1 && a.dRank !== b.dRank) return a.dRank - b.dRank;
    if (a.cRank !== b.cRank) return a.cRank - b.cRank;
    return a.originalIdx - b.originalIdx;
  });

  return indexed.map((item) => item.row);
};
