import { createClient } from "@supabase/supabase-js";
import {
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  isNumericIdentifier,
  supabase,
} from "./supabaseClient";

export interface UserAccountRow {
  id: number | string;
  username: string;
  phone: string | null;
  role: string;
  approved: boolean;
  auth_id: string | null;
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
}

export const ROLE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "admin", label: "أدمن" },
  { value: "manager", label: "مدير" },
  { value: "supervisor", label: "مشرف" },
  { value: "rep", label: "مندوب" },
  { value: "user", label: "مستخدم" },
];

export function getRoleLabel(role: string): string {
  const normalized = (role || "").trim().toLowerCase();
  const match = ROLE_OPTIONS.find((r) => r.value === normalized);
  return match ? match.label : role || "غير محدد";
}

const PAGE_SIZE = 1000;

/**
 * Fetches all user accounts from public.users (never reads password column).
 */
export async function fetchUserAccounts(): Promise<UserAccountRow[]> {
  const results: UserAccountRow[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("users")
      .select("id, username, phone, role, approved, auth_id")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error("تعذر جلب قائمة الحسابات: " + error.message);
    }

    if (!data || data.length === 0) break;

    for (const row of data as Record<string, any>[]) {
      results.push({
        id: row.id,
        username: String(row.username ?? "").trim(),
        phone: row.phone !== null && row.phone !== undefined ? String(row.phone).trim() : null,
        role: String(row.role ?? "").trim().toLowerCase(),
        approved: Boolean(row.approved),
        auth_id: row.auth_id ? String(row.auth_id) : null,
      });
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return results;
}

/**
 * Translates common Supabase auth / RLS errors into clear Arabic messages.
 */
function formatAccountError(rawMessage: string, action: string): string {
  const lower = (rawMessage || "").toLowerCase();
  if (lower.includes("row-level security") || lower.includes("permission denied") || lower.includes("42501")) {
    return `لا توجد صلاحية في قاعدة البيانات لـ${action}. تحقق من سياسات RLS لجدول users.`;
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "هذا الرقم أو البريد الإلكتروني مسجّل بالفعل في نظام الدخول.";
  }
  if (lower.includes("duplicate key")) {
    return "توجد بيانات مكررة (اسم المستخدم أو رقم الموبايل مستخدم بالفعل).";
  }
  if (lower.includes("signup") && lower.includes("disabled")) {
    return "إنشاء حسابات الدخول الجديدة معطّل في إعدادات Supabase Auth.";
  }
  if (lower.includes("password should be at least")) {
    return "كلمة المرور قصيرة جداً (الحد الأدنى 6 أحرف).";
  }
  return `فشل ${action}: ${rawMessage}`;
}

/**
 * Creates a new user account in public.users (never stores plaintext password).
 * If a password is provided, registers the auth user on an ephemeral non-persistent
 * client so the current admin session is never overwritten.
 */
export async function createUserAccount(
  input: CreateAccountInput
): Promise<UserAccountRow> {
  const username = input.username.trim();
  const phone = input.phone.trim();
  const role = input.role.trim().toLowerCase() || "supervisor";
  const approved = Boolean(input.approved);
  const password = input.password || "";

  if (!username) {
    throw new Error("يرجى إدخال اسم المستخدم.");
  }

  let createdAuthId: string | null = null;

  if (password.length > 0) {
    if (password.length < 6) {
      throw new Error("كلمة المرور يجب ألا تقل عن 6 أحرف.");
    }

    const explicitEmail = (input.email || "").trim();
    let authEmail = explicitEmail;
    if (!authEmail) {
      if (isNumericIdentifier(phone)) {
        authEmail = `${phone.replace(/[\s\-+]/g, "")}@qqq.app`;
      } else {
        throw new Error(
          "لإنشاء حساب دخول بكلمة مرور، أدخل رقم موبايل رقمياً أو بريداً إلكترونياً صالحاً."
        );
      }
    }

    // Ephemeral client with persistSession: false so admin stays logged in
    const ephemeralClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: signUpData, error: signUpError } = await ephemeralClient.auth.signUp({
      email: authEmail,
      password,
    });

    if (signUpError) {
      throw new Error(formatAccountError(signUpError.message, "إنشاء حساب الدخول"));
    }

    createdAuthId = signUpData.user?.id || null;
  }

  const insertPayload: Record<string, any> = {
    username,
    phone: phone || null,
    role,
    approved,
  };
  if (createdAuthId) {
    insertPayload.auth_id = createdAuthId;
  }

  const { data, error } = await supabase
    .from("users")
    .insert(insertPayload)
    .select("id, username, phone, role, approved, auth_id")
    .single();

  if (error || !data) {
    throw new Error(formatAccountError(error?.message || "لم يُرجع السجل", "إضافة الحساب"));
  }

  return {
    id: data.id,
    username: String(data.username ?? "").trim(),
    phone: data.phone !== null && data.phone !== undefined ? String(data.phone).trim() : null,
    role: String(data.role ?? "").trim().toLowerCase(),
    approved: Boolean(data.approved),
    auth_id: data.auth_id ? String(data.auth_id) : null,
  };
}

/**
 * Updates username, phone, role, and approved status of an existing user row.
 */
export async function updateUserAccount(
  id: number | string,
  input: UpdateAccountInput
): Promise<UserAccountRow> {
  const username = input.username.trim();
  const phone = input.phone.trim();
  const role = input.role.trim().toLowerCase();
  const approved = Boolean(input.approved);

  if (!username) {
    throw new Error("يرجى إدخال اسم المستخدم.");
  }

  const { data, error } = await supabase
    .from("users")
    .update({
      username,
      phone: phone || null,
      role,
      approved,
    })
    .eq("id", id)
    .select("id, username, phone, role, approved, auth_id")
    .single();

  if (error || !data) {
    throw new Error(formatAccountError(error?.message || "لم يُرجع السجل", "تعديل الحساب"));
  }

  return {
    id: data.id,
    username: String(data.username ?? "").trim(),
    phone: data.phone !== null && data.phone !== undefined ? String(data.phone).trim() : null,
    role: String(data.role ?? "").trim().toLowerCase(),
    approved: Boolean(data.approved),
    auth_id: data.auth_id ? String(data.auth_id) : null,
  };
}

/**
 * Deletes a user row from public.users by id.
 */
export async function deleteUserAccount(id: number | string): Promise<void> {
  const { error } = await supabase.from("users").delete().eq("id", id);
  if (error) {
    throw new Error(formatAccountError(error.message, "حذف الحساب"));
  }
}
