import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Phone,
  UserPlus,
} from "lucide-react";
import { ModalHeader } from "./ModalShell";
import {
  UI_BTN,
  UI_BTN_CANCEL,
  UI_INPUT,
  UI_MODAL_BACKDROP,
  UI_MODAL_FOOTER,
  UI_MODAL_SHELL,
} from "./surfaceStyles";
import {
  createUserAccount,
  MIN_PASSWORD_LENGTH,
  type UserAccountRow,
} from "../../utils/accountsApi";

interface CreateRepAccountModalProps {
  isOpen: boolean;
  initialName?: string;
  onClose: () => void;
  onCreated: (account: UserAccountRow) => void;
}

export const CreateRepAccountModal: React.FC<CreateRepAccountModalProps> = ({
  isOpen,
  initialName = "",
  onClose,
  onCreated,
}) => {
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [approved, setApproved] = useState(true);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setUsername(initialName.trim());
    setPhone("");
    setPassword("");
    setShowPassword(false);
    setApproved(true);
    setError("");
    setIsSaving(false);
  }, [isOpen, initialName]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (!isSaving) onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim();
    const cleanPhone = phone.trim();

    if (!cleanUsername) {
      setError("يرجى إدخال اسم المندوب.");
      return;
    }

    if (!/^[0-9+]{6,20}$/.test(cleanPhone.replace(/\s+/g, ""))) {
      setError("يرجى إدخال رقم موبايل صحيح.");
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`كلمة المرور يجب ألا تقل عن ${MIN_PASSWORD_LENGTH} أحرف.`);
      return;
    }

    setIsSaving(true);
    try {
      const created = await createUserAccount({
        username: cleanUsername,
        phone: cleanPhone,
        password,
        role: "rep",
        approved,
      });
      onCreated(created);
    } catch (err: any) {
      setError(err?.message || "تعذر إنشاء حساب المندوب في قاعدة البيانات.");
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className={`${UI_MODAL_BACKDROP} z-[110]`}
      dir="rtl"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <form onSubmit={handleSubmit} className={`${UI_MODAL_SHELL} max-w-md`} role="dialog" aria-modal="true">
        {/* Header */}
        <ModalHeader
          icon={<UserPlus className="w-4 h-4" />}
          iconBoxClassName="bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
          title="إضافة حساب مندوب جديد"
          subtitle="سيتم تسجيل الحساب بصلاحية «مندوب» وتحديده مباشرة"
          onClose={onClose}
          closeDisabled={isSaving}
        />

        {/* Form Body */}
        <div className="p-4 space-y-3.5">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              اسم المندوب (اسم المستخدم) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="مثال: أحمد محمد"
              autoFocus={!initialName.trim()}
              disabled={isSaving}
              className={`${UI_INPUT} w-full font-semibold disabled:opacity-60`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              رقم الموبايل <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                autoFocus={Boolean(initialName.trim())}
                disabled={isSaving}
                dir="ltr"
                className={`${UI_INPUT} w-full pr-9 pl-3 font-mono font-semibold text-right disabled:opacity-60 tabular-nums`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              كلمة المرور ({MIN_PASSWORD_LENGTH} أحرف على الأقل){" "}
              <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة مرور قوية"
                disabled={isSaving}
                dir="ltr"
                className={`${UI_INPUT} w-full pl-10 pr-3 font-semibold text-right disabled:opacity-60`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                tabIndex={-1}
                title={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer select-none">
            <div className="leading-tight">
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                تفعيل الحساب فورًا
              </span>
              <span className="block text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                السماح للمندوب بتسجيل الدخول مباشرة
              </span>
            </div>
            <input
              type="checkbox"
              checked={approved}
              onChange={(e) => setApproved(e.target.checked)}
              disabled={isSaving}
              className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
            />
          </label>

        </div>

        {/* Actions */}
        <div className={UI_MODAL_FOOTER} dir="rtl">
          <button
            type="submit"
            disabled={isSaving}
            className={`${UI_BTN} bg-blue-600 hover:bg-blue-700 text-white shadow-sm`}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>جاري الإنشاء...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                <span>إنشاء الحساب وتحديده</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className={UI_BTN_CANCEL}
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};
