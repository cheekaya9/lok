import { supabase } from "./supabaseClient";

export interface UserAccountRow {
  id: number | string;
  username: string;
  phone: string | null;
  role: string;
  approved: boolean;
  auth_id: string | null;
  last_seen: string | null;
}

function extractLastSeen(row: Record<string, any>): string | null {
  const candidates = [
    row.last_seen,
    row.last_seen_at,
    row.last_active_at,
    row.last_sign_in_at,
    row.last_login,
    row.updated_at,
  ];
  for (const val of candidates) {
    if (typeof val === "string" && val.trim().length > 0) {
      const parsed = new Date(val);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString();
      }
    }
  }
  return null;
}

/**
 * Records the active user's presence through the shared touch_last_seen RPC
 * (public.users is read-only for signed-in clients). Non-blocking.
 */
export async function touchUserLastSeen(_userId: number | string): Promise<void> {
  try {
    await supabase.rpc("touch_last_seen");
  } catch {
    // Presence update must never interrupt the app
  }
}

export interface CreateAccountInput {
  username: string;
  phone: string;
  email?: string;
  password?: string;
  role: string;
  approved: boolean;
}

export interface UpdateAccountInput {
  username: string;
  phone: string;
  role: string;
  approved: boolean;
  password?: string;
}

export const ROLE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "admin", label: "أدمن" },
  { value: "manager", label: "مدير" },
  { value: "supervisor", label: "مشرف" },
  { value: "rep", label: "مندوب" },
  { value: "user", label: "مستخدم" },
  { value: "follower", label: "متابع" },
  { value: "sender", label: "الراسل" },
];

export const PRIVILEGED_ROLES = new Set(["admin", "manager"]);

export function normalizeRole(role?: string | null): string {
  return String(role ?? "").trim().toLowerCase();
}

export function isPrivilegedRole(role?: string | null): boolean {
  return PRIVILEGED_ROLES.has(normalizeRole(role));
}

export function isSupervisorRole(role?: string | null): boolean {
  return normalizeRole(role) === "supervisor";
}

export function isRepRole(role?: string | null): boolean {
  return normalizeRole(role) === "rep";
}

export function getRoleLabel(role: string): string {
  const normalized = normalizeRole(role);
  const match = ROLE_OPTIONS.find((r) => r.value === normalized);
  return match ? match.label : role || "غير محدد";
}

const PAGE_SIZE = 1000;

export interface FetchUserAccountsOptions {
  hidePrivileged?: boolean;
}

/**
 * Fetches user accounts from public.users (never reads password column).
 * Optionally excludes privileged roles (admin/manager) for non-manager viewers.
 */
export async function fetchUserAccounts(
  options?: FetchUserAccountsOptions
): Promise<UserAccountRow[]> {
  const results: UserAccountRow[] = [];
  const hidePrivileged = Boolean(options?.hidePrivileged);
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("users")
      .select("id, username, phone, role, approved, auth_id, last_seen")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error("تعذر جلب قائمة الحسابات: " + error.message);
    }

    if (!data || data.length === 0) break;

    for (const row of data as Record<string, any>[]) {
      const normalizedRole = normalizeRole(row.role);
      if (hidePrivileged && isPrivilegedRole(normalizedRole)) {
        continue;
      }
      results.push({
        id: row.id,
        username: String(row.username ?? "").trim(),
        phone: row.phone !== null && row.phone !== undefined ? String(row.phone).trim() : null,
        role: normalizedRole,
        approved: Boolean(row.approved),
        auth_id: row.auth_id ? String(row.auth_id) : null,
        last_seen: extractLastSeen(row),
      });
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return results;
}

export const MIN_PASSWORD_LENGTH = 8;

/**
 * All account writes go through the admin-users Edge Function, which enforces
 * permissions on the server and keeps Supabase Auth and public.users in sync.
 */
async function callAdminUsers(
  body: Record<string, unknown>
): Promise<{ ok?: boolean; id?: string }> {
  const { data, error } = await supabase.functions.invoke("admin-users", { body });

  if (error) {
    let message = "";
    try {
      const payload = await (error as any).context?.json();
      message = String(payload?.error || "");
    } catch {
      // response had no JSON body
    }
    throw new Error(message || "تعذر الاتصال بخدمة إدارة الحسابات. حاول مرة أخرى.");
  }

  return data || {};
}

/** Creates the sign-in account and its public.users row. */
export async function createUserAccount(
  input: CreateAccountInput
): Promise<UserAccountRow> {
  const username = input.username.trim();
  const phone = input.phone.replace(/\s+/g, "");
  const role = normalizeRole(input.role);
  const approved = Boolean(input.approved);

  const result = await callAdminUsers({
    action: "create",
    username,
    phone,
    role,
    approved,
    password: input.password || "",
  });

  const id = String(result.id || "");
  return { id, username, phone, role, approved, auth_id: id || null, last_seen: null };
}

/** Updates an account; a non-empty password also resets the sign-in password. */
export async function updateUserAccount(
  account: UserAccountRow,
  input: UpdateAccountInput
): Promise<UserAccountRow> {
  const username = input.username.trim();
  const phone = input.phone.replace(/\s+/g, "");
  const role = normalizeRole(input.role);
  const approved = Boolean(input.approved);

  await callAdminUsers({
    action: "update",
    id: account.id,
    username,
    phone,
    role,
    approved,
    password: input.password || "",
  });

  return { ...account, username, phone, role, approved };
}

export async function setUserApproval(
  id: number | string,
  approved: boolean
): Promise<void> {
  await callAdminUsers({ action: "approve", id, approved });
}

export async function deleteUserAccount(id: number | string): Promise<void> {
  await callAdminUsers({ action: "delete", id });
}
