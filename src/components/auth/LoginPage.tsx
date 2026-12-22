import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Eye,
  EyeOff,
  Lock,
  Moon,
  UserRound,
  Sun,
  AlertCircle,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { LightShippingLogo } from "../ui/LightShippingLogo";
import {
  AppUserProfile,
  REMEMBER_ME_KEY,
  REMEMBERED_IDENTIFIER_KEY,
  signInWithSupabaseCredentials,
} from "../../utils/supabaseClient";

interface LoginPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLoginSuccess: (profile: AppUserProfile) => void;
  externalError?: string;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  darkMode,
  onToggleDarkMode,
  onLoginSuccess,
  externalError = "",
}) => {
  const [identifier, setIdentifier] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBERED_IDENTIFIER_KEY) || "";
    } catch {
      return "";
    }
  });
  const [password, setPassword] = useState<string>("");
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return localStorage.getItem(REMEMBER_ME_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>(externalError);

  const displayedError = error || externalError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedIdentifier = identifier.trim();

    if (!cleanedIdentifier || !password) {
      setError("يرجى إدخال رقم الموبايل أو اسم المستخدم وكلمة المرور.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const profile = await signInWithSupabaseCredentials(
        cleanedIdentifier,
        password,
        rememberMe
      );
      onLoginSuccess(profile);
    } catch (err: any) {
      setError(err?.message || "تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200"
      dir="rtl"
    >
      <div className="flex items-center justify-end px-6 py-5">
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="تبديل المظهر"
          title="تبديل المظهر"
          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-6 shadow-sm"
        >
          <div className="space-y-3 text-center">
            <div className="flex justify-center">
              <LightShippingLogo />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                تسجيل الدخول
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                أدخل رقم الموبايل أو اسم المستخدم وكلمة المرور للمتابعة
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {displayedError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-bold leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{displayedError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="login-identifier"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                رقم الموبايل أو اسم المستخدم
              </label>
              <div className="relative">
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  dir="auto"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="أدخل رقم الموبايل أو اسم المستخدم"
                  disabled={isSubmitting}
                  className="w-full pr-10 pl-4 py-2.5 text-sm font-semibold text-right bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors disabled:opacity-60"
                  autoFocus
                />
                <UserRound className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                كلمة المرور
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="••••••"
                  disabled={isSubmitting}
                  className="w-full pr-10 pl-10 py-2.5 text-sm font-mono text-left bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors disabled:opacity-60"
                />
                <Lock className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  title={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer absolute left-2 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isSubmitting}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span>تذكرني</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-500/70 disabled:cursor-not-allowed active:scale-[0.99] text-white text-sm font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري التحقق...</span>
                </>
              ) : (
                <>
                  <span>دخول</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </main>
    </div>
  );
};
