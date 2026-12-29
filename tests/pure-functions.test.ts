// اختبارات للدوال الخالصة (بدون React). التشغيل: npx tsx tests/pure-functions.test.ts
// تثبّت السلوك الحالي؛ يجب أن تبقى ناجحة بعد أي نقل للكود.
import assert from "node:assert/strict";
import {
  toEnglishDigits,
  getEffectivePaidAmount,
  parseStrictNonNegativePrice,
  resolveAdjustedPrice,
  setPriceReasonOverride,
} from "../src/utils/helpers";

let n = 0;
const t = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log("ok  ", name);
};

t("toEnglishDigits: أرقام عربية وفارسية", () => {
  assert.equal(toEnglishDigits("٠١٢٣٤٥٦٧٨٩"), "0123456789");
  assert.equal(toEnglishDigits("۰۱۲۳"), "0123");
  assert.equal(toEnglishDigits(null), "");
  assert.equal(toEnglishDigits(15), "15");
});

t("parseStrictNonNegativePrice", () => {
  assert.deepEqual(parseStrictNonNegativePrice("0"), { valid: true, normalized: "0" });
  assert.deepEqual(parseStrictNonNegativePrice("٣٥٠"), { valid: true, normalized: "350" });
  assert.equal(parseStrictNonNegativePrice("").valid, false);
  assert.equal(parseStrictNonNegativePrice("-5").valid, false);
  assert.equal(parseStrictNonNegativePrice("1,500").valid, false);
  assert.equal(parseStrictNonNegativePrice("abc").valid, false);
});

t("getEffectivePaidAmount", () => {
  assert.equal(getEffectivePaidAmount({ adjustedPrice: "", amount: "500" }), 500);
  assert.equal(getEffectivePaidAmount({ adjustedPrice: "300", amount: "500" }), 300);
  assert.equal(getEffectivePaidAmount({ adjustedPrice: "0", amount: "500" }), 0);
  assert.ok(Number.isNaN(getEffectivePaidAmount({ adjustedPrice: "", amount: "" })));
});

t("resolveAdjustedPrice: قواعد المدفوع الموحدة", () => {
  setPriceReasonOverride("");
  // إلى تم ينسخ المبلغ
  assert.equal(resolveAdjustedPrice("قيد التوصيل", "تم", "500", "", undefined).adjustedPrice, "500");
  // إلى تعديل سعر/شحن بدون سعر يطلب نافذة
  assert.equal(resolveAdjustedPrice("قيد التوصيل", "تعديل سعر", "500", "", undefined).needsPricePrompt, true);
  assert.equal(resolveAdjustedPrice("قيد التوصيل", "شحن", "500", "", undefined).needsPricePrompt, true);
  // السعر المُدخل (مع الصفر) يُحفظ
  assert.equal(resolveAdjustedPrice("قيد التوصيل", "تعديل سعر", "500", "", "0").adjustedPrice, "0");
  assert.equal(resolveAdjustedPrice("قيد التوصيل", "شحن", "500", "", "٣٠٠").adjustedPrice, "300");
  // من حالة مدفوعة إلى أخرى يمسح المدفوع
  assert.equal(resolveAdjustedPrice("تم", "مؤجل", "500", "500", undefined).adjustedPrice, "");
  assert.equal(resolveAdjustedPrice("شحن", "الغاء", "500", "300", undefined).adjustedPrice, "");
  // من قيد التوصيل إلى مؤجل/الغاء لا ينسخ شيئًا
  assert.equal(resolveAdjustedPrice("قيد التوصيل", "مؤجل", "500", "", undefined).adjustedPrice, "");
  // السبب الاختياري يُنسخ إلى سبب الحالة
  setPriceReasonOverride("العميل دفع مسبقًا");
  assert.equal(resolveAdjustedPrice("قيد التوصيل", "شحن", "500", "", "0").statusReason, "العميل دفع مسبقًا");
  setPriceReasonOverride("");
});

console.log(`\n${n} test groups passed`);
