import { createClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://ezplykexaagissypwltx.supabase.co";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable__vHtWmCiLe3r93plldKS2A_hHwsY7_r";

const RAW_SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const RAW_SUPABASE_PUBLISHABLE_KEY = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ""
).trim();

const isPlaceholderUrl = (val: string) =>
  !val || val.toLowerCase().includes("your-project");

const isPlaceholderKey = (val: string) =>
  !val || val.toLowerCase().includes("your_key");

export const SUPABASE_URL = isPlaceholderUrl(RAW_SUPABASE_URL)
  ? DEFAULT_SUPABASE_URL
  : RAW_SUPABASE_URL;
export const SUPABASE_PUBLISHABLE_KEY = isPlaceholderKey(
  RAW_SUPABASE_PUBLISHABLE_KEY
)
  ? DEFAULT_SUPABASE_PUBLISHABLE_KEY
  : RAW_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured =
  SUPABASE_URL.length > 0 && SUPABASE_PUBLISHABLE_KEY.length > 0;

export const REMEMBER_ME_KEY = "fatori_remember_me";
export const REMEMBERED_IDENTIFIER_KEY = "fatori_remembered_identifier";

export const ALLOWED_ROLES = new Set(["admin", "manager", "supervisor"]);

export interface AppUserProfile {
  id: number | string;
  username: string;
  phone: string | null;
  role: string;
  approved: boolean;
}

function getRememberMePreference(): boolean {
  try {
    return localStorage.getItem(REMEMBER_ME_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setRememberMePreference(remember: boolean): void {
  try {
    localStorage.setItem(REMEMBER_ME_KEY, String(remember));
  } catch {
    // ignore storage errors
  }
}

// Dynamic auth storage honoring "تذكرني" (localStorage when enabled, sessionStorage otherwise)
const supabaseAuthStorage = {
  getItem: (key: string): string | null => {
    try {
      const fromLocal = localStorage.getItem(key);
      if (fromLocal !== null) return fromLocal;
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      if (getRememberMePreference()) {
        localStorage.setItem(key, value);
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);
      }
    } catch {
      // ignore storage errors
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  },
};

export const supabase = createClient(
  SUPABASE_URL || "https://placeholder.invalid",
  SUPABASE_PUBLISHABLE_KEY || "placeholder-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: supabaseAuthStorage,
    },
  }
);

export function isNumericIdentifier(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s\-+]/g, "");
  return /^\d+$/.test(cleaned) && cleaned.length > 0;
}

export async function resolveLoginEmail(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    throw new Error("يرجى إدخال رقم الموبايل أو اسم المستخدم.");
  }

  // Call shared RPC function login_email(p_identifier)
  const { data, error } = await supabase.rpc("login_email", {
    p_identifier: trimmed,
  });

  if (error) {
    console.warn("login_email RPC returned error:", error.message);
  }

  const rpcEmail = typeof data === "string" ? data.trim() : "";
  if (rpcEmail) {
    return rpcEmail;
  }

  // Fallback ONLY if RPC returned nothing and input is numeric
  if (isNumericIdentifier(trimmed)) {
    const digitsOnly = trimmed.replace(/[\s\-+]/g, "");
    return `${digitsOnly}@qqq.app`;
  }

  throw new Error(
    "تعذر العثور على بريد مرتبط باسم المستخدم. يرجى التحقق من البيانات أو إدخال رقم الموبايل."
  );
}

export async function fetchAndValidateUserProfile(
  authUserId: string
): Promise<{ profile: AppUserProfile | null; error: string | null }> {
  const { data, error } = await supabase
    .from("users")
    .select("id, username, phone, role, approved")
    .eq("auth_id", authUserId)
    .maybeSingle();

  if (error) {
    return {
      profile: null,
      error: "تعذر التحقق من بيانات الحساب في قاعدة البيانات: " + error.message,
    };
  }

  if (!data) {
    return {
      profile: null,
      error: "لم يتم العثور على ملف مستخدم مرتبط بهذا الحساب.",
    };
  }

  const profile: AppUserProfile = {
    id: data.id,
    username: String(data.username || "").trim(),
    phone: data.phone ? String(data.phone).trim() : null,
    role: String(data.role || "").trim().toLowerCase(),
    approved: Boolean(data.approved),
  };

  if (!profile.approved) {
    return {
      profile: null,
      error: "هذا الحساب غير مفعّل بعد. يرجى التواصل مع الإدارة للموافقة عليه.",
    };
  }

  if (!ALLOWED_ROLES.has(profile.role)) {
    return {
      profile: null,
      error: "ليس لديك صلاحية الدخول إلى هذا التطبيق (المسموح: مشرف، مدير، أدمن).",
    };
  }

  if (!profile.username) {
    profile.username = profile.phone || "مستخدم";
  }

  return { profile, error: null };
}

export async function signInWithSupabaseCredentials(
  identifier: string,
  password: string,
  rememberMe: boolean
): Promise<AppUserProfile> {
  if (!isSupabaseConfigured) {
    throw new Error("إعدادات الاتصال بقاعدة البيانات غير مكتملة.");
  }

  const cleanId = identifier.trim();
  const cleanPass = password;

  if (!cleanId || !cleanPass) {
    throw new Error("يرجى إدخال رقم الموبايل أو اسم المستخدم وكلمة المرور.");
  }

  setRememberMePreference(rememberMe);

  const email = await resolveLoginEmail(cleanId);

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: cleanPass,
  });

  if (error || !data.user) {
    const rawMsg = error?.message?.toLowerCase() || "";
    if (rawMsg.includes("invalid login credentials")) {
      throw new Error("بيانات الدخول أو كلمة المرور غير صحيحة.");
    }
    if (rawMsg.includes("email not confirmed")) {
      throw new Error("البريد الإلكتروني غير مؤكد لهذا الحساب.");
    }
    throw new Error(error?.message || "فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.");
  }

  const { profile, error: profileError } = await fetchAndValidateUserProfile(
    data.user.id
  );

  if (profileError || !profile) {
    await supabase.auth.signOut();
    throw new Error(profileError || "غير مصرح لك بالدخول.");
  }

  try {
    if (rememberMe) {
      localStorage.setItem(REMEMBERED_IDENTIFIER_KEY, cleanId);
    } else {
      localStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
    }
  } catch {
    // ignore storage errors
  }

  return profile;
}

/**
 * Verifies the currently signed-in user's password against Supabase Auth
 * using an ephemeral non-persistent client so the active session is untouched.
 */
export async function verifyCurrentUserPassword(
  password: string
): Promise<void> {
  if (!password) {
    throw new Error("يرجى إدخال كلمة المرور لتأكيد الحذف.");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.email) {
    throw new Error("تعذر التحقق من حسابك الحالي. يرجى إعادة تسجيل الدخول.");
  }

  const ephemeralClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { error } = await ephemeralClient.auth.signInWithPassword({
    email: user.email,
    password,
  });

  if (error) {
    const rawMsg = (error.message || "").toLowerCase();
    if (rawMsg.includes("invalid login credentials")) {
      throw new Error("كلمة المرور غير صحيحة. لم يتم تنفيذ الحذف.");
    }
    throw new Error("تعذر التحقق من كلمة المرور: " + error.message);
  }
}

