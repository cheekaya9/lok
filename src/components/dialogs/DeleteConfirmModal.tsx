import { UI_MODAL_BACKDROP, UI_MODAL_SHELL, UI_INPUT, UI_MODAL_FOOTER, UI_BTN, UI_BTN_CANCEL } from "../ui/surfaceStyles";
import { motion } from "motion/react";
import { ModalHeader } from "../ui/ModalShell";
import { Trash2, Lock, EyeOff, Eye, AlertCircle, Loader2 } from "lucide-react";
import React from "react";

export interface DeleteConfirmModalProps {
  isVerifyingDeletePassword: boolean;
  setIsDeleteConfirmOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setDeletePassword: React.Dispatch<React.SetStateAction<string>>;
  setDeletePasswordError: React.Dispatch<React.SetStateAction<string>>;
  executeBulkDelete: () => Promise<void>;
  selectedRowIds: Set<number>;
  showDeletePassword: boolean;
  deletePassword: string;
  deletePasswordError: string;
  setShowDeletePassword: React.Dispatch<React.SetStateAction<boolean>>;
}

export function DeleteConfirmModal({
  isVerifyingDeletePassword,
  setIsDeleteConfirmOpen,
  setDeletePassword,
  setDeletePasswordError,
  executeBulkDelete,
  selectedRowIds,
  showDeletePassword,
  deletePassword,
  deletePasswordError,
  setShowDeletePassword,
}: DeleteConfirmModalProps) {
  return (
    <div
      className={`${UI_MODAL_BACKDROP} z-[125]`}
      onClick={() => {
        if (!isVerifyingDeletePassword) {
          setIsDeleteConfirmOpen(false);
          setDeletePassword("");
          setDeletePasswordError("");
        }
      }}
      dir="rtl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.12 }}
        onClick={(e) => e.stopPropagation()}
        className={`${UI_MODAL_SHELL} max-w-md text-right`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeBulkDelete();
          }}
        >
          <ModalHeader
            icon={<Trash2 className="w-4 h-4" />}
            iconBoxClassName="bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300"
            title="تأكيد حذف الشحنات المحددة"
            subtitle="تحقق من كلمة المرور قبل الحذف من قاعدة البيانات"
            closeLabel="اغلاق"
            closeDisabled={isVerifyingDeletePassword}
            onClose={() => {
              setIsDeleteConfirmOpen(false);
              setDeletePassword("");
              setDeletePasswordError("");
            }}
          />
    
          <div className="p-4 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="font-bold">
              هل أنت متأكد من حذف{" "}
              <span className="font-mono text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/40">
                {selectedRowIds.size.toLocaleString("en-US")}
              </span>{" "}
              شحنة من قاعدة البيانات؟
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              سيتم حذف الشحنات من قاعدة البيانات أولاً على دفعات، ولن تُزال من الجدول إلا بعد التحقق الكامل من الحذف بأمان.
            </p>
    
            {/* Password verification field */}
            <div className="pt-2 space-y-1.5">
              <label
                htmlFor="delete-confirm-password"
                className="block text-[11.5px] font-extrabold text-slate-800 dark:text-slate-200"
              >
                أدخل كلمة مرور حسابك لتأكيد الحذف
              </label>
              <div className="relative">
                <input
                  id="delete-confirm-password"
                  type={showDeletePassword ? "text" : "password"}
                  autoComplete="current-password"
                  dir="ltr"
                  autoFocus
                  disabled={isVerifyingDeletePassword}
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    if (deletePasswordError) setDeletePasswordError("");
                  }}
                  placeholder="••••••"
                  className={`${UI_INPUT} w-full pr-10 pl-10 text-sm font-mono text-left focus:ring-rose-500/30 focus:border-rose-500 disabled:opacity-60`}
                />
                <Lock className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowDeletePassword((prev) => !prev)}
                  aria-label={showDeletePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showDeletePassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
    
            {deletePasswordError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-[11px] font-bold text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{deletePasswordError}</span>
              </div>
            )}
          </div>
    
          <div className={UI_MODAL_FOOTER}>
            <button
              type="submit"
              disabled={isVerifyingDeletePassword || !deletePassword.trim()}
              className={`${UI_BTN} bg-rose-600 hover:bg-rose-700 text-white shadow-sm`}
            >
              {isVerifyingDeletePassword ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري التحقق من كلمة المرور...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>تأكيد الحذف ({selectedRowIds.size.toLocaleString("en-US")})</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isVerifyingDeletePassword}
              onClick={() => {
                setIsDeleteConfirmOpen(false);
                setDeletePassword("");
                setDeletePasswordError("");
              }}
              className={UI_BTN_CANCEL}
            >
              إلغاء
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
