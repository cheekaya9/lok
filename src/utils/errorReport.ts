// نافذة الأخطاء: تعرض تفاصيل أي خطأ برمجي أو خطأ قاعدة بيانات مع زر «نسخ التفاصيل».
// لا تُخزّن شيئًا ولا تقرأ كلمات المرور. كل خطأ يظهر مرة واحدة في الجلسة (حد أقصى 20).
import { supabase, SUPABASE_URL } from "./supabaseClient";

const MAX_REPORTS = 20;
let reported = 0;
const seen = new Set<string>();

async function currentUser(): Promise<string> {
  return supabase.auth
    .getSession()
    .then((r) => r.data.session?.user?.email || "غير مسجّل الدخول")
    .catch(() => "غير معروف");
}

function copyText(text: string): Promise<boolean> {
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0;top:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => fallback()
    );
  }
  return Promise.resolve(fallback());
}

function showDialog(text: string) {
  document.getElementById("lok-error-report")?.remove();
  const overlay = document.createElement("div");
  overlay.id = "lok-error-report";
  overlay.dir = "rtl";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit";
  const box = document.createElement("div");
  box.style.cssText =
    "background:#1e293b;color:#f1f5f9;border-radius:14px;max-width:560px;width:100%;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.4)";
  const title = document.createElement("div");
  title.textContent = "حدث خطأ في البرنامج";
  title.style.cssText = "font-weight:800;font-size:15px;margin-bottom:6px;color:#fca5a5";
  const hint = document.createElement("div");
  hint.textContent = "اضغط «نسخ التفاصيل» وأرسلها للمطوّر.";
  hint.style.cssText = "font-size:12px;color:#cbd5e1;margin-bottom:10px";
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.dir = "ltr";
  area.style.cssText =
    "width:100%;height:220px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:8px;font-size:11px;font-family:monospace;resize:none;box-sizing:border-box";
  const row = document.createElement("div");
  row.style.cssText = "display:flex;gap:8px;margin-top:10px";
  const status = document.createElement("span");
  status.style.cssText = "font-size:12px;align-self:center;color:#86efac";
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.textContent = "نسخ التفاصيل";
  copyBtn.style.cssText =
    "flex:1;min-height:38px;border:0;border-radius:10px;background:#3b82f6;color:#fff;font-weight:700;cursor:pointer";
  copyBtn.onclick = () => {
    void copyText(text).then((ok) => {
      status.textContent = ok ? "تم النسخ" : "تعذّر النسخ، حدّد النص يدويًا";
      if (!ok) {
        area.focus();
        area.select();
      }
    });
  };
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = "إغلاق";
  closeBtn.style.cssText =
    "min-height:38px;padding:0 16px;border:1px solid #475569;border-radius:10px;background:transparent;color:#e2e8f0;font-weight:700;cursor:pointer";
  closeBtn.onclick = () => overlay.remove();
  row.append(copyBtn, closeBtn);
  box.append(title, hint, area, row, status);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
}

export async function reportError(kind: string, message: string, extra: Record<string, string> = {}) {
  try {
    if (/ResizeObserver loop/.test(message)) return;
    const key = `${kind}|${message}|${extra["العملية"] || ""}`;
    if (seen.has(key) || reported >= MAX_REPORTS) return;
    seen.add(key);
    reported++;
    const lines = [
      "=== تقرير خطأ ===",
      `النوع: ${kind}`,
      `الوقت: ${new Date().toISOString()}`,
      `المستخدم: ${await currentUser()}`,
      `المكان: ${location.pathname}${location.hash}`,
      `المتصفح: ${navigator.userAgent}`,
      `الرسالة: ${message}`,
      ...Object.entries(extra).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    ];
    showDialog(lines.join("\n"));
  } catch {
    // لا نكسر البرنامج بسبب نافذة الأخطاء نفسها
  }
}

function describe(err: unknown): { message: string; stack: string } {
  if (!err) return { message: "خطأ غير معروف", stack: "" };
  if (typeof err === "string") return { message: err, stack: "" };
  const e = err as { message?: string; stack?: string };
  return { message: e.message || String(err), stack: (e.stack || "").slice(0, 1500) };
}

let installed = false;

export function installErrorReport() {
  if (installed || typeof window === "undefined") return;
  installed = true;

  window.addEventListener("error", (e) => {
    const d = describe(e.error || e.message);
    void reportError("خطأ برمجي", d.message, {
      الملف: e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : "",
      التتبع: d.stack,
    });
  });
  window.addEventListener("unhandledrejection", (e) => {
    const d = describe(e.reason);
    void reportError("خطأ غير معالج (Promise)", d.message, { التتبع: d.stack });
  });

  // أخطاء قاعدة البيانات: نفحص ردود الخادم الفاشلة لطلبات Supabase REST/RPC.
  const origFetch = window.fetch.bind(window);
  const base = (SUPABASE_URL || "").replace(/\/+$/, "");
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const res = await origFetch(input, init);
    try {
      if (!res.ok && base) {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.startsWith(base) && url.includes("/rest/v1/") && res.status !== 401) {
          const method = (init?.method || (typeof input === "object" && "method" in input ? input.method : "GET")).toUpperCase();
          void res
            .clone()
            .json()
            .catch(() => ({}))
            .then((j: { code?: string; message?: string; details?: string; hint?: string }) => {
              if (j.code === "PGRST116") return;
              const u = new URL(url);
              const path = u.pathname.replace(/^.*\/rest\/v1\//, "");
              const target = path.startsWith("rpc/") ? `دالة (RPC): ${path.slice(4)}` : `جدول: ${path}`;
              void reportError("خطأ قاعدة بيانات", `[${j.code || res.status}] ${j.message || res.statusText}`, {
                العملية: `${method} | ${target}`,
                الشروط: decodeURIComponent(u.search).slice(0, 300),
                التفاصيل: j.details || "",
                التلميح: j.hint || "",
                "رمز HTTP": String(res.status),
              });
            });
        }
      }
    } catch {
      // نتجاهل أي فشل في الفحص نفسه
    }
    return res;
  };
}
