import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  Plus,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Clock,
  Shield,
  Phone,
  Eye,
  EyeOff,
  Loader2,
  UserRound,
} from "lucide-react";
import { AppUserProfile, isNumericIdentifier } from "../../utils/supabaseClient";
import {
  ROLE_OPTIONS,
  UserAccountRow,
  createUserAccount,
  deleteUserAccount,
  fetchUserAccounts,
  getRoleLabel,
  isPrivilegedRole,
  isRepRole,
  isSupervisorRole,
  normalizeRole,
  updateUserAccount,
} from "../../utils/accountsApi";
import {
  formatEnglishDate,
  formatEnglishNumber,
  formatEnglishTime,
  normalizeArabic,
} from "../../utils/helpers";

function formatLastSeenInfo(iso: string | null): {
  isOnline: boolean;
  label: string;
  exact: string | null;
} {
  if (!iso) {
    return { isOnline: false, label: "غير مسجل بعد", exact: null };
  }
  const dateObj = new Date(iso);
  if (Number.isNaN(dateObj.getTime())) {
    return { isOnline: false, label: "غير مسجل بعد", exact: null };
  }
  const diffMs = Math.max(0, Date.now() - dateObj.getTime());
  const diffMin = Math.floor(diffMs / 60000);
  const exact = `${formatEnglishDate(dateObj)} · ${formatEnglishTime(dateObj)}`;

  if (diffMin < 5) {
    return { isOnline: true, label: "متصل الآن", exact };
  }
  if (diffMin < 60) {
    return {
      isOnline: false,
      label: `منذ ${diffMin.toLocaleString("en-US")} دقيقة`,
      exact,
    };
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return {
      isOnline: false,
      label: `منذ ${diffHours.toLocaleString("en-US")} ساعة`,
      exact,
    };
  }
  const diffDays = Math.floor(diffHours / 24);
  return {
    isOnline: false,
    label: `منذ ${diffDays.toLocaleString("en-US")} يوم`,
    exact,
  };
}

interface AccountsPageProps {
  currentUser: AppUserProfile;
  onShowToast: (message: string) => void;
}

const ROLE_BADGE_CLASSES: Record<string, string> = {
  admin:
    "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60",
  manager:
    "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60",
  supervisor:
    "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
  rep:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
  user:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export const AccountsPage: React.FC<AccountsPageProps> = ({
  currentUser,
  onShowToast,
}) => {
  const [accounts, setAccounts] = useState<UserAccountRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "approved" | "pending">("all");

  // Add / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingAccount, setEditingAccount] = useState<UserAccountRow | null>(null);
  const [formUsername, setFormUsername] = useState<string>("");
  const [formPhone, setFormPhone] = useState<string>("");
  const [formEmail, setFormEmail] = useState<string>("");
  const [formPassword, setFormPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [formRole, setFormRole] = useState<string>("supervisor");
  const [formApproved, setFormApproved] = useState<boolean>(true);
  const [formError, setFormError] = useState<string>("");
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Quick approval toggle tracking
  const [togglingId, setTogglingId] = useState<number | string | null>(null);

  // Delete confirmation modal state
  const [pendingDelete, setPendingDelete] = useState<UserAccountRow | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const currentRole = normalizeRole(currentUser.role);
  const isManager = isPrivilegedRole(currentRole);
  const isSupervisor = isSupervisorRole(currentRole);
  const canCreateAccount = isManager || isSupervisor;

  const canManageAccount = useCallback(
    (account: UserAccountRow): boolean => {
      const isSelf = String(account.id) === String(currentUser.id);
      if (isManager) return true;
      if (isSupervisor) {
        return !isSelf && isRepRole(account.role);
      }
      return false;
    },
    [currentUser.id, isManager, isSupervisor]
  );

  const canDeleteAccount = useCallback(
    (account: UserAccountRow): boolean => {
      const isSelf = String(account.id) === String(currentUser.id);
      if (isSelf) return false;
      return canManageAccount(account);
    },
    [canManageAccount, currentUser.id]
  );

  const canToggleApproval = useCallback(
    (account: UserAccountRow): boolean => {
      const isSelf = String(account.id) === String(currentUser.id);
      if (isSelf && account.approved) return false;
      return canManageAccount(account);
    },
    [canManageAccount, currentUser.id]
  );

  const loadAccounts = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const rows = await fetchUserAccounts({ hidePrivileged: !isManager });
      setAccounts(rows);
    } catch (err: any) {
      setErrorMsg(err?.message || "تعذر تحميل الحسابات من قاعدة البيانات.");
    } finally {
      setIsLoading(false);
    }
  }, [isManager]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  // Defense-in-depth filter: non-managers never see admin/manager accounts
  const visibleAccounts = useMemo(() => {
    if (isManager) return accounts;
    return accounts.filter((acc) => !isPrivilegedRole(acc.role));
  }, [accounts, isManager]);

  useEffect(() => {
    if (!isManager && roleFilter !== "all" && isPrivilegedRole(roleFilter)) {
      setRoleFilter("all");
    }
  }, [isManager, roleFilter]);

  const stats = useMemo(() => {
    let approved = 0;
    let pending = 0;
    for (const acc of visibleAccounts) {
      if (acc.approved) approved++;
      else pending++;
    }
    return { total: visibleAccounts.length, approved, pending };
  }, [visibleAccounts]);

  const availableRoleOptions = useMemo(() => {
    const map = new Map<string, string>();
    ROLE_OPTIONS.forEach((opt) => {
      if (!isManager && isPrivilegedRole(opt.value)) return;
      map.set(opt.value, opt.label);
    });
    visibleAccounts.forEach((acc) => {
      const normalized = normalizeRole(acc.role);
      if (!normalized) return;
      if (!isManager && isPrivilegedRole(normalized)) return;
      if (!map.has(normalized)) {
        map.set(normalized, acc.role);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [visibleAccounts, isManager]);

  const formRoleOptions = useMemo(() => {
    if (isManager) return availableRoleOptions;
    if (isSupervisor) {
      return [{ value: "rep", label: getRoleLabel("rep") }];
    }
    return [];
  }, [availableRoleOptions, isManager, isSupervisor]);

  const filteredAccounts = useMemo(() => {
    const q = normalizeArabic(searchQuery.trim());
    return visibleAccounts.filter((acc) => {
      if (roleFilter !== "all" && acc.role !== roleFilter) return false;
      if (statusFilter === "approved" && !acc.approved) return false;
      if (statusFilter === "pending" && acc.approved) return false;
      if (!q) return true;
      const hay = normalizeArabic(
        `${acc.username} ${acc.phone || ""} ${acc.role} ${getRoleLabel(acc.role)} ${acc.id}`
      );
      return hay.includes(q);
    });
  }, [visibleAccounts, searchQuery, roleFilter, statusFilter]);

  const openAddModal = () => {
    if (!canCreateAccount) {
      onShowToast("ليس لديك صلاحية إضافة حسابات جديدة.");
      return;
    }
    setEditingAccount(null);
    setFormUsername("");
    setFormPhone("");
    setFormEmail("");
    setFormPassword("");
    setShowPassword(false);
    setFormRole(isManager ? "supervisor" : "rep");
    setFormApproved(true);
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditModal = (account: UserAccountRow) => {
    if (!canManageAccount(account)) {
      const isSelf = String(account.id) === String(currentUser.id);
      onShowToast(
        isSelf
          ? "لا يمكنك تعديل حسابك الشخصي."
          : "صلاحيتك تتيح تعديل حسابات المندوبين فقط."
      );
      return;
    }
    setEditingAccount(account);
    setFormUsername(account.username);
    setFormPhone(account.phone || "");
    setFormEmail("");
    setFormPassword("");
    setShowPassword(false);
    setFormRole(isManager ? account.role || "supervisor" : "rep");
    setFormApproved(account.approved);
    setFormError("");
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (isSaving) return;
    setIsFormOpen(false);
    setEditingAccount(null);
    setFormError("");
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const cleanUsername = formUsername.trim();
    const cleanPhone = formPhone.trim();

    if (!cleanUsername) {
      setFormError("يرجى إدخال اسم المستخدم.");
      return;
    }

    const effectiveRole = isManager ? normalizeRole(formRole) || "supervisor" : "rep";

    if (!isManager && isPrivilegedRole(effectiveRole)) {
      setFormError("ليس لديك صلاحية تعيين صلاحية مدير أو أدمن.");
      return;
    }

    if (editingAccount) {
      if (!canManageAccount(editingAccount)) {
        setFormError("ليس لديك صلاحية تعديل هذا الحساب.");
        return;
      }
    } else if (!canCreateAccount) {
      setFormError("ليس لديك صلاحية إنشاء حسابات جديدة.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingAccount) {
        const updated = await updateUserAccount(editingAccount.id, {
          username: cleanUsername,
          phone: cleanPhone,
          role: effectiveRole,
          approved: formApproved,
        });
        setAccounts((prev) =>
          prev.map((item) => (String(item.id) === String(updated.id) ? updated : item))
        );
        onShowToast(`تم تحديث حساب "${updated.username}" بنجاح`);
      } else {
        const created = await createUserAccount({
          username: cleanUsername,
          phone: cleanPhone,
          email: formEmail.trim() || undefined,
          password: formPassword || undefined,
          role: effectiveRole,
          approved: formApproved,
        });
        setAccounts((prev) => [...prev, created]);
        onShowToast(`تمت إضافة حساب "${created.username}" بنجاح`);
      }
      setIsFormOpen(false);
      setEditingAccount(null);
    } catch (err: any) {
      setFormError(err?.message || "حدث خطأ أثناء حفظ الحساب.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleApproved = async (account: UserAccountRow) => {
    const isSelf = String(account.id) === String(currentUser.id);
    if (!canToggleApproval(account)) {
      onShowToast(
        isSelf
          ? "لا يمكنك تعديل أو تعطيل حسابك الحالي."
          : "صلاحيتك تتيح تعديل حسابات المندوبين فقط."
      );
      return;
    }

    setTogglingId(account.id);
    try {
      const updated = await updateUserAccount(account.id, {
        username: account.username,
        phone: account.phone || "",
        role: isManager ? account.role : "rep",
        approved: !account.approved,
      });
      setAccounts((prev) =>
        prev.map((item) => (String(item.id) === String(updated.id) ? updated : item))
      );
      onShowToast(
        updated.approved
          ? `تم تفعيل حساب "${updated.username}"`
          : `تم تعطيل حساب "${updated.username}"`
      );
    } catch (err: any) {
      onShowToast(err?.message || "تعذر تغيير حالة الحساب.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    if (!canDeleteAccount(pendingDelete)) {
      const isSelf = String(pendingDelete.id) === String(currentUser.id);
      onShowToast(
        isSelf
          ? "لا يمكنك حذف حسابك الحالي أثناء تسجيل الدخول."
          : "صلاحيتك تتيح حذف حسابات المندوبين فقط."
      );
      setPendingDelete(null);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteUserAccount(pendingDelete.id);
      setAccounts((prev) =>
        prev.filter((item) => String(item.id) !== String(pendingDelete.id))
      );
      onShowToast(`تم حذف حساب "${pendingDelete.username}" بنجاح`);
      setPendingDelete(null);
    } catch (err: any) {
      onShowToast(err?.message || "تعذر حذف الحساب من قاعدة البيانات.");
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingDelete && !isDeleting) setPendingDelete(null);
        else if (isFormOpen && !isSaving) closeFormModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDelete, isDeleting, isFormOpen, isSaving]);

  const showOptionalEmailField =
    !editingAccount &&
    formPassword.length > 0 &&
    formPhone.trim().length > 0 &&
    !isNumericIdentifier(formPhone);

  return (
    <div className="flex-1 p-4 flex flex-col gap-3 max-w-[1440px] w-full mx-auto" dir="rtl">
      {/* Top Toolbar Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                إدارة الحسابات
              </h1>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {isManager
                  ? "عرض وإضافة وتعديل وحذف حسابات المستخدمين في قاعدة البيانات"
                  : isSupervisor
                  ? "عرض الحسابات (عدا المدير) — يمكنك إضافة وتعديل وحذف حسابات المندوبين فقط"
                  : "عرض الحسابات (عدا حسابات المدير)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                الكل: {formatEnglishNumber(stats.total)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 font-mono tabular-nums">
                مفعّل: {formatEnglishNumber(stats.approved)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 font-mono tabular-nums">
                غير مفعّل: {formatEnglishNumber(stats.pending)}
              </span>
            </div>

            <button
              type="button"
              onClick={loadAccounts}
              disabled={isLoading}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              title="تحديث قائمة الحسابات"
              aria-label="تحديث"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-blue-600" : ""}`} />
            </button>

            {canCreateAccount && (
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isSupervisor ? "إضافة مندوب" : "إضافة حساب"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter Buttons */}
        <div className="flex flex-col gap-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالاسم أو رقم الموبايل أو الصلاحية..."
                className="w-full pr-9 pl-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
              />
            </div>

            {/* Status Filter Buttons */}
            <div
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
              role="group"
              aria-label="تصفية حسب الحالة"
            >
              {(
                [
                  { value: "all", label: "كل الحالات", count: stats.total, activeCls: "bg-blue-600 text-white shadow-sm" },
                  { value: "approved", label: "مفعّل", count: stats.approved, activeCls: "bg-emerald-600 text-white shadow-sm" },
                  { value: "pending", label: "غير مفعّل", count: stats.pending, activeCls: "bg-amber-600 text-white shadow-sm" },
                ] as const
              ).map((opt) => {
                const active = statusFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatusFilter(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      active
                        ? opt.activeCls
                        : "text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums leading-none ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-slate-200/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {formatEnglishNumber(opt.count)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Role Filter Buttons */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="تصفية حسب الصلاحية"
          >
            <button
              type="button"
              onClick={() => setRoleFilter("all")}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                roleFilter === "all"
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <span>كل الصلاحيات</span>
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums leading-none ${
                  roleFilter === "all"
                    ? "bg-white/25 text-white"
                    : "bg-slate-200/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                }`}
              >
                {formatEnglishNumber(visibleAccounts.length)}
              </span>
            </button>

            {availableRoleOptions.map((opt) => {
              const active = roleFilter === opt.value;
              const roleCount = visibleAccounts.filter((a) => a.role === opt.value).length;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRoleFilter(opt.value)}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                      : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums leading-none ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-slate-200/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {formatEnglishNumber(roleCount)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Accounts List Separated by Role */}
      <div className="flex-1 flex flex-col gap-4">
        {isLoading ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm py-16 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs font-extrabold">جاري تحميل الحسابات من قاعدة البيانات...</p>
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm py-14 px-6 flex flex-col items-center justify-center gap-3 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              تعذر تحميل الحسابات
            </h3>
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400 max-w-md leading-relaxed">
              {errorMsg}
            </p>
            <button
              type="button"
              onClick={loadAccounts}
              className="mt-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm py-14 px-6 flex flex-col items-center justify-center gap-2 text-center">
            <Users className="w-10 h-10 text-slate-300 dark:text-slate-700" />
            <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
              {visibleAccounts.length === 0
                ? "لا توجد حسابات مسجلة"
                : "لا توجد حسابات مطابقة للبحث أو التصفية"}
            </h3>
          </div>
        ) : (
          (() => {
            const roleOrder = ["admin", "manager", "supervisor", "rep", "user"];
            const groups = new Map<string, UserAccountRow[]>();
            filteredAccounts.forEach((acc) => {
              const key = acc.role || "user";
              const list = groups.get(key) || [];
              list.push(acc);
              groups.set(key, list);
            });
            const orderedRoles = Array.from(groups.keys()).sort((a, b) => {
              const ia = roleOrder.indexOf(a);
              const ib = roleOrder.indexOf(b);
              if (ia !== -1 && ib !== -1) return ia - ib;
              if (ia !== -1) return -1;
              if (ib !== -1) return 1;
              return a.localeCompare(b, "ar");
            });

            return orderedRoles.map((roleKey) => {
              const roleAccounts = groups.get(roleKey) || [];
              const roleClass =
                ROLE_BADGE_CLASSES[roleKey] || ROLE_BADGE_CLASSES.user;

              return (
                <section
                  key={roleKey}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
                >
                  {/* Role Group Header */}
                  <div className="px-4 py-2.5 bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold ${roleClass}`}
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>{getRoleLabel(roleKey)}</span>
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-mono font-extrabold tabular-nums">
                      {formatEnglishNumber(roleAccounts.length)} حساب
                    </span>
                  </div>

                  {/* Separated Account Cards Grid */}
                  <div className="p-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {roleAccounts.map((acc) => {
                      const isSelf = String(acc.id) === String(currentUser.id);
                      const allowEdit = canManageAccount(acc);
                      const allowDelete = canDeleteAccount(acc);
                      const allowToggle = canToggleApproval(acc);
                      return (
                        <div
                          key={String(acc.id)}
                          className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-950/40 p-3.5 flex flex-col gap-3 hover:border-blue-300 dark:hover:border-blue-700/70 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                                <UserRound className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                                    {acc.username || "—"}
                                  </span>
                                  {isSelf && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold shrink-0">
                                      أنت
                                    </span>
                                  )}
                                </div>
                                <div
                                  className="mt-0.5 inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-600 dark:text-slate-300"
                                  dir="ltr"
                                >
                                  <Phone className="w-3 h-3 text-slate-400" />
                                  <span>{acc.phone || "—"}</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleApproved(acc)}
                              disabled={togglingId === acc.id || !allowToggle}
                              title={
                                isSelf && acc.approved
                                  ? "لا يمكن تعطيل حسابك الحالي"
                                  : !allowToggle
                                  ? isSelf
                                    ? "لا يمكنك تعديل حسابك الشخصي"
                                    : "يمكن للمشرف تعديل حالة حسابات المندوبين فقط"
                                  : acc.approved
                                  ? "اضغط لتعطيل الحساب"
                                  : "اضغط لتفعيل الحساب"
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-extrabold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shrink-0 ${
                                acc.approved
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60"
                                  : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                              }`}
                            >
                              {togglingId === acc.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : acc.approved ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              <span>{acc.approved ? "مفعّل" : "غير مفعّل"}</span>
                            </button>
                          </div>

                          {/* Last Seen Info */}
                          {(() => {
                            const lastSeen = formatLastSeenInfo(acc.last_seen);
                            return (
                              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-[11px]">
                                <span className="inline-flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300 shrink-0">
                                  <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${
                                      lastSeen.isOnline
                                        ? "bg-emerald-500 animate-pulse"
                                        : lastSeen.exact
                                        ? "bg-slate-400 dark:bg-slate-500"
                                        : "bg-slate-300 dark:bg-slate-600"
                                    }`}
                                  />
                                  <span>آخر ظهور:</span>
                                </span>
                                <div className="flex flex-col items-end min-w-0">
                                  <span
                                    className={`font-extrabold truncate ${
                                      lastSeen.isOnline
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : lastSeen.exact
                                        ? "text-slate-700 dark:text-slate-200"
                                        : "text-slate-400 dark:text-slate-500"
                                    }`}
                                  >
                                    {lastSeen.label}
                                  </span>
                                  {lastSeen.exact && (
                                    <span
                                      className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums"
                                      dir="ltr"
                                    >
                                      {lastSeen.exact}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(acc)}
                              disabled={!allowEdit}
                              className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              title={
                                allowEdit
                                  ? "تعديل الحساب"
                                  : isSelf
                                  ? "لا يمكنك تعديل حسابك الشخصي"
                                  : "يمكن للمشرف تعديل حسابات المندوبين فقط"
                              }
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>تعديل</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (!allowDelete) return;
                                setPendingDelete(acc);
                              }}
                              disabled={!allowDelete}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              title={
                                allowDelete
                                  ? "حذف الحساب"
                                  : isSelf
                                  ? "لا يمكنك حذف حسابك الحالي"
                                  : "يمكن للمشرف حذف حسابات المندوبين فقط"
                              }
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>حذف</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            });
          })()
        )}
      </div>

      {/* Add / Edit Account Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[130] flex items-center justify-center p-4"
          dir="rtl"
          onClick={closeFormModal}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                {editingAccount ? (
                  <>
                    <Pencil className="w-4 h-4 text-blue-600" />
                    <span>تعديل حساب</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-blue-600" />
                    <span>إضافة حساب جديد</span>
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 font-bold flex items-start gap-2 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block font-extrabold text-slate-700 dark:text-slate-200">
                  اسم المستخدم *
                </label>
                <input
                  type="text"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  placeholder="مثال: أحمد محمد"
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-extrabold text-slate-700 dark:text-slate-200">
                  رقم الموبايل
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                />
              </div>

              {!editingAccount && (
                <div className="space-y-1.5">
                  <label className="block font-extrabold text-slate-700 dark:text-slate-200">
                    كلمة المرور (اختيارية لإنشاء حساب دخول)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      dir="ltr"
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      placeholder="6 أحرف على الأقل"
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer"
                      aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
                    عند إدخال كلمة مرور ورقم موبايل، يُنشأ حساب الدخول عبر Supabase Auth تلقائياً بصيغة{" "}
                    <span className="font-mono">رقم_الموبايل@qqq.app</span> دون حفظ كلمة المرور في الجدول.
                  </p>
                </div>
              )}

              {showOptionalEmailField && (
                <div className="space-y-1.5">
                  <label className="block font-extrabold text-slate-700 dark:text-slate-200">
                    البريد الإلكتروني (للدخول)
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block font-extrabold text-slate-700 dark:text-slate-200">
                  الصلاحية / الدور
                </label>
                <select
                  value={isManager ? formRole : "rep"}
                  onChange={(e) => setFormRole(e.target.value)}
                  disabled={!isManager}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  {formRoleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {isSupervisor && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                    صلاحيتك كمشرف تتيح إنشاء وتعديل حسابات المندوبين فقط.
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formApproved}
                  onChange={(e) => setFormApproved(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="font-extrabold text-slate-800 dark:text-slate-100">
                  حساب مفعّل (يسمح له بتسجيل الدخول)
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold cursor-pointer disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingAccount ? "حفظ التعديلات" : "إضافة الحساب"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[135] flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => !isDeleting && setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  تأكيد حذف الحساب
                </h3>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  هل أنت متأكد من حذف حساب{" "}
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    «{pendingDelete.username}»
                  </span>{" "}
                  من جدول المستخدمين؟ سيُمنع من الدخول إلى التطبيق بعد الحذف.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>تأكيد الحذف</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
