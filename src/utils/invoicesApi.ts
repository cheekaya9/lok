import { InvoiceRow } from "../types";
import { supabase } from "./supabaseClient";
import { NUMERIC_DB_COLUMNS, dbToRow, rowToDb } from "./invoiceMapper";

export const ALL_DAILIES_VALUE = "__ALL__";
export const PAGE_SIZE = 1000;
export const UPSERT_BATCH_SIZE = 250;

export type DailyArchiveMode = "active" | "archived";

export interface DailySummaryItem {
  daily: string;
  count: number;
}

export interface DailySummaries {
  active: DailySummaryItem[];
  archived: DailySummaryItem[];
}

function normalizeDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

interface ParsedDailyDate {
  hasDate: boolean;
  year: number | null;
  month: number;
  day: number;
}

/**
 * Extracts a date (DD-MM, DD-MM-YYYY, or YYYY-MM-DD) from a daily name.
 * Supports both Western (0-9) and Eastern Arabic/Persian digits.
 */
function parseDailyDate(name: string): ParsedDailyDate {
  const s = normalizeDigits(name);

  // YYYY-MM-DD or YYYY/MM/DD
  const ymd = s.match(/(?:^|[^\d])(\d{4})\s*[-/]\s*(\d{1,2})\s*[-/]\s*(\d{1,2})(?:[^\d]|$)/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { hasDate: true, year, month, day };
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmy = s.match(/(?:^|[^\d])(\d{1,2})\s*[-/]\s*(\d{1,2})\s*[-/]\s*(\d{4})(?:[^\d]|$)/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { hasDate: true, year, month, day };
    }
  }

  // DD-MM or DD/MM
  const dm = s.match(/(?:^|[^\d])(\d{1,2})\s*[-/]\s*(\d{1,2})(?:[^\d]|$)/);
  if (dm) {
    const day = Number(dm[1]);
    const month = Number(dm[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { hasDate: true, year: null, month, day };
    }
  }

  return { hasDate: false, year: null, month: 0, day: 0 };
}

/**
 * Sorts dailies by extracted date (day-month) from newest to oldest;
 * dailies without a date come after dated ones.
 */
export function sortDailySummaryItems(items: DailySummaryItem[]): DailySummaryItem[] {
  return [...items].sort((a, b) => {
    const da = parseDailyDate(a.daily);
    const db = parseDailyDate(b.daily);

    if (da.hasDate && !db.hasDate) return -1;
    if (!da.hasDate && db.hasDate) return 1;

    if (da.hasDate && db.hasDate) {
      if (da.year !== null && db.year !== null && da.year !== db.year) {
        return db.year - da.year;
      }
      if (da.month !== db.month) return db.month - da.month;
      if (da.day !== db.day) return db.day - da.day;
    }

    return b.daily.localeCompare(a.daily, "ar");
  });
}

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; message?: string; code?: string };
  return (
    e.name === "AbortError" ||
    e.code === "ABORT_ERR" ||
    (typeof e.message === "string" && e.message.toLowerCase().includes("abort"))
  );
}

/**
 * Fetches (id, "اليومية", "ارشيف") in 1000-row pages ordered by id and computes
 * separate active/archived daily lists and counts.
 * Note: ارشيف === null (or false/undefined) is treated as active. Never uses get_daily_summary or "مؤرشف".
 */
export async function fetchDailySummaries(
  signal?: AbortSignal
): Promise<DailySummaries> {
  const activeCounts = new Map<string, number>();
  const archivedCounts = new Map<string, number>();
  let from = 0;

  while (true) {
    if (signal?.aborted) {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      throw abortErr;
    }

    let query = supabase
      .from("invoices")
      .select('id, "اليومية", "ارشيف"')
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;

    if (error) {
      if (signal?.aborted || isAbortError(error)) {
        const abortErr = new Error("Aborted");
        abortErr.name = "AbortError";
        throw abortErr;
      }
      throw new Error("تعذر جلب قائمة اليوميات: " + error.message);
    }

    if (!data || data.length === 0) break;

    for (const row of data as Record<string, any>[]) {
      const daily = String(row["اليومية"] ?? "").trim();
      if (!daily) continue;
      if (row["ارشيف"] === true) {
        archivedCounts.set(daily, (archivedCounts.get(daily) ?? 0) + 1);
      } else {
        activeCounts.set(daily, (activeCounts.get(daily) ?? 0) + 1);
      }
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const active = sortDailySummaryItems(
    Array.from(activeCounts.entries()).map(([daily, count]) => ({ daily, count }))
  );
  const archived = sortDailySummaryItems(
    Array.from(archivedCounts.entries()).map(([daily, count]) => ({ daily, count }))
  );

  return { active, archived };
}

/**
 * Fetches invoices for the selected dailies filtered by archive mode ("active" | "archived")
 * in 1000-row pages ordered by id.
 * - archived: .eq("ارشيف", true)
 * - active:   .not("ارشيف", "is", true)  (treats false and null as active)
 */
export async function fetchInvoicesByDailies(
  dailies: string[],
  mode: DailyArchiveMode,
  signal?: AbortSignal
): Promise<InvoiceRow[]> {
  const uniqueDailies = Array.from(new Set(dailies.map((d) => d.trim()).filter(Boolean)));
  if (uniqueDailies.length === 0) return [];

  const results: InvoiceRow[] = [];
  let from = 0;

  while (true) {
    if (signal?.aborted) {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      throw abortErr;
    }

    let query = supabase
      .from("invoices")
      .select("*")
      .in("اليومية", uniqueDailies)
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (mode === "archived") {
      query = query.eq("ارشيف", true);
    } else {
      query = query.not("ارشيف", "is", true);
    }

    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;

    if (error) {
      if (signal?.aborted || isAbortError(error)) {
        const abortErr = new Error("Aborted");
        abortErr.name = "AbortError";
        throw abortErr;
      }
      throw new Error("تعذر تحميل الشحنات من قاعدة البيانات: " + error.message);
    }

    if (!data || data.length === 0) break;

    for (const raw of data) {
      results.push(dbToRow(raw));
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return results;
}

export { isAbortError };

/**
 * Fetches existing records matching the specified dailies (paginated by 1000) for safe Excel merge/upsert.
 * Returns a Map keyed by `${daily}|||${code}` -> raw DB row.
 */
export async function fetchExistingRecordsByDailies(
  dailies: string[]
): Promise<Map<string, Record<string, any>>> {
  const uniqueDailies = Array.from(new Set(dailies.map((d) => d.trim()).filter(Boolean)));
  const map = new Map<string, Record<string, any>>();
  if (uniqueDailies.length === 0) return map;

  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("invoices")
      .select("*")
      .in("اليومية", uniqueDailies)
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error("تعذر جلب السجلات الحالية للمقارنة قبل الرفع: " + error.message);
    }

    if (!data || data.length === 0) break;

    for (const raw of data) {
      const daily = String(raw["اليومية"] ?? "").trim();
      const code = String(raw["كود الشحنة"] ?? "").trim();
      if (daily && code) {
        map.set(`${daily}|||${code}`, raw);
      }
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return map;
}

/**
 * Updates only the specified fields of a single invoice row by id.
 */
export async function updateInvoiceFields(
  id: number,
  patch: Partial<InvoiceRow>
): Promise<void> {
  const dbPatch = rowToDb(patch);
  if (Object.keys(dbPatch).length === 0) return;

  const { error } = await supabase
    .from("invoices")
    .update(dbPatch)
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * Fetches the complete raw DB record (including all columns like عدد, تليفون, user_id, etc.)
 * before deleting, so Undo Delete can restore the row verbatim.
 */
export async function fetchRawInvoiceById(
  id: number
): Promise<Record<string, any> | null> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error("تعذر قراءة السجل الكامل قبل الحذف: " + error.message);
  }

  return data || null;
}

/**
 * Deletes a single invoice row from public.invoices by id.
 */
export async function deleteInvoiceById(id: number): Promise<void> {
  const { error } = await supabase
    .from("invoices")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export const DELETE_BATCH_SIZE = 50;

/**
 * Fetches full raw DB records for a batch of invoice IDs (for Undo Delete backup).
 */
export async function fetchRawInvoicesByIds(
  ids: number[]
): Promise<Map<number, Record<string, any>>> {
  const map = new Map<number, Record<string, any>>();
  if (ids.length === 0) return map;

  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .in("id", ids);

  if (error) {
    throw new Error("تعذر قراءة بيانات الشحنات من قاعدة البيانات قبل الحذف: " + error.message);
  }

  for (const row of data || []) {
    const id = Number(row.id);
    if (Number.isFinite(id)) {
      map.set(id, row);
    }
  }

  return map;
}

/**
 * Deletes a batch of invoice IDs and uses .select("id") so Supabase returns
 * the exact IDs actually deleted (catching RLS silent blocks).
 */
export async function deleteInvoicesByIdsVerified(
  ids: number[]
): Promise<Set<number>> {
  const deleted = new Set<number>();
  if (ids.length === 0) return deleted;

  const { data, error } = await supabase
    .from("invoices")
    .delete()
    .in("id", ids)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }

  for (const row of data || []) {
    const id = Number(row.id);
    if (Number.isFinite(id)) {
      deleted.add(id);
    }
  }

  return deleted;
}

/**
 * Checks Supabase to confirm none of the specified IDs still exist in public.invoices.
 * Returns the list of IDs that are still present in the database.
 */
export async function verifyInvoicesStillExist(
  ids: number[]
): Promise<number[]> {
  const stillExisting: number[] = [];
  for (let i = 0; i < ids.length; i += DELETE_BATCH_SIZE) {
    const chunk = ids.slice(i, i + DELETE_BATCH_SIZE);
    const { data, error } = await supabase
      .from("invoices")
      .select("id")
      .in("id", chunk);

    if (error) {
      throw new Error("تعذر التحقق من حالة الحذف في قاعدة البيانات: " + error.message);
    }

    for (const row of data || []) {
      const id = Number(row.id);
      if (Number.isFinite(id)) {
        stillExisting.push(id);
      }
    }
  }
  return stillExisting;
}

/**
 * Re-inserts a full raw DB invoice snapshot verbatim (used for Undo Delete).
 */
export async function insertRawInvoiceRow(
  rawDbRow: Record<string, any>
): Promise<InvoiceRow> {
  const { data, error } = await supabase
    .from("invoices")
    .insert(rawDbRow)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return dbToRow(data || rawDbRow);
}

/**
 * Re-inserts a previously deleted invoice row (fallback when raw DB snapshot is unavailable).
 */
export async function insertInvoiceRow(row: InvoiceRow): Promise<InvoiceRow> {
  const payload = rowToDb(row, { includeId: true });
  return insertRawInvoiceRow(payload);
}

export interface BatchUpsertResult {
  uploadedCount: number;
  error: string | null;
}

/**
 * Upserts rows in batches of 250 using conflict key ('اليومية,كود الشحنة') and defaultToNull: false
 * so omitted columns use DB defaults (e.g. false) instead of null when mixing new and updated rows.
 * Stops at the first error and reports how many rows succeeded beforehand.
 */
export async function upsertInvoicesBatched(
  dbRows: Record<string, any>[],
  onProgress?: (uploaded: number, total: number) => void
): Promise<BatchUpsertResult> {
  let uploadedCount = 0;
  const total = dbRows.length;

  for (let i = 0; i < total; i += UPSERT_BATCH_SIZE) {
    const chunk = dbRows.slice(i, i + UPSERT_BATCH_SIZE);
    const { error } = await supabase
      .from("invoices")
      .upsert(chunk, { onConflict: "اليومية,كود الشحنة", defaultToNull: false });

    if (error) {
      return {
        uploadedCount,
        error: error.message,
      };
    }

    uploadedCount += chunk.length;
    onProgress?.(uploadedCount, total);
  }

  return { uploadedCount, error: null };
}

export const BULK_UPDATE_BATCH_SIZE = 150;
export const BULK_VERIFY_BATCH_SIZE = 200;

/**
 * Updates a batch of invoice IDs with the same DB payload using .select("id")
 * so Supabase returns the exact IDs actually updated (detecting RLS silent blocks).
 */
export async function updateInvoicesBatchVerified(
  ids: number[],
  dbPatch: Record<string, any>
): Promise<Set<number>> {
  const updated = new Set<number>();
  if (ids.length === 0 || Object.keys(dbPatch).length === 0) return updated;

  const { data, error } = await supabase
    .from("invoices")
    .update(dbPatch)
    .in("id", ids)
    .select("id");

  if (error) {
    const err = new Error(error.message) as Error & { code?: string };
    err.code = error.code;
    throw err;
  }

  for (const row of data || []) {
    const id = Number(row.id);
    if (Number.isFinite(id)) {
      updated.add(id);
    }
  }

  return updated;
}

export interface BulkVerifyEntry {
  id: number;
  expectedDbPatch: Record<string, any>;
}

export interface BulkVerifyResult {
  verifiedIds: Set<number>;
  mismatchedIds: Set<number>;
  missingIds: Set<number>;
}

function dbValuesMatch(actual: unknown, expected: unknown, colName: string): boolean {
  if (colName === "ارشيف") {
    return (actual === true) === (expected === true);
  }
  if (NUMERIC_DB_COLUMNS.has(colName)) {
    const expEmpty = expected === null || expected === undefined || expected === "";
    const actEmpty = actual === null || actual === undefined || actual === "";
    if (expEmpty && actEmpty) return true;
    if (expEmpty !== actEmpty) return false;
    const actNum = Number(actual);
    const expNum = Number(expected);
    if (!Number.isFinite(actNum) || !Number.isFinite(expNum)) {
      return String(actual ?? "").trim() === String(expected ?? "").trim();
    }
    return Math.abs(actNum - expNum) < 1e-6;
  }
  return String(actual ?? "").trim() === String(expected ?? "").trim();
}

/**
 * Directly reads back the specified columns from Supabase in batches and verifies
 * every row matches its expected DB values.
 */
export async function verifyInvoicesUpdatedInDb(
  entries: BulkVerifyEntry[],
  colNames: string[],
  onProgress?: (checked: number, total: number) => void,
  batchSize: number = BULK_VERIFY_BATCH_SIZE
): Promise<BulkVerifyResult> {
  const verifiedIds = new Set<number>();
  const mismatchedIds = new Set<number>();
  const missingIds = new Set<number>();
  if (entries.length === 0) {
    return { verifiedIds, mismatchedIds, missingIds };
  }

  const uniqueCols = Array.from(new Set(colNames.filter((c) => c && c !== "id")));
  const selectExpr = [
    "id",
    ...uniqueCols.map((c) => `"${c.replace(/"/g, '""')}"`),
  ].join(", ");

  const total = entries.length;
  for (let i = 0; i < total; i += batchSize) {
    const chunk = entries.slice(i, i + batchSize);
    const ids = chunk.map((e) => e.id);

    const { data, error } = await supabase
      .from("invoices")
      .select(selectExpr)
      .in("id", ids);

    if (error) {
      throw new Error("تعذر التحقق من التحديثات في قاعدة البيانات: " + error.message);
    }

    const rowById = new Map<number, Record<string, any>>();
    for (const raw of (data || []) as Record<string, any>[]) {
      const id = Number(raw.id);
      if (Number.isFinite(id)) {
        rowById.set(id, raw);
      }
    }

    for (const entry of chunk) {
      const actualRow = rowById.get(entry.id);
      if (!actualRow) {
        missingIds.add(entry.id);
        continue;
      }
      let allMatch = true;
      for (const [col, expectedVal] of Object.entries(entry.expectedDbPatch)) {
        if (!dbValuesMatch(actualRow[col], expectedVal, col)) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        verifiedIds.add(entry.id);
      } else {
        mismatchedIds.add(entry.id);
      }
    }

    onProgress?.(Math.min(total, i + chunk.length), total);
  }

  return { verifiedIds, mismatchedIds, missingIds };
}

