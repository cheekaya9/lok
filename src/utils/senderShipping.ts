import { InvoiceRow } from "../types";
import { buildSearchIndex } from "./helpers";
import { supabase } from "./supabaseClient";

export const SENDER_SHIPPING_RATES_KEY = "fatori_sender_shipping_rates";
export const SENDER_SHIPPING_OPTIONS_KEY = "fatori_sender_shipping_options";

export interface ZoneShippingRateEntry {
  name: string;
  amount: string;
}

export interface SenderShippingRateEntry {
  name: string;
  amount: string;
  zoneRates?: Record<string, ZoneShippingRateEntry>;
  updatedAt: number;
}

export type SenderShippingMap = Record<string, SenderShippingRateEntry>;

export interface SenderShippingOptions {
  overwriteExisting: boolean;
}

function normalizeDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function normalizeSenderKey(name: string): string {
  return String(name || "")
    .replace(/[أإآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export const EMPTY_ZONE_KEY = "__empty_zone__";
export const EMPTY_ZONE_LABEL = "بدون زون (فراغات)";

export function normalizeZoneKey(zone: string): string {
  return normalizeSenderKey(zone);
}

export function resolveZoneKey(rawZone: string | undefined | null, storedKey?: string): string {
  if (storedKey === EMPTY_ZONE_KEY) return EMPTY_ZONE_KEY;
  const trimmed = String(rawZone ?? "").trim();
  if (!trimmed || trimmed === EMPTY_ZONE_KEY) return EMPTY_ZONE_KEY;
  const norm = normalizeZoneKey(trimmed);
  if (!norm || norm === normalizeZoneKey(EMPTY_ZONE_LABEL)) return EMPTY_ZONE_KEY;
  return norm;
}

export function parseShippingAmount(raw: string): string | null {
  const cleaned = normalizeDigits(String(raw || ""))
    .replace(/,/g, "")
    .replace(/[^\d.-]/g, "")
    .trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return String(Number(num.toFixed(2)));
}

export function hasConfiguredRate(entry?: SenderShippingRateEntry | null): boolean {
  if (!entry) return false;
  if (entry.amount !== "" && entry.amount !== undefined && entry.amount !== null) return true;
  return Boolean(entry.zoneRates && Object.keys(entry.zoneRates).length > 0);
}

export function loadSenderShippingRates(): SenderShippingMap {
  try {
    const raw = localStorage.getItem(SENDER_SHIPPING_RATES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean: SenderShippingMap = {};
    for (const [key, entry] of Object.entries(parsed as Record<string, any>)) {
      if (!entry || typeof entry !== "object") continue;
      const name = String(entry.name || "").trim();
      const amount = parseShippingAmount(String(entry.amount ?? "")) ?? "";
      const normalizedKey = normalizeSenderKey(name || key);
      if (!normalizedKey) continue;

      const zoneRates: Record<string, ZoneShippingRateEntry> = {};
      if (entry.zoneRates && typeof entry.zoneRates === "object" && !Array.isArray(entry.zoneRates)) {
        for (const [zKey, zEntry] of Object.entries(entry.zoneRates as Record<string, any>)) {
          if (!zEntry || typeof zEntry !== "object") continue;
          const zName = String(zEntry.name || zKey).trim();
          const zAmount = parseShippingAmount(String(zEntry.amount ?? ""));
          const normZKey = resolveZoneKey(zName, zKey);
          if (!normZKey || zAmount === null) continue;
          zoneRates[normZKey] = {
            name: normZKey === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : zName || zKey,
            amount: zAmount,
          };
        }
      }

      if (amount === "" && Object.keys(zoneRates).length === 0) continue;

      clean[normalizedKey] = {
        name: name || key,
        amount,
        ...(Object.keys(zoneRates).length > 0 ? { zoneRates } : {}),
        updatedAt: typeof entry.updatedAt === "number" ? entry.updatedAt : Date.now(),
      };
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveSenderShippingRates(rates: SenderShippingMap): void {
  try {
    localStorage.setItem(SENDER_SHIPPING_RATES_KEY, JSON.stringify(rates));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSenderShippingOptions(): SenderShippingOptions {
  try {
    const raw = localStorage.getItem(SENDER_SHIPPING_OPTIONS_KEY);
    if (!raw) return { overwriteExisting: false };
    const parsed = JSON.parse(raw);
    return {
      overwriteExisting: Boolean(parsed?.overwriteExisting),
    };
  } catch {
    return { overwriteExisting: false };
  }
}

export function saveSenderShippingOptions(options: SenderShippingOptions): void {
  try {
    localStorage.setItem(SENDER_SHIPPING_OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // ignore storage quota errors
  }
}

function isShippingEmptyOrZero(val: string | undefined | null): boolean {
  const cleaned = String(val ?? "").trim();
  if (!cleaned) return true;
  const parsed = parseShippingAmount(cleaned);
  return parsed === null || Number(parsed) === 0;
}

/**
 * Resolves the configured shipping amount for a sender + optional zone.
 * Prefers the zone-specific rate when set, otherwise falls back to the sender default rate.
 */
export function resolveSenderShippingAmount(
  rates: SenderShippingMap,
  sender: string,
  zone?: string
): string | null {
  const senderKey = normalizeSenderKey(sender);
  if (!senderKey) return null;

  const entry = rates[senderKey];
  if (!entry) return null;

  const zoneKey = resolveZoneKey(zone);
  if (zoneKey && entry.zoneRates && entry.zoneRates[zoneKey]) {
    return entry.zoneRates[zoneKey].amount;
  }

  return entry.amount !== "" ? entry.amount : null;
}

/**
 * Applies configured sender/zone shipping amounts to newly imported or pasted rows.
 * Returns the updated rows array and the count of rows where a rate was written.
 */
export function applySenderShippingRates(
  rows: InvoiceRow[],
  rates: SenderShippingMap,
  options: SenderShippingOptions
): { rows: InvoiceRow[]; appliedCount: number } {
  if (!rows.length || Object.keys(rates).length === 0) {
    return { rows, appliedCount: 0 };
  }

  let appliedCount = 0;
  const updatedRows = rows.map((row) => {
    if (row.archive === "true") return row;
    const targetAmount = resolveSenderShippingAmount(rates, row.sender, row.zone);
    if (targetAmount === null) return row;

    const shouldWrite = options.overwriteExisting || isShippingEmptyOrZero(row.shipping);
    if (!shouldWrite) return row;

    if (String(row.shipping ?? "").trim() === targetAmount) {
      return row;
    }

    appliedCount++;
    const nextRow: InvoiceRow = {
      ...row,
      shipping: targetAmount,
    };
    nextRow._search = buildSearchIndex(nextRow);
    return nextRow;
  });

  return { rows: updatedRows, appliedCount };
}

export interface SenderDiscoveryResult {
  senders: string[];
  zonesBySender: Record<string, string[]>;
}

/**
 * Collects distinct sender names and their associated zones from Supabase invoices
 * and sender accounts. Never throws so the tab remains usable even offline.
 */
export async function fetchSendersAndZonesFromSupabase(): Promise<SenderDiscoveryResult> {
  const seenSenders = new Map<string, string>();
  const zonesMap = new Map<string, Map<string, string>>();

  const addSender = (raw: unknown): string => {
    const name = String(raw ?? "").trim();
    if (!name) return "";
    const key = normalizeSenderKey(name);
    if (!key) return "";
    if (!seenSenders.has(key)) {
      seenSenders.set(key, name);
    }
    return key;
  };

  const addZoneForSender = (senderKey: string, rawZone: unknown) => {
    if (!senderKey) return;
    const trimmed = String(rawZone ?? "").trim();
    const zoneKey = resolveZoneKey(trimmed);
    if (!zoneKey) return;
    const zoneName = zoneKey === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : trimmed;
    let map = zonesMap.get(senderKey);
    if (!map) {
      map = new Map<string, string>();
      zonesMap.set(senderKey, map);
    }
    if (!map.has(zoneKey)) {
      map.set(zoneKey, zoneName);
    }
  };

  try {
    const pageSize = 1000;
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from("invoices")
        .select('"الراسل", "الزون"')
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);

      if (error || !data || data.length === 0) break;
      for (const row of data as Record<string, any>[]) {
        const sKey = addSender(row["الراسل"]);
        addZoneForSender(sKey, row["الزون"]);
      }
      if (data.length < pageSize) break;
      from += pageSize;
    }
  } catch {
    // ignore fetch error; caller merges with loaded invoices & saved rates
  }

  try {
    const { data, error } = await supabase
      .from("users")
      .select("username, role")
      .eq("role", "sender");

    if (!error && Array.isArray(data)) {
      for (const row of data as Record<string, any>[]) {
        addSender(row.username);
      }
    }
  } catch {
    // ignore fetch error
  }

  const zonesBySender: Record<string, string[]> = {};
  zonesMap.forEach((zMap, sKey) => {
    zonesBySender[sKey] = Array.from(zMap.values());
  });

  return {
    senders: Array.from(seenSenders.values()),
    zonesBySender,
  };
}

// ============================================================
// Rep Commission Rates (mirrors Sender Shipping Rates logic)
// ============================================================

export const REP_COMMISSION_RATES_KEY = "fatori_rep_commission_rates";
export const REP_COMMISSION_OPTIONS_KEY = "fatori_rep_commission_options";

export const normalizeRepKey = normalizeSenderKey;

function loadRateMapByKey(storageKey: string): SenderShippingMap {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean: SenderShippingMap = {};
    for (const [key, entry] of Object.entries(parsed as Record<string, any>)) {
      if (!entry || typeof entry !== "object") continue;
      const name = String(entry.name || "").trim();
      const amount = parseShippingAmount(String(entry.amount ?? "")) ?? "";
      const normalizedKey = normalizeSenderKey(name || key);
      if (!normalizedKey) continue;

      const zoneRates: Record<string, ZoneShippingRateEntry> = {};
      if (entry.zoneRates && typeof entry.zoneRates === "object" && !Array.isArray(entry.zoneRates)) {
        for (const [zKey, zEntry] of Object.entries(entry.zoneRates as Record<string, any>)) {
          if (!zEntry || typeof zEntry !== "object") continue;
          const zName = String(zEntry.name || zKey).trim();
          const zAmount = parseShippingAmount(String(zEntry.amount ?? ""));
          const normZKey = resolveZoneKey(zName, zKey);
          if (!normZKey || zAmount === null) continue;
          zoneRates[normZKey] = {
            name: normZKey === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : zName || zKey,
            amount: zAmount,
          };
        }
      }

      if (amount === "" && Object.keys(zoneRates).length === 0) continue;

      clean[normalizedKey] = {
        name: name || key,
        amount,
        ...(Object.keys(zoneRates).length > 0 ? { zoneRates } : {}),
        updatedAt: typeof entry.updatedAt === "number" ? entry.updatedAt : Date.now(),
      };
    }
    return clean;
  } catch {
    return {};
  }
}

export function loadRepCommissionRates(): SenderShippingMap {
  return loadRateMapByKey(REP_COMMISSION_RATES_KEY);
}

export function saveRepCommissionRates(rates: SenderShippingMap): void {
  try {
    localStorage.setItem(REP_COMMISSION_RATES_KEY, JSON.stringify(rates));
  } catch {
    // ignore storage quota errors
  }
}

export function loadRepCommissionOptions(): SenderShippingOptions {
  try {
    const raw = localStorage.getItem(REP_COMMISSION_OPTIONS_KEY);
    if (!raw) return { overwriteExisting: false };
    const parsed = JSON.parse(raw);
    return {
      overwriteExisting: Boolean(parsed?.overwriteExisting),
    };
  } catch {
    return { overwriteExisting: false };
  }
}

export function saveRepCommissionOptions(options: SenderShippingOptions): void {
  try {
    localStorage.setItem(REP_COMMISSION_OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // ignore storage quota errors
  }
}

export function resolveRepCommissionAmount(
  rates: SenderShippingMap,
  rep: string,
  zone?: string
): string | null {
  return resolveSenderShippingAmount(rates, rep, zone);
}

/**
 * Applies configured rep/zone commission amounts to newly imported or pasted rows.
 * Writes into row.repCommission while respecting the overwriteExisting option.
 */
export function applyRepCommissionRates(
  rows: InvoiceRow[],
  rates: SenderShippingMap,
  options: SenderShippingOptions
): { rows: InvoiceRow[]; appliedCount: number } {
  if (!rows.length || Object.keys(rates).length === 0) {
    return { rows, appliedCount: 0 };
  }

  let appliedCount = 0;
  const updatedRows = rows.map((row) => {
    if (row.archive === "true") return row;
    const targetAmount = resolveRepCommissionAmount(rates, row.rep, row.zone);
    if (targetAmount === null) return row;

    const shouldWrite = options.overwriteExisting || isShippingEmptyOrZero(row.repCommission);
    if (!shouldWrite) return row;

    if (String(row.repCommission ?? "").trim() === targetAmount) {
      return row;
    }

    appliedCount++;
    const nextRow: InvoiceRow = {
      ...row,
      repCommission: targetAmount,
    };
    nextRow._search = buildSearchIndex(nextRow);
    return nextRow;
  });

  return { rows: updatedRows, appliedCount };
}

export interface RepDiscoveryResult {
  reps: string[];
  zonesByRep: Record<string, string[]>;
}

/**
 * Collects distinct rep names and their associated zones from Supabase invoices
 * and rep accounts. Never throws so the tab remains usable even offline.
 */
export async function fetchRepsAndZonesFromSupabase(): Promise<RepDiscoveryResult> {
  const seenReps = new Map<string, string>();
  const zonesMap = new Map<string, Map<string, string>>();

  const addRep = (raw: unknown): string => {
    const name = String(raw ?? "").trim();
    if (!name) return "";
    const key = normalizeRepKey(name);
    if (!key) return "";
    if (!seenReps.has(key)) {
      seenReps.set(key, name);
    }
    return key;
  };

  const addZoneForRep = (repKey: string, rawZone: unknown) => {
    if (!repKey) return;
    const trimmed = String(rawZone ?? "").trim();
    const zoneKey = resolveZoneKey(trimmed);
    if (!zoneKey) return;
    const zoneName = zoneKey === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : trimmed;
    let map = zonesMap.get(repKey);
    if (!map) {
      map = new Map<string, string>();
      zonesMap.set(repKey, map);
    }
    if (!map.has(zoneKey)) {
      map.set(zoneKey, zoneName);
    }
  };

  try {
    const pageSize = 1000;
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from("invoices")
        .select('"المندوب", "الزون"')
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);

      if (error || !data || data.length === 0) break;
      for (const row of data as Record<string, any>[]) {
        const rKey = addRep(row["المندوب"]);
        addZoneForRep(rKey, row["الزون"]);
      }
      if (data.length < pageSize) break;
      from += pageSize;
    }
  } catch {
    // ignore fetch error
  }

  try {
    const { data, error } = await supabase
      .from("users")
      .select("username, role")
      .eq("role", "rep");

    if (!error && Array.isArray(data)) {
      for (const row of data as Record<string, any>[]) {
        addRep(row.username);
      }
    }
  } catch {
    // ignore fetch error
  }

  const zonesByRep: Record<string, string[]> = {};
  zonesMap.forEach((zMap, rKey) => {
    zonesByRep[rKey] = Array.from(zMap.values());
  });

  return {
    reps: Array.from(seenReps.values()),
    zonesByRep,
  };
}

export interface ApplyRateToActiveResult {
  updatedCount: number;
  updatedById: Map<number, string>;
  error: string | null;
}

/**
 * Applies a saved sender shipping or rep commission entry to ALL active (non-archived)
 * rows in Supabase for that entity. Strictly excludes archived rows ("ارشيف" === true).
 * Returns confirmed updated row IDs -> amount strings for syncing loaded state.
 */
export async function applyRateEntryToActiveInvoices(
  mode: "senders" | "reps",
  entityKey: string,
  entry: SenderShippingRateEntry
): Promise<ApplyRateToActiveResult> {
  const updatedById = new Map<number, string>();
  const entityCol = mode === "reps" ? "المندوب" : "الراسل";
  const targetCol = mode === "reps" ? "عمولة المندوب" : "الشحن";
  const singleMap: SenderShippingMap = { [entityKey]: entry };

  try {
    const pageSize = 1000;
    let from = 0;
    const idsByAmount = new Map<string, number[]>();
    const plannedAmountById = new Map<number, string>();

    while (true) {
      const { data, error } = await supabase
        .from("invoices")
        .select(`id, "${entityCol}", "الزون", "${targetCol}", "ارشيف"`)
        .not("ارشيف", "is", true)
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) {
        return { updatedCount: 0, updatedById, error: error.message };
      }
      if (!data || data.length === 0) break;

      for (const raw of data as Record<string, any>[]) {
        if (raw["ارشيف"] === true) continue;
        const rawEntity = String(raw[entityCol] ?? "").trim();
        if (!rawEntity || normalizeSenderKey(rawEntity) !== entityKey) continue;

        const targetAmount = resolveSenderShippingAmount(
          singleMap,
          rawEntity,
          String(raw["الزون"] ?? "")
        );
        if (targetAmount === null) continue;

        const currentParsed = parseShippingAmount(String(raw[targetCol] ?? ""));
        if (currentParsed === targetAmount) continue;

        const id = Number(raw.id);
        if (!Number.isFinite(id)) continue;

        plannedAmountById.set(id, targetAmount);
        const list = idsByAmount.get(targetAmount) ?? [];
        list.push(id);
        idsByAmount.set(targetAmount, list);
      }

      if (data.length < pageSize) break;
      from += pageSize;
    }

    if (idsByAmount.size === 0) {
      return { updatedCount: 0, updatedById, error: null };
    }

    const UPDATE_BATCH_SIZE = 200;
    let updatedCount = 0;

    for (const [amountStr, ids] of idsByAmount.entries()) {
      const numericVal = Number(amountStr);
      if (!Number.isFinite(numericVal)) continue;

      for (let i = 0; i < ids.length; i += UPDATE_BATCH_SIZE) {
        const chunk = ids.slice(i, i + UPDATE_BATCH_SIZE);
        const { data: updatedRows, error: updateError } = await supabase
          .from("invoices")
          .update({ [targetCol]: numericVal })
          .in("id", chunk)
          .not("ارشيف", "is", true)
          .select("id");

        if (updateError) {
          return { updatedCount, updatedById, error: updateError.message };
        }

        if (Array.isArray(updatedRows)) {
          for (const u of updatedRows as Array<{ id: number }>) {
            const uid = Number(u.id);
            const val = plannedAmountById.get(uid);
            if (Number.isFinite(uid) && val !== undefined) {
              updatedById.set(uid, val);
            }
          }
          updatedCount += updatedRows.length;
        } else {
          for (const cid of chunk) {
            const val = plannedAmountById.get(cid);
            if (val !== undefined) updatedById.set(cid, val);
          }
          updatedCount += chunk.length;
        }
      }
    }

    return { updatedCount, updatedById, error: null };
  } catch (err: any) {
    return {
      updatedCount: 0,
      updatedById,
      error: err?.message || "تعذر تحديث الشحنات النشطة في قاعدة البيانات.",
    };
  }
}
