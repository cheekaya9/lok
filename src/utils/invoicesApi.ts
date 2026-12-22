import { InvoiceRow } from "../types";
import { supabase } from "./supabaseClient";
import { dbToRow, rowToDb } from "./invoiceMapper";

export const ALL_DAILIES_VALUE = "__ALL__";
export const PAGE_SIZE = 1000;
export const UPSERT_BATCH_SIZE = 250;

/**
 * Fetches all distinct values of "اليومية" from public.invoices in 1000-row pages.
 */
export async function fetchDistinctDailies(): Promise<string[]> {
  const dailiesSet = new Set<string>();
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("invoices")
      .select('id, "اليومية"')
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error("تعذر جلب قائمة اليوميات: " + error.message);
    }

    if (!data || data.length === 0) break;

    data.forEach((row: Record<string, any>) => {
      const val = String(row["اليومية"] ?? "").trim();
      if (val) dailiesSet.add(val);
    });

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return Array.from(dailiesSet).sort((a, b) => b.localeCompare(a, "ar"));
}

/**
 * Fetches invoices from public.invoices in 1000-row pages ordered by id so no results are truncated.
 * Pass ALL_DAILIES_VALUE to load all rows, or a specific daily name to filter by "اليومية".
 */
export async function fetchInvoicesByDaily(dailyFilter: string): Promise<InvoiceRow[]> {
  const results: InvoiceRow[] = [];
  let from = 0;

  while (true) {
    let query = supabase
      .from("invoices")
      .select("*")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (dailyFilter && dailyFilter !== ALL_DAILIES_VALUE) {
      query = query.eq("اليومية", dailyFilter);
    }

    const { data, error } = await query;

    if (error) {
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
