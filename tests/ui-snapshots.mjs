// شبكة أمان لإعادة هيكلة App.tsx: يفتح التطبيق الحقيقي ببيانات وهمية (بدون اتصال بقاعدة البيانات)
// ويحفظ «بصمة» HTML لكل صفحة ونافذة رئيسية. بعد أي نقل للكود يجب أن تتطابق البصمات تمامًا.
//
// التشغيل (يحتاج خادم vite يعمل على المنفذ 8769 و playwright):
//   npx vite --port 8769 --host 127.0.0.1 &
//   NODE_PATH=$(npm root -g) node tests/ui-snapshots.mjs            # مقارنة بخط الأساس
//   NODE_PATH=$(npm root -g) node tests/ui-snapshots.mjs --update   # تحديث خط الأساس
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.LOK_URL || "http://127.0.0.1:8769/";
const BASELINE = path.join(here, "snapshots", "baseline.json");
const OUT = path.join(here, ".out");
const UPDATE = process.argv.includes("--update");
fs.mkdirSync(OUT, { recursive: true });

const REF = "ezplykexaagissypwltx";
const DAILY = "رحلة الاثنين 21-12-2026.xlsb";
const DAILY2 = "رحلة الثلاثاء 22-12-2026.xlsb";

const mkRow = (id, daily, o = {}) => ({
  id, m: `M${id}`, "اليومية": daily, "ارشيف": false,
  "كود الشحنة": `C${id}`, "اسم العميل": `عميل ${id}`, "العنوان": `شارع ${id}`, "الزون": id % 2 ? "المعادي" : "مدينة نصر",
  "المنتج": `منتج ${id}`, "الهاتف": `0100000${String(id).padStart(4, "0")}`, "هاتف بديل": null,
  "المبلغ": 100 * id, "الراسل": id % 2 ? "دلمي" : "ماركت سيل", "المندوب": id % 3 ? "ابراهيم" : "محمد",
  "الحالة": ["", "تم", "مؤجل", "الغاء", "قيد التوصيل", "شحن"][id % 6], "سبب الحالة": null, "المدفوع": id % 6 === 1 ? 100 * id : null,
  "التاريخ": "2026-12-21", "الصافي": null, "الشحن": 40, "تقفيل": null, "عمولة المندوب": null, "حدث": null, "الموظف": "admin",
  "ملاحظات": null, "نوع المندوب": null, ...o,
});
const rows = [
  ...Array.from({ length: 12 }, (_, i) => mkRow(i + 1, DAILY)),
  ...Array.from({ length: 5 }, (_, i) => mkRow(i + 20, DAILY2)),
  mkRow(40, "رحلة قديمة 01-12-2026.xlsb", { "ارشيف": true }),
];

const jwtPayload = Buffer.from(JSON.stringify({ sub: "u-1", exp: 4102444800, role: "authenticated" })).toString("base64url");
const session = {
  access_token: `x.${jwtPayload}.y`, refresh_token: "r", token_type: "bearer", expires_in: 999999, expires_at: 4102444800,
  user: { id: "u-1", aud: "authenticated", role: "authenticated", email: "admin@qqq.app", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" },
};
const profile = { id: 1, username: "admin", phone: "010", role: "admin", approved: true };
const usersList = [
  profile,
  { id: 2, username: "ابراهيم", phone: "011", role: "rep", approved: true, tracking_enabled: false, parent_id: null, created_at: "2026-01-01T00:00:00Z", last_seen: null, email: "011@qqq.app" },
];

async function newPage(browser, loggedIn, role = "admin") {
  const profileX = { ...profile, role };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "ar-EG", timezoneId: "Africa/Cairo", serviceWorkers: "block" });
  await ctx.addInitScript(({ loggedIn, REF, session }) => {
    let s = 12345; Math.random = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const fixed = new Date("2026-12-22T10:00:00Z").getTime(); const RD = Date;
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
    window.Date = FD;
    try { if (loggedIn) localStorage.setItem(`sb-${REF}-auth-token`, JSON.stringify(session)); localStorage.setItem("fatori_remember_me", "true"); } catch {}
  }, { loggedIn, REF, session });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*.supabase.co/**", async (route) => {
    const req = route.request(); const url = decodeURIComponent(req.url());
    const json = (body, status = 200, headers = {}) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "content-range", ...headers }, body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (/\/auth\/v1\/user/.test(url)) return json(session.user);
    if (/\/auth\/v1\//.test(url)) return json({});
    if (/\/rest\/v1\/rpc\//.test(url)) return json(null);
    if (/\/rest\/v1\/users/.test(url)) return json(/auth_id=eq/.test(url) ? [profileX] : usersList);
    if (process.env.DBG && /invoices/.test(url)) console.log("REQ", req.method(), url.slice(0, 260), JSON.stringify(req.headers()).match(/range[^,]*/g));
    if (/\/rest\/v1\/invoices/.test(url)) {
      if (req.method() === "PATCH" && /"ارشيف"/.test(req.postData() || "")) {
        const m = decodeURIComponent(url).match(/id=in\.\(([^)]*)\)/);
        return json((m ? m[1].split(",") : []).map((id) => ({ id: Number(id) })));
      }
      if (req.method() !== "GET") return json([]);
      let data = rows;
      const m = url.match(/اليومية"?=in\.\((.*?)\)(&|$)/);
      if (m) { const names = m[1].replace(/\+/g, " ").split(/","|,"|",|,/).map((x) => x.replace(/^"|"$/g, "")); data = rows.filter((r) => names.includes(r["اليومية"])); }
      if (/ارشيف=eq\.true/.test(url)) data = data.filter((r) => r["ارشيف"]);
      if (/ارشيف=not\.is\.true/.test(url)) data = data.filter((r) => !r["ارشيف"]);
      data = [...data].sort((a, b) => a.id - b.id);
      if (/select=id,"اليومية","ارشيف"|select=id%2C/.test(req.url()) || /select=id,"/.test(url)) data = data.map((r) => ({ id: r.id, "اليومية": r["اليومية"], "ارشيف": r["ارشيف"] }));
      return json(data, 200, { "content-range": `0-${Math.max(0, data.length - 1)}/${data.length}` });
    }
    return json([]);
  });
  await page.addStyleTag({ content: "" }).catch(() => {});
  return { page, ctx, errors };
}

const normalize = (html) => html
  .replace(/<script[^>]*><\/script>/g, "")
  .replace(/ style=""/g, "")
  .replace(/\s+/g, " ")
  .replace(/(id|for|aria-controls|aria-labelledby)="(:r[0-9a-z]*:|radix-[^"]*|headlessui-[^"]*)"/g, '$1="_"')
  .replace(/blob:[^"')]+/g, "blob:_")
  .replace(/data-react[^=]*="[^"]*"/g, "");

async function snap(page, name, results) {
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });
  await page.waitForTimeout(2200);
  const html = normalize(await page.evaluate(() => document.body.innerHTML));
  fs.writeFileSync(path.join(OUT, `${name}.html`), html);
  if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  results[name] = { sha1: createHash("sha1").update(html).digest("hex"), length: html.length };
}

const tryClick = async (page, text, opts = {}) => {
  const loc = opts.css ? page.locator(text).first() : page.getByText(text, { exact: opts.exact ?? false }).first();
  await loc.click({ timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(500);
};

(async () => {
  const browser = await chromium.launch();
  const results = {}; const allErrors = [];

  // 1) صفحة الدخول (بدون جلسة)
  {
    const { page, errors } = await newPage(browser, false);
    await page.goto(BASE, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(1500);
    await snap(page, "01-login", results); allErrors.push(...errors); await page.context().close();
  }

  // 2) باقي الصفحات بجلسة وهمية
  const { page, errors } = await newPage(browser, true);
  await page.goto(BASE, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(2500);
  await snap(page, "02-shipments-empty", results);

  await tryClick(page, "اختر اليومية");
  await snap(page, "03-daily-dropdown", results);
  await tryClick(page, DAILY);
  await tryClick(page, "تطبيق", { exact: true });
  await page.waitForTimeout(1500);
  if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, "04.png") });
  await snap(page, "04-shipments-daily", results);

  const search = page.locator('input[type="text"], input[type="search"]').first();
  await search.fill("عميل 3").catch(() => {}); await page.waitForTimeout(800);
  await snap(page, "05-shipments-search", results);
  await search.fill("").catch(() => {}); await page.waitForTimeout(500);

  // نوافذ تعتمد على تحديد صفوف
  await tryClick(page, '[title="تخصيص الفلاتر الجانبية"]', { css: true });
  await snap(page, "13-sidebar-config", results);
  await page.mouse.click(5, 450); await page.waitForTimeout(500);
  await page.locator('thead input[type="checkbox"]').first().check({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(600);
  await snap(page, "14-rows-selected", results);
  await tryClick(page, '[title="الاختيار بين مسح QR أو التحديث الجماعي للشحنات"]', { css: true });
  await snap(page, "15-bulk-chooser", results);
  await tryClick(page, "لصق القيم وتحديث الشحنات");
  await page.waitForTimeout(800);
  await snap(page, "16-bulk-update-modal", results);
  const bulkTa = page.locator("textarea").first();
  await bulkTa.fill("C1\nC3\nC5\nC7\nZZZ").catch(() => {}); await page.waitForTimeout(900);
  await snap(page, "18-bulk-code-matched", results);
  await tryClick(page, "حسب الهاتف");
  await page.waitForTimeout(500);
  const phoneIn = page.locator('[role="dialog"] input, input[dir="ltr"]').last();
  await phoneIn.fill("01000000004").catch(() => {}); await page.keyboard.press("Enter").catch(() => {}); await page.waitForTimeout(900);
  await snap(page, "19-bulk-phone-search", results);
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  await page.locator('[aria-label="إغلاق"]').first().click({ timeout: 800 }).catch(() => {});
  await page.mouse.click(5, 450); await page.waitForTimeout(500);
  await tryClick(page, '[title="حذف الشحنات المحددة (يتطلب كلمة المرور)"]', { css: true });
  await snap(page, "17-delete-confirm", results);
  await page.getByText("إلغاء", { exact: true }).first().click({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(500);
  await tryClick(page, '[title="أرشفة الشحنات المحددة"]', { css: true });
  await page.waitForTimeout(400);
  await snap(page, "17b-archive-confirm", results);
  await page.getByText("إلغاء", { exact: true }).first().click({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.locator('thead input[type="checkbox"]').first().uncheck({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(400);

  for (const [name, label] of [["06-columns-modal", '[title="تنسيق وترتيب الأعمدة"]'], ["07-analytics-modal", '[title="لوحة التحليلات"]'], ["08-stats-modal", '[title="خيارات ترتيب وعرض كروت الإحصائيات"]'], ["09-add-modal", '[title="إضافة شحنات باللصق أو من ملف إكسل"]']]) {
    await tryClick(page, label, { css: true });
    await snap(page, name, results);
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    await page.locator('[aria-label="إغلاق"]').first().click({ timeout: 800 }).catch(() => {});
    await page.waitForTimeout(500);
  }

  for (const [name, label] of [["10-history", "سجل التغييرات"], ["11-accounts", "إدارة الحسابات"], ["12-senders", "الأسعار والعمولات"]]) {
    await tryClick(page, label);
    await page.waitForTimeout(1200);
    await snap(page, name, results);
  }
  allErrors.push(...errors);

  // أرشفة ناجحة (في النهاية كي لا تتأثر بقية المشاهد بخروج الصفوف)
  await tryClick(page, "تسكين الشحنات");
  await page.waitForTimeout(1500);
  await page.locator('thead input[type="checkbox"]').first().check({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(400);
  await tryClick(page, '[title="أرشفة الشحنات المحددة"]', { css: true });
  await page.waitForTimeout(400);
  await tryClick(page, "تأكيد الأرشفة", { exact: false });
  await page.waitForTimeout(2000);
  await snap(page, "17c-archive-done", results);
  // 3) صلاحية المشرف: نافذة سبب «معلق»
  {
    const sup = await newPage(browser, true, "supervisor");
    const sp = sup.page;
    await sp.goto(BASE, { waitUntil: "domcontentloaded" }); await sp.waitForTimeout(2500);
    await snap(sp, "20-supervisor-empty", results);
    await tryClick(sp, 'button:has-text("اختر اليومية")', { css: true });
    await sp.waitForTimeout(800);
    await tryClick(sp, DAILY);
    await tryClick(sp, "تطبيق", { exact: true });
    await sp.waitForTimeout(1500);
    await sp.locator('thead input[type="checkbox"]').first().check({ timeout: 3000 }).catch(() => {});
    await sp.waitForTimeout(600);
    await snap(sp, "21-supervisor-selected", results);
    await tryClick(sp, '[title^="تحويل الشحنات المحددة إلى حالة معلق"]', { css: true });
    await snap(sp, "22-hold-modal", results);
    await tryClick(sp, "إلغاء", { exact: true });
    await sp.waitForTimeout(400);
    await tryClick(sp, "اختر الحالة...", { exact: true });
    await sp.waitForTimeout(400);
    await sp.locator('div[role="listbox"] button, ul button, [role="option"]').filter({ hasText: "مؤجل" }).first().click({ timeout: 3000 }).catch(() => {});
    await sp.waitForTimeout(400);
    await tryClick(sp, '[title="معاينة التعديلات قبل وبعد وتنفيذها"]', { css: true });
    await sp.waitForTimeout(800);
    await snap(sp, "23-bulk-confirm-preview", results);
    await tryClick(sp, "تأكيد وتنفيذ", { exact: false });
    await sp.waitForTimeout(2500);
    await snap(sp, "24-bulk-executed", results);
    await tryClick(sp, "إغلاق", { exact: true });
    await sp.waitForTimeout(500);
    await tryClick(sp, "تأكيد الإغلاق", { exact: true });
    await sp.waitForTimeout(500);
    await tryClick(sp, '[title^="تحويل الشحنات المحددة إلى حالة معلق"]', { css: true });
    await tryClick(sp, "تأكيد التعليق وتسجيل السبب", { exact: false });
    await sp.waitForTimeout(500);
    await snap(sp, "22b-hold-empty-error", results);
    await sp.locator("textarea").first().fill("سبب اختبار").catch(() => {});
    await tryClick(sp, "تأكيد التعليق وتسجيل السبب", { exact: false });
    await sp.waitForTimeout(2500);
    await snap(sp, "22c-hold-submitted", results);
    allErrors.push(...sup.errors);
  }
  await browser.close();

  const out = { generated: "fixed-clock 2026-12-22, seeded random", snapshots: results };
  if (UPDATE) { fs.writeFileSync(BASELINE, JSON.stringify(out, null, 2) + "\n"); console.log("baseline updated:", Object.keys(results).length, "snapshots"); }
  else {
    const base = JSON.parse(fs.readFileSync(BASELINE, "utf8")).snapshots; let bad = 0;
    for (const k of new Set([...Object.keys(base), ...Object.keys(results)])) {
      const ok = base[k] && results[k] && base[k].sha1 === results[k].sha1;
      console.log(ok ? "OK  " : "DIFF", k, results[k] ? results[k].length : "-", base[k] ? `(baseline ${base[k].length})` : "(new)");
      if (!ok) bad++;
    }
    if (bad) { console.log(`\n${bad} snapshot(s) differ. See tests/.out/*.html`); process.exitCode = 1; } else console.log("\nALL SNAPSHOTS MATCH");
  }
  if (allErrors.length) console.log("page errors:", allErrors.slice(0, 5));
})();
