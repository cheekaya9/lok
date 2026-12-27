import React, { Suspense, lazy, useState, useEffect, useMemo, useRef, useDeferredValue, useCallback } from "react";
import { createPortal } from "react-dom";
import type * as XLSX from "xlsx";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  FileSpreadsheet,
  FileText,
  UploadCloud,
  Download,
  Save,
  Plus,
  RefreshCw,
  History,
  QrCode,
  Moon,
  Sun,
  BarChart3,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Trash2,
  Columns,
  User,
  MapPin,
  Activity,
  Phone,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Printer,
  Tag,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Clock,
  ArrowUpRight,
  Check,
  X,
  Smartphone,
  CheckSquare,
  Square,
  HelpCircle,
  Copy,
  Settings,
  ChevronUp,
  Coins,
  Hash,
  UserCheck,
  UserMinus,
  PhoneOff,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Truck,
  CalendarCheck2,
  XCircle,
  Banknote,
  Users,
  ArrowDownToLine,
  Ship,
  Scale,
  LogOut,
  PaintBucket,
  Type,
  RotateCcw,
  UserX,
  PauseCircle,
  Filter,
  Package,
  Eye,
  EyeOff,
  Lock,
  Loader2,
  Wifi,
  WifiOff,
  GripHorizontal
} from "lucide-react";

import { InvoiceRow, ActionHistoryEntry, HistoryActionType, ColumnConfig } from "./types";
import type { UnifiedImportConfirmPayload } from "./components/dialogs/UnifiedImportModal";
import type { AddPastedDataPayload } from "./components/dialogs/AddDataModal";
import type { BulkChangePreviewItem } from "./components/dialogs/BulkConfirmModal";
import { StatusDropdown } from "./components/ui/StatusDropdown";
import { ColumnValueControl, type ColumnOption } from "./components/ui/ColumnValueControl";
import { RepAccountDropdown } from "./components/ui/RepAccountDropdown";
import { CreateRepAccountModal } from "./components/ui/CreateRepAccountModal";
import { LightShippingLogo } from "./components/ui/LightShippingLogo";
import { DailyFilterBar } from "./components/filters/DailyFilterBar";
import type {
  EditConfirmChangeItem,
  PendingTableEditConfirm,
} from "./components/dialogs/EditConfirmModal";
import type {
  PendingPriceInputState,
  PriceInputModalItem,
} from "./components/dialogs/PriceInputModal";
import type { DeleteProgressState } from "./components/dialogs/DeleteProgressModal";
import type {
  BulkUpdateProgressItem,
  BulkUpdateProgressState,
} from "./components/dialogs/BulkUpdateProgressModal";

const MobileScanner = lazy(() =>
  import("./components/MobileScanner").then((m) => ({ default: m.MobileScanner }))
);
const AnalyticsModal = lazy(() =>
  import("./components/analytics/AnalyticsModal").then((m) => ({ default: m.AnalyticsModal }))
);
const ColumnsModal = lazy(() =>
  import("./components/dialogs/ColumnsModal").then((m) => ({ default: m.ColumnsModal }))
);
const HistoryPage = lazy(() =>
  import("./components/history/HistoryPage").then((m) => ({ default: m.HistoryPage }))
);
const StatCardsModal = lazy(() =>
  import("./components/dialogs/StatCardsModal").then((m) => ({ default: m.StatCardsModal }))
);
const SupervisorModal = lazy(() =>
  import("./components/dialogs/SupervisorModal").then((m) => ({ default: m.SupervisorModal }))
);
const GenCodeModal = lazy(() =>
  import("./components/dialogs/GenCodeModal").then((m) => ({ default: m.GenCodeModal }))
);
const UnifiedImportModal = lazy(() =>
  import("./components/dialogs/UnifiedImportModal").then((m) => ({ default: m.UnifiedImportModal }))
);
const AddDataModal = lazy(() =>
  import("./components/dialogs/AddDataModal").then((m) => ({ default: m.AddDataModal }))
);
const ExcelUpsertModal = lazy(() =>
  import("./components/dialogs/ExcelUpsertModal").then((m) => ({ default: m.ExcelUpsertModal }))
);
const BulkConfirmModal = lazy(() =>
  import("./components/dialogs/BulkConfirmModal").then((m) => ({ default: m.BulkConfirmModal }))
);
const AccountsPage = lazy(() =>
  import("./components/accounts/AccountsPage").then((m) => ({ default: m.AccountsPage }))
);
const SenderShippingPage = lazy(() =>
  import("./components/senders/SenderShippingPage").then((m) => ({ default: m.SenderShippingPage }))
);
const EditConfirmModal = lazy(() =>
  import("./components/dialogs/EditConfirmModal").then((m) => ({ default: m.EditConfirmModal }))
);
const PriceInputModal = lazy(() =>
  import("./components/dialogs/PriceInputModal").then((m) => ({ default: m.PriceInputModal }))
);
const DeleteProgressModal = lazy(() =>
  import("./components/dialogs/DeleteProgressModal").then((m) => ({ default: m.DeleteProgressModal }))
);
const BulkUpdateProgressModal = lazy(() =>
  import("./components/dialogs/BulkUpdateProgressModal").then((m) => ({
    default: m.BulkUpdateProgressModal,
  }))
);
import { LoginPage } from "./components/auth/LoginPage";
import {
  AppUserProfile,
  fetchAndValidateUserProfile,
  supabase,
  verifyCurrentUserPassword,
} from "./utils/supabaseClient";
import {
  fetchUserAccounts,
  isPrivilegedRole,
  isRepRole,
  isSupervisorRole,
  touchUserLastSeen,
  type UserAccountRow,
} from "./utils/accountsApi";
import {
  applyRepCommissionRates,
  applySenderShippingRates,
  loadRepCommissionOptions,
  loadRepCommissionRates,
  loadSenderShippingOptions,
  loadSenderShippingRates,
  saveRepCommissionOptions,
  saveRepCommissionRates,
  saveSenderShippingOptions,
  saveSenderShippingRates,
  type SenderShippingMap,
  type SenderShippingOptions,
} from "./utils/senderShipping";
import {
  BULK_UPDATE_BATCH_SIZE,
  DELETE_BATCH_SIZE,
  DailyArchiveMode,
  DailySummaries,
  deleteInvoicesByIdsVerified,
  fetchDailySummaries,
  fetchInvoicesByDailies,
  fetchRawInvoicesByIds,
  insertInvoiceRow,
  insertRawInvoiceRow,
  isAbortError,
  sortDailySummaryItems,
  updateInvoiceFields,
  updateInvoicesBatchVerified,
  verifyInvoicesStillExist,
  verifyInvoicesUpdatedInDb,
} from "./utils/invoicesApi";
import {
  NUMERIC_DB_COLUMNS,
  ROW_TO_DB_COLUMNS,
  parseNumericValue,
  rowToDb,
} from "./utils/invoiceMapper";
import { exportShipmentsToPdf } from "./utils/pdfExport";
const QrModal = lazy(() =>
  import("./components/qr/QrModal").then((m) => ({ default: m.QrModal }))
);
const AiAssistantModal = lazy(() =>
  import("./components/ai/AiAssistantModal").then((m) => ({ default: m.AiAssistantModal }))
);
import {
  normalizeArabic,
  normalizePhone,
  buildSearchIndex,
  formatCurrency,
  formatEnglishDate,
  formatEnglishTime,
  formatHistoryEntryDate,
  formatHistoryEntryTime,
  UNIFIED_STATUSES,
  getUnifiedStatus,
  getEffectivePaidAmount,
  setPriceReasonOverride,
  getInitialSuggestedPrice,
  isPricePromptStatus,
  resolveAdjustedPrice
} from "./utils/helpers";
import { EXCEL_ACCEPT_ATTRIBUTE } from "./utils/excelAccept";
import type { SheetMetadata } from "./utils/excelImport";
import type { CellColorStyle, ImportedRowStyleData } from "./utils/excelStyles";
import {
  enhanceWorkbookBytesWithExcelTable,
  uint8ToBase64,
} from "./utils/xlsxTableEnhance";

import { isTauriAvailable, exportExcelFilesToDesktop, openExportFolder, invokeTauri } from "./utils/tauriExport";
import { enableDraggableModals } from "./utils/enableDraggableModals";

const MIN_BULK_PHONE_DIGITS = 4;
const BULK_MODAL_INITIAL_VISIBLE_ROWS = 200;
const EXCEL_ROW_ORDER_STORAGE_KEY = "lok_excel_row_order_by_daily";

const readExcelRowOrderMap = (): Record<string, string[]> => {
  try {
    const raw = localStorage.getItem(EXCEL_ROW_ORDER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, string[]>;
  } catch {
    return {};
  }
};

const saveExcelRowOrderForDailies = (
  incomingOrderByDaily: Record<string, string[]>,
  opts: { replaceExisting: boolean }
) => {
  try {
    const current = readExcelRowOrderMap();
    const next: Record<string, string[]> = { ...current };

    Object.entries(incomingOrderByDaily).forEach(([rawDaily, rawCodes]) => {
      const daily = rawDaily.trim();
      if (!daily || !Array.isArray(rawCodes) || rawCodes.length === 0) return;

      const cleanedIncoming: string[] = [];
      const incomingSeen = new Set<string>();
      for (const c of rawCodes) {
        const code = String(c ?? "").trim();
        if (code && !incomingSeen.has(code)) {
          incomingSeen.add(code);
          cleanedIncoming.push(code);
        }
      }
      if (cleanedIncoming.length === 0) return;

      if (opts.replaceExisting || !Array.isArray(next[daily]) || next[daily].length === 0) {
        next[daily] = cleanedIncoming;
      } else {
        const existing = next[daily];
        const existingSet = new Set(existing);
        const merged = [...existing];
        for (const code of cleanedIncoming) {
          if (!existingSet.has(code)) {
            existingSet.add(code);
            merged.push(code);
          }
        }
        next[daily] = merged;
      }
    });

    localStorage.setItem(EXCEL_ROW_ORDER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Non-fatal: ignore localStorage quota or serialization errors
  }
};

const sortRowsByExcelOrder = (
  rows: InvoiceRow[],
  dailiesOrder?: string[]
): InvoiceRow[] => {
  if (rows.length <= 1) return rows;
  const orderMap = readExcelRowOrderMap();

  const dailyRank = new Map<string, number>();
  if (dailiesOrder && dailiesOrder.length > 0) {
    dailiesOrder.forEach((d, idx) => {
      const trimmed = d.trim();
      if (trimmed && !dailyRank.has(trimmed)) dailyRank.set(trimmed, idx);
    });
  }

  let hasAnySavedOrder = false;
  const codeRankByDaily = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const daily = (row.daily || "").trim();
    if (!daily || codeRankByDaily.has(daily)) continue;
    const savedCodes = orderMap[daily];
    if (Array.isArray(savedCodes) && savedCodes.length > 0) {
      hasAnySavedOrder = true;
      const codeMap = new Map<string, number>();
      savedCodes.forEach((c, idx) => {
        if (!codeMap.has(c)) codeMap.set(c, idx);
      });
      codeRankByDaily.set(daily, codeMap);
    } else {
      codeRankByDaily.set(daily, new Map<string, number>());
    }
  }

  if (!hasAnySavedOrder) return rows;

  const indexed = rows.map((row, originalIdx) => {
    const daily = (row.daily || "").trim();
    const code = (row.code || "").trim();
    const dRank = dailyRank.get(daily) ?? Number.MAX_SAFE_INTEGER;
    const codeMap = codeRankByDaily.get(daily);
    const cRank = codeMap?.get(code);
    return {
      row,
      originalIdx,
      dRank,
      cRank: cRank !== undefined ? cRank : Number.MAX_SAFE_INTEGER,
    };
  });

  indexed.sort((a, b) => {
    if (dailyRank.size > 1 && a.dRank !== b.dRank) return a.dRank - b.dRank;
    if (a.cRank !== b.cRank) return a.cRank - b.cRank;
    return a.originalIdx - b.originalIdx;
  });

  return indexed.map((item) => item.row);
};

const ARABIC_DIGIT_REGEX = /[\u0660-\u0669\u06f0-\u06f9]/g;
const NON_DIGIT_REGEX = /[^\d]/g;

const normalizeSearchDigits = (value: string): string => {
  if (!value) return "";
  return value
    .replace(ARABIC_DIGIT_REGEX, (d) => {
      const code = d.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    })
    .replace(NON_DIGIT_REGEX, "");
};

const renderHighlightedPhoneFast = (
  rawPhone: string,
  sortedDigitTerms: string[]
): React.ReactNode => {
  const value = String(rawPhone ?? "").trim();
  if (!value) return <span className="text-slate-400">-</span>;
  if (sortedDigitTerms.length === 0) return value;

  const matched = sortedDigitTerms.find((term) => value.includes(term));
  if (matched) {
    const rawIdx = value.indexOf(matched);
    return (
      <>
        {value.slice(0, rawIdx)}
        <mark className="px-0.5 rounded bg-amber-200 dark:bg-amber-800/70 text-amber-950 dark:text-amber-100 font-black">
          {value.slice(rawIdx, rawIdx + matched.length)}
        </mark>
        {value.slice(rawIdx + matched.length)}
      </>
    );
  }

  // Fallback for Arabic-Indic digits or separated formatting (e.g. spaces/dashes)
  const normValue = value.replace(ARABIC_DIGIT_REGEX, (d) => {
    const code = d.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
  const matchedNorm = sortedDigitTerms.find((term) => normValue.includes(term));
  if (matchedNorm) {
    const rawIdx = normValue.indexOf(matchedNorm);
    return (
      <>
        {value.slice(0, rawIdx)}
        <mark className="px-0.5 rounded bg-amber-200 dark:bg-amber-800/70 text-amber-950 dark:text-amber-100 font-black">
          {value.slice(rawIdx, rawIdx + matchedNorm.length)}
        </mark>
        {value.slice(rawIdx + matchedNorm.length)}
      </>
    );
  }

  return (
    <span className="px-1 py-0.5 rounded bg-amber-100/90 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200">
      {value}
    </span>
  );
};

// Default columns definitions
const INITIAL_COLUMNS: ColumnConfig[] = [
  { key: "quickRep", label: "تعيين سريع", visible: true, width: 130 },
  { key: "m", label: "m", visible: true, width: 60 },
  { key: "customerName", label: "اسم العميل", visible: true, width: 180 },
  { key: "address", label: "العنوان", visible: false, width: 220 },
  { key: "zone", label: "الزون", visible: true, width: 130 },
  { key: "product", label: "المنتج", visible: true, width: 140 },
  { key: "phone", label: "الهاتف", visible: true, width: 120 },
  { key: "altPhone", label: "هاتف بديل", visible: true, width: 120 },
  { key: "amount", label: "المبلغ", visible: true, width: 90 },
  { key: "sender", label: "الراسل", visible: true, width: 140 },
  { key: "code", label: "كود الشحنة", visible: true, width: 155 },
  { key: "rep", label: "المندوب", visible: true, width: 140 },
  { key: "status", label: "الحالة", visible: true, width: 130 },
  { key: "statusReason", label: "سبب الحالة", visible: false, width: 140 },
  { key: "adjustedPrice", label: "المدفوع", visible: false, width: 130 },
  { key: "date", label: "التاريخ", visible: false, width: 120 },
  { key: "repCommission", label: "عمولة المندوب", visible: false, width: 110 },
  { key: "net", label: "الصافي", visible: false, width: 90 },
  { key: "shipping", label: "الشحن", visible: false, width: 90 },
  { key: "closing", label: "التقفيل", visible: false, width: 100 },
  { key: "daily", label: "اليومية", visible: false, width: 90 },
  { key: "employeeName", label: "الموظف", visible: false, width: 120 },
  { key: "event", label: "حدث", visible: false, width: 120 }
];

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#6366f1"];

interface DebouncedInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: string;
  onChange: (val: string) => void;
  debounce?: number;
}

const DebouncedInput: React.FC<DebouncedInputProps> = ({
  value: initialValue,
  onChange,
  debounce = 150,
  ...props
}) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value);
    }, debounce);

    return () => clearTimeout(timeout);
  }, [value, onChange, debounce]);

  return (
    <input {...props} value={value} onChange={e => setValue(e.target.value)} />
  );
};

export interface StatCardConfig {
  key: string;
  label: string;
  visible: boolean;
}

const DELIVERY_STATUS_KEYS = [
  "pendingDelivery",
  "done",
  "adjusted",
  "shipping",
  "cancel",
  "deferred",
  "majash",
  "pendingHold",
];

const FINANCIAL_CARD_KEYS = [
  "paid",
  "repCommission",
  "afterCommission",
  "tawreed",
  "amountCol",
  "shippingTotal",
  "net",
];

const FRAME_STAT_KEYS = [...DELIVERY_STATUS_KEYS, ...FINANCIAL_CARD_KEYS];

const INITIAL_STAT_CARDS: StatCardConfig[] = [
  { key: "total", label: "إجمالي الشحنات", visible: true },
  { key: "filtered", label: "المطابق للبحث", visible: true },
  { key: "withRep", label: "بمندوب", visible: true },
  { key: "withoutRep", label: "بدون مندوب", visible: true },
  { key: "duplicate", label: "مكرر هاتف/هاتف بديل", visible: true },
  { key: "withoutPhone", label: "بدون هاتف", visible: true },
  { key: "withoutAmount", label: "بدون مبلغ", visible: true },
  { key: "duplicateCode", label: "كود مكرر", visible: true },
  { key: "pendingDelivery", label: "قيد التوصيل", visible: true },
  { key: "done", label: "تم", visible: true },
  { key: "adjusted", label: "تعديل سعر", visible: true },
  { key: "shipping", label: "شحن", visible: true },
  { key: "cancel", label: "الغاء", visible: true },
  { key: "deferred", label: "مؤجل", visible: true },
  { key: "majash", label: "مجاش", visible: true },
  { key: "pendingHold", label: "معلق", visible: true },
  { key: "paid", label: "المدفوع", visible: true },
  { key: "repCommission", label: "عمولة المندوب", visible: true },
  { key: "afterCommission", label: "بعد خصم العمولة", visible: true },
  { key: "tawreed", label: "التوريد", visible: true },
  { key: "amountCol", label: "المبلغ", visible: true },
  { key: "shippingTotal", label: "الشحن", visible: true },
  { key: "net", label: "الصافي", visible: true },
];

export default function App() {
  // Mobile scanner routing bypass
  const queryParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const isMobileMode = queryParams.get("mode") === "mobile";
  const mobileSession = queryParams.get("session") || "";
  const mobileRepName = queryParams.get("rep") || "";

  if (isMobileMode) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-sm font-bold" dir="rtl">جاري تحميل الماسح...</div>}>
        <MobileScanner session={mobileSession} repName={mobileRepName} />
      </Suspense>
    );
  }

  // Core Data State
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [sourceFilePath, setSourceFilePath] = useState<string>("");
  const [isStatCardsModalOpen, setIsStatCardsModalOpen] = useState<boolean>(false);
  const [isStatsExpanded, setIsStatsExpanded] = useState<boolean>(() => {
    return localStorage.getItem("fatori_stats_expanded") !== "false";
  });
  const [isHoldModalOpen, setIsHoldModalOpen] = useState<boolean>(false);
  const [holdReasonInput, setHoldReasonInput] = useState<string>("");
  const [holdReasonError, setHoldReasonError] = useState<string>("");
  const [isSubmittingHold, setIsSubmittingHold] = useState<boolean>(false);
  
  const [statCardsConfig, setStatCardsConfig] = useState<StatCardConfig[]>(() => {
    const saved = localStorage.getItem("fatori_stat_cards_config");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as StatCardConfig[];
        // Merge with initial to ensure all required fields are present and preserve order
        const merged = INITIAL_STAT_CARDS.map(initObj => {
          const found = parsed.find(p => p.key === initObj.key);
          return found ? { ...initObj, visible: found.visible } : initObj;
        });
        const ordered = [...parsed.filter(p => INITIAL_STAT_CARDS.some(i => i.key === p.key))];
        INITIAL_STAT_CARDS.forEach(i => {
          if (!ordered.some(o => o.key === i.key)) {
            if (i.key === "duplicateCode") {
              const withoutAmtIdx = ordered.findIndex(o => o.key === "withoutAmount");
              if (withoutAmtIdx !== -1) {
                ordered.splice(withoutAmtIdx + 1, 0, i);
                return;
              }
            }
            ordered.push(i);
          }
        });
        return ordered.map(item => {
          const initObj = INITIAL_STAT_CARDS.find(i => i.key === item.key)!;
          return { ...initObj, visible: item.visible };
        });
      } catch (e) {
        return INITIAL_STAT_CARDS;
      }
    }
    return INITIAL_STAT_CARDS;
  });

  const [authUser, setAuthUser] = useState<AppUserProfile | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string>("");
  const isAuthenticated = authUser !== null;
  const userRole = (authUser?.role || "").trim().toLowerCase();
  const canDeleteShipments = userRole === "manager" || userRole === "admin";
  const canCreateRepAccount = isPrivilegedRole(userRole) || isSupervisorRole(userRole);
  const [activePage, setActivePage] = useState<"shipments" | "history" | "accounts" | "senders">("shipments");
  const [senderShippingRates, setSenderShippingRates] = useState<SenderShippingMap>(() =>
    loadSenderShippingRates()
  );
  const [senderShippingOptions, setSenderShippingOptions] = useState<SenderShippingOptions>(() =>
    loadSenderShippingOptions()
  );

  const handleUpdateSenderShippingRates = useCallback((next: SenderShippingMap) => {
    setSenderShippingRates(next);
    saveSenderShippingRates(next);
  }, []);

  const handleUpdateSenderShippingOptions = useCallback((next: SenderShippingOptions) => {
    setSenderShippingOptions(next);
    saveSenderShippingOptions(next);
  }, []);

  const [repCommissionRates, setRepCommissionRates] = useState<SenderShippingMap>(() =>
    loadRepCommissionRates()
  );
  const [repCommissionOptions, setRepCommissionOptions] = useState<SenderShippingOptions>(() =>
    loadRepCommissionOptions()
  );

  const handleUpdateRepCommissionRates = useCallback((next: SenderShippingMap) => {
    setRepCommissionRates(next);
    saveRepCommissionRates(next);
  }, []);

  const handleUpdateRepCommissionOptions = useCallback((next: SenderShippingOptions) => {
    setRepCommissionOptions(next);
    saveRepCommissionOptions(next);
  }, []);

  const handleApplyRateUpdatesToLoadedInvoices = useCallback(
    (mode: "senders" | "reps", updatedById: Map<number, string>) => {
      if (updatedById.size === 0) return;
      const field: "shipping" | "repCommission" = mode === "reps" ? "repCommission" : "shipping";
      setInvoices((prev) => {
        let changed = false;
        const next = prev.map((row) => {
          if (row.archive === "true") return row;
          const newVal = updatedById.get(row._id);
          if (newVal === undefined) return row;
          if (String(row[field] ?? "").trim() === newVal) return row;
          changed = true;
          const updatedRow: InvoiceRow = {
            ...row,
            [field]: newVal,
          };
          updatedRow._search = buildSearchIndex(updatedRow);
          return updatedRow;
        });
        return changed ? next : prev;
      });
    },
    []
  );

  // Daily filter & Supabase live loading states (persisted in localStorage)
  const DAILY_MODE_STORAGE_KEY = "lok_daily_mode";
  const SELECTED_DAILIES_STORAGE_KEY = "lok_selected_dailies";

  const [dailySummaries, setDailySummaries] = useState<DailySummaries>({
    active: [],
    archived: [],
  });
  const [dailyMode, setDailyMode] = useState<DailyArchiveMode>(() => {
    try {
      const saved = localStorage.getItem(DAILY_MODE_STORAGE_KEY);
      return saved === "archived" ? "archived" : "active";
    } catch {
      return "active";
    }
  });
  const [selectedDailies, setSelectedDailies] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(SELECTED_DAILIES_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        : [];
    } catch {
      return [];
    }
  });
  const [isSummariesLoading, setIsSummariesLoading] = useState<boolean>(false);
  const [isDataLoading, setIsDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string>("");

  const loadAbortRef = useRef<AbortController | null>(null);
  const loadSeqRef = useRef<number>(0);

  const availableDailies = useMemo(() => {
    const names = new Set<string>();
    dailySummaries.active.forEach((item) => names.add(item.daily));
    dailySummaries.archived.forEach((item) => names.add(item.daily));
    return sortDailySummaryItems(
      Array.from(names).map((daily) => ({ daily, count: 0 }))
    ).map((item) => item.daily);
  }, [dailySummaries]);

  const persistDailySelection = useCallback(
    (mode: DailyArchiveMode, dailies: string[]) => {
      try {
        localStorage.setItem(DAILY_MODE_STORAGE_KEY, mode);
        localStorage.setItem(SELECTED_DAILIES_STORAGE_KEY, JSON.stringify(dailies));
      } catch {
        // ignore storage quota errors
      }
    },
    []
  );

  useEffect(() => {
    persistDailySelection(dailyMode, selectedDailies);
  }, [dailyMode, selectedDailies, persistDailySelection]);

  const cancelActiveLoad = useCallback(() => {
    if (loadAbortRef.current) {
      loadAbortRef.current.abort();
      loadAbortRef.current = null;
    }
    loadSeqRef.current += 1;
  }, []);

  // Pending safe upsert payload (shared by Excel import & pasted data)
  const [pendingUpsert, setPendingUpsert] = useState<{
    sourceLabel: string;
    rawRows: InvoiceRow[];
    originalRows?: InvoiceRow[];
    defaultDaily: string;
    importedRowStyles?: Map<number, ImportedRowStyleData>;
  } | null>(null);

  const [employeeName, setEmployeeName] = useState<string>("");
  const supervisorNameRef = useRef<string>("");

  const handleLoginSuccess = (profile: AppUserProfile) => {
    setAuthError("");
    setAuthUser(profile);
    setEmployeeName(profile.username);
    supervisorNameRef.current = profile.username;
  };

  const handleLogout = async () => {
    cancelActiveLoad();
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore signOut errors
    }
    setAuthUser(null);
    setActivePage("shipments");
    setEmployeeName("");
    supervisorNameRef.current = "";
    setInvoices([]);
    setDailySummaries({ active: [], archived: [] });
    setFileName("");
    setDataError("");
    setIsDataLoading(false);
    setIsSummariesLoading(false);
    setSelectedRowIds(new Set());
    setModifiedCells({});
  };

  const [isSupervisorModalOpen, setIsSupervisorModalOpen] = useState<boolean>(false);
  const [tempSupervisorName, setTempSupervisorName] = useState<string>("");
  const [supervisorPendingAction, setSupervisorPendingAction] = useState<(() => void) | null>(null);

  const runWithSupervisor = (action: () => void) => {
    const currentName = supervisorNameRef.current.trim();
    if (!currentName || currentName === "مشرف") {
      setTempSupervisorName("");
      setSupervisorPendingAction(() => action);
      setIsSupervisorModalOpen(true);
    } else {
      action();
    }
  };

  const [pendingWorkbook, setPendingWorkbook] = useState<{
    workbook: XLSX.WorkBook;
    rawBytes: Uint8Array;
    sheets: SheetMetadata[];
    fileName: string;
    sourcePath: string;
    resetFiltersOnConfirm: boolean;
  } | null>(null);

  const [isGenCodeModalOpen, setIsGenCodeModalOpen] = useState<boolean>(false);
  const [genCodeTargetCount, setGenCodeTargetCount] = useState<number>(0);
  const [isGenCodeAlert, setIsGenCodeAlert] = useState<boolean>(false);
  const [genCodeSuccessCount, setGenCodeSuccessCount] = useState<number>(0);

  const handleUnifiedImportConfirm = async (payload: UnifiedImportConfirmPayload) => {
    if (!pendingWorkbook) return;
    const {
      fileName: importedFileName,
      workbook: importedWorkbook,
      rawBytes: importedBytes,
    } = pendingWorkbook;

    setPendingWorkbook(null);

    let importedRowStyles: Map<number, ImportedRowStyleData> | undefined;
    try {
      const [{ buildColumnIndexFieldMap }, { extractExcelStylesForInvoices }] = await Promise.all([
        import("./utils/excelImport"),
        import("./utils/excelStyles"),
      ]);
      const colIdxToField = buildColumnIndexFieldMap(
        importedWorkbook,
        payload.sheetName,
        payload.headerRowIndex
      );
      const extracted = await extractExcelStylesForInvoices(
        importedBytes,
        importedFileName,
        payload.sheetName,
        colIdxToField,
        payload.parsedInvoices
      );
      if (extracted.size > 0) {
        importedRowStyles = extracted;
      }
    } catch {
      // Non-fatal: continue importing data even if style extraction fails
    }

    const { rows: rowsWithShipping, appliedCount: shippingAppliedCount } = applySenderShippingRates(
      payload.parsedInvoices,
      senderShippingRates,
      senderShippingOptions
    );
    const { rows: rowsWithRates, appliedCount: commissionAppliedCount } = applyRepCommissionRates(
      rowsWithShipping,
      repCommissionRates,
      repCommissionOptions
    );
    if (shippingAppliedCount > 0 || commissionAppliedCount > 0) {
      const parts: string[] = [];
      if (shippingAppliedCount > 0) {
        parts.push(`الشحن لـ ${shippingAppliedCount.toLocaleString("en-US")} شحنة`);
      }
      if (commissionAppliedCount > 0) {
        parts.push(`عمولة المندوب لـ ${commissionAppliedCount.toLocaleString("en-US")} شحنة`);
      }
      showToast(`تم التطبيق التلقائي: ${parts.join(" • ")}`);
    }

    setPendingUpsert({
      sourceLabel: `ملف إكسل: ${importedFileName} (${payload.sheetName})`,
      rawRows: rowsWithRates,
      originalRows: payload.parsedInvoices,
      defaultDaily: payload.dailyName.trim(),
      importedRowStyles,
    });
  };

  const handleUnifiedImportCancel = () => {
    setPendingWorkbook(null);
  };

  const handleConfirmAddPastedData = async (payload: AddPastedDataPayload) => {
    setIsAddDataModalOpen(false);
    const { rows: rowsWithShipping, appliedCount: shippingAppliedCount } = applySenderShippingRates(
      payload.rows,
      senderShippingRates,
      senderShippingOptions
    );
    const { rows: rowsWithRates, appliedCount: commissionAppliedCount } = applyRepCommissionRates(
      rowsWithShipping,
      repCommissionRates,
      repCommissionOptions
    );
    if (shippingAppliedCount > 0 || commissionAppliedCount > 0) {
      const parts: string[] = [];
      if (shippingAppliedCount > 0) {
        parts.push(`الشحن لـ ${shippingAppliedCount.toLocaleString("en-US")} شحنة`);
      }
      if (commissionAppliedCount > 0) {
        parts.push(`عمولة المندوب لـ ${commissionAppliedCount.toLocaleString("en-US")} شحنة`);
      }
      showToast(`تم التطبيق التلقائي: ${parts.join(" • ")}`);
    }
    setPendingUpsert({
      sourceLabel: `لصق يدوي (${rowsWithRates.length} صف)`,
      rawRows: rowsWithRates,
      originalRows: payload.rows,
      defaultDaily: payload.dailyName.trim(),
    });
  };

  // Unified File Opening flow (Native Picker first, fallback to input type="file")
  const handleOpenFileFlow = async () => {
    if (isTauriAvailable()) {
      try {
        setIsLoading(true);
        setLoadProgress(10);
        const result = await invokeTauri<any>("pick_and_read_file");
        if (result) {
          setLoadProgress(30);
          const { path, name, base64_data } = result;
          
          // Decode base64 to Uint8Array
          const binaryString = window.atob(base64_data);
          const len = binaryString.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          
          setLoadProgress(60);
          const { readWorkbookFromBytes, extractSheetsMetadata } = await import("./utils/excelImport");
          const workbook = readWorkbookFromBytes(bytes, name);
          const sheets = extractSheetsMetadata(workbook);

          setLoadProgress(100);
          setIsLoading(false);
          setPendingWorkbook({
            workbook,
            rawBytes: bytes,
            sheets,
            fileName: name,
            sourcePath: path,
            resetFiltersOnConfirm: false,
          });
          return;
        } else {
          setIsLoading(false);
          return;
        }
      } catch (err: any) {
        console.warn("Tauri file picker failed, falling back to browser picker:", err);
      }
    }
    
    // Fallback
    setIsLoading(false);
    fileInputRef.current?.click();
  };

  // Every edit persists directly to Supabase; Ctrl+S triggers a refresh/sync notice.
  const saveChangesDirect = async () => {
    showToast("جميع التعديلات تُحفظ تلقائياً في قاعدة البيانات");
  };

  const [isCachedFile, setIsCachedFile] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState<boolean>(false);
  const [tauriExportResult, setTauriExportResult] = useState<any | null>(null);
  const [showTauriSuccessAlert, setShowTauriSuccessAlert] = useState<boolean>(false);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("theme") === "dark";
  });

  // Keep supervisorNameRef synchronized with authenticated user's username
  useEffect(() => {
    supervisorNameRef.current = employeeName;
  }, [employeeName]);

  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    return localStorage.getItem("fatori_search_query") || "";
  });
  const [selectedSenderFilters, setSelectedSenderFilters] = useState<string[]>(() => {
    const saved = localStorage.getItem("fatori_selected_sender_filters");
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedRepFilters, setSelectedRepFilters] = useState<string[]>(() => {
    const saved = localStorage.getItem("fatori_selected_rep_filters");
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedStatusFilters, setSelectedStatusFilters] = useState<string[]>(() => {
    const saved = localStorage.getItem("fatori_selected_status_filters");
    return saved ? JSON.parse(saved) : [];
  });
  const [activeStatTab, setActiveStatTab] = useState<string>(() => {
    const saved = localStorage.getItem("fatori_active_stat_tab") || "all";
    return saved === "amount" ? "all" : saved;
  });
  const [pulsingStatCardKey, setPulsingStatCardKey] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Sync Search & Filter states to storage (debounced to keep typing instant)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem("fatori_search_query", searchQuery);
      } catch {
        // ignore storage quota errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    localStorage.setItem("fatori_selected_sender_filters", JSON.stringify(selectedSenderFilters));
  }, [selectedSenderFilters]);

  useEffect(() => {
    localStorage.setItem("fatori_selected_rep_filters", JSON.stringify(selectedRepFilters));
  }, [selectedRepFilters]);

  useEffect(() => {
    localStorage.setItem("fatori_selected_status_filters", JSON.stringify(selectedStatusFilters));
  }, [selectedStatusFilters]);

  useEffect(() => {
    localStorage.setItem("fatori_active_stat_tab", activeStatTab);
  }, [activeStatTab]);

  // Column configurations State
  const [colConfigs, setColConfigs] = useState<ColumnConfig[]>(() => {
    const saved = localStorage.getItem("fatori_columns_config");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Preserve saved column order while ensuring newly defined columns appear
          const merged: ColumnConfig[] = [];
          const seen = new Set<string>();
          for (const p of parsed) {
            const match = INITIAL_COLUMNS.find((c) => c.key === p?.key);
            if (match && !seen.has(match.key)) {
              seen.add(match.key);
              merged.push({
                ...match,
                visible: typeof p.visible === "boolean" ? p.visible : match.visible,
                width: typeof p.width === "number" ? p.width : match.width,
              });
            }
          }
          INITIAL_COLUMNS.forEach((col, idx) => {
            if (!seen.has(col.key)) {
              if (col.key === "quickRep") {
                merged.unshift(col);
              } else {
                merged.splice(Math.min(idx, merged.length), 0, col);
              }
            }
          });
          return merged;
        }
      } catch (e) {}
    }
    return INITIAL_COLUMNS;
  });
  const [activeColFilterDropdown, setActiveColFilterDropdown] = useState<string | null>(null);
  const activeColFilterBtnRef = useRef<HTMLButtonElement | null>(null);
  const [colFilterPopoverStyle, setColFilterPopoverStyle] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [colFilterSearch, setColFilterSearch] = useState<string>("");
  const [colFilters, setColFilters] = useState<Record<string, string[]>>(() => {
    const saved = localStorage.getItem("fatori_col_filters");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Record<string, string[]>;
        const cleaned: Record<string, string[]> = {};
        Object.entries(parsed || {}).forEach(([k, v]) => {
          if (Array.isArray(v) && v.length > 0) {
            cleaned[k] = v;
          }
        });
        return cleaned;
      } catch (e) {}
    }
    return {};
  });
  const [sortConfig, setSortConfig] = useState<{
    colKey: string;
    direction: "asc" | "desc";
  } | null>(null);
  const [bgColorFilter, setBgColorFilter] = useState<string | null>(null);
  const [textColorFilter, setTextColorFilter] = useState<string | null>(null);

  const computeColFilterPopoverPos = useCallback((btn: HTMLButtonElement | null) => {
    if (!btn) return null;
    const POPUP_WIDTH = 264;
    const margin = 8;
    const btnRect = btn.getBoundingClientRect();
    const tableRect = tableContainerRef.current?.getBoundingClientRect();

    const minLeft = Math.max(margin, (tableRect ? tableRect.left : 0) + margin);
    const maxRight = Math.min(
      window.innerWidth - margin,
      (tableRect ? tableRect.right : window.innerWidth) - margin
    );
    const availableWidth = maxRight - minLeft;
    const width = Math.min(POPUP_WIDTH, Math.max(220, availableWidth));

    let left = btnRect.right - width;
    if (availableWidth >= width) {
      left = Math.min(Math.max(left, minLeft), maxRight - width);
    } else {
      left = Math.min(
        Math.max(left, margin),
        Math.max(margin, window.innerWidth - width - margin)
      );
    }

    const tableTop = tableRect ? Math.max(margin, tableRect.top + margin) : margin;
    const tableBottom = tableRect
      ? Math.min(window.innerHeight - margin, tableRect.bottom - margin)
      : window.innerHeight - margin;

    let top = Math.max(tableTop, btnRect.bottom + 6);
    let maxHeight = Math.min(440, tableBottom - top);

    if (maxHeight < 220) {
      const viewportBottom = window.innerHeight - margin;
      top = Math.max(margin, Math.min(top, viewportBottom - 260));
      maxHeight = Math.min(440, Math.max(180, viewportBottom - top));
    }

    return { top, left, width, maxHeight };
  }, []);

  // Close column filter popup on outside click or Escape & keep clamped inside table bounds
  useEffect(() => {
    if (!activeColFilterDropdown) {
      setColFilterPopoverStyle(null);
      return;
    }

    const syncPos = () => {
      const next = computeColFilterPopoverPos(activeColFilterBtnRef.current);
      if (next) setColFilterPopoverStyle(next);
    };
    syncPos();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("[data-col-filter-container]")) return;
      setActiveColFilterDropdown(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveColFilterDropdown(null);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    window.addEventListener("resize", syncPos);
    window.addEventListener("scroll", syncPos, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
      window.removeEventListener("resize", syncPos);
      window.removeEventListener("scroll", syncPos, true);
    };
  }, [activeColFilterDropdown, computeColFilterPopoverPos]);

  // Sync colFilters to storage
  useEffect(() => {
    localStorage.setItem("fatori_col_filters", JSON.stringify(colFilters));
  }, [colFilters]);

  // Active view lists for Sidebar (all data columns available, synced with saved config)
  const [sidebarTabsConfig, setSidebarTabsConfig] = useState<Array<{ key: string; label: string; visible: boolean }>>(() => {
    const dataCols = INITIAL_COLUMNS.filter((col) => col.key !== "quickRep");
    const defaultVisibleKeys = new Set(["sender", "rep", "status"]);
    const defaultTabs = dataCols.map((col) => ({
      key: col.key,
      label: col.label,
      visible: defaultVisibleKeys.has(col.key),
    }));
    const saved = localStorage.getItem("fatori_sidebar_tabs_config");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Array<{ key: string; label: string; visible: boolean }>;
        if (Array.isArray(parsed)) {
          const merged: Array<{ key: string; label: string; visible: boolean }> = [];
          const seen = new Set<string>();

          parsed.forEach((item) => {
            const matchingCol = dataCols.find((c) => c.key === item.key);
            if (matchingCol && !seen.has(item.key)) {
              seen.add(item.key);
              merged.push({
                key: matchingCol.key,
                label: matchingCol.label,
                visible: Boolean(item.visible),
              });
            }
          });

          dataCols.forEach((col) => {
            if (!seen.has(col.key)) {
              merged.push({
                key: col.key,
                label: col.label,
                visible: false,
              });
            }
          });

          return merged;
        }
      } catch (e) {}
    }

    return [
      ...defaultTabs.filter((t) => t.visible),
      ...defaultTabs.filter((t) => !t.visible),
    ];
  });

  useEffect(() => {
    localStorage.setItem("fatori_sidebar_tabs_config", JSON.stringify(sidebarTabsConfig));
  }, [sidebarTabsConfig]);

  const [sidebarTab, setSidebarTab] = useState<string>(() => {
    return localStorage.getItem("fatori_sidebar_tab") || "sender";
  });
  const [sidebarSearch, setSidebarSearch] = useState<string>("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("fatori_sidebar_collapsed") === "true";
  });
  const [deliveryStatsCollapsed, setDeliveryStatsCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("fatori_delivery_stats_collapsed") === "true";
  });
  const [financeStatsCollapsed, setFinanceStatsCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("fatori_finance_stats_collapsed") === "true";
  });
  const [workspaceHeight, setWorkspaceHeight] = useState<number | null>(() => {
    const saved = localStorage.getItem("fatori_workspace_height");
    if (!saved) return null;
    const parsed = Number(saved);
    return Number.isFinite(parsed) && parsed >= 320 && parsed <= 2400 ? parsed : null;
  });
  const [isResizingWorkspace, setIsResizingWorkspace] = useState<boolean>(false);
  const mainWorkspaceRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isResizingWorkspace) return;
    try {
      if (workspaceHeight === null) {
        localStorage.removeItem("fatori_workspace_height");
      } else {
        localStorage.setItem("fatori_workspace_height", String(Math.round(workspaceHeight)));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [workspaceHeight, isResizingWorkspace]);

  const startWorkspaceResize = useCallback(
    (direction: "top" | "bottom") => (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const startY = e.clientY;
      const startHeight =
        mainWorkspaceRef.current?.getBoundingClientRect().height ||
        workspaceHeight ||
        Math.max(420, window.innerHeight - 220);
      let didAutoCollapse = false;

      const prevUserSelect = document.body.style.userSelect;
      const prevCursor = document.body.style.cursor;
      document.body.style.userSelect = "none";
      document.body.style.cursor = "ns-resize";
      setIsResizingWorkspace(true);

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const delta =
          direction === "bottom"
            ? moveEvent.clientY - startY
            : startY - moveEvent.clientY;

        if (direction === "top" && delta >= 24 && !didAutoCollapse && isStatsExpanded) {
          didAutoCollapse = true;
          setIsStatsExpanded(false);
        }

        const nextHeight = Math.min(2400, Math.max(320, Math.round(startHeight + delta)));
        setWorkspaceHeight(nextHeight);
      };

      const handleMouseUp = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
        document.body.style.userSelect = prevUserSelect;
        document.body.style.cursor = prevCursor;
        setIsResizingWorkspace(false);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [workspaceHeight, isStatsExpanded]
  );

  const resetWorkspaceHeight = useCallback(() => {
    setWorkspaceHeight(null);
  }, []);

  useEffect(() => {
    localStorage.setItem("fatori_delivery_stats_collapsed", deliveryStatsCollapsed.toString());
  }, [deliveryStatsCollapsed]);

  useEffect(() => {
    localStorage.setItem("fatori_finance_stats_collapsed", financeStatsCollapsed.toString());
  }, [financeStatsCollapsed]);

  const [isSidebarConfigOpen, setIsSidebarConfigOpen] = useState<boolean>(false);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);
  const [tableScrollWidth, setTableScrollWidth] = useState<number>(0);

  // Quick Assign Column Width state
  const [quickRepColWidth, setQuickRepColWidth] = useState<number>(() => {
    const saved = localStorage.getItem("fatori_quick_rep_col_width");
    return saved ? parseInt(saved, 10) : 180;
  });

  useEffect(() => {
    localStorage.setItem("fatori_quick_rep_col_width", quickRepColWidth.toString());
  }, [quickRepColWidth]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const saved = localStorage.getItem("fatori_current_page");
    return saved ? parseInt(saved, 10) : 1;
  });
  const [rowsPerPage] = useState<number>(100);

  // Sync current page to storage
  useEffect(() => {
    localStorage.setItem("fatori_current_page", currentPage.toString());
  }, [currentPage]);

  // Whether the shipments table (and its top auxiliary scrollbar) is currently mounted in the DOM
  const isShipmentsTableMounted =
    isAuthenticated &&
    activePage === "shipments" &&
    !isDataLoading &&
    !dataError &&
    invoices.length > 0;

  // Sync horizontal scrolling between the top auxiliary scrollbar and the main table container
  useEffect(() => {
    if (!isShipmentsTableMounted) return;
    const topScroll = topScrollRef.current;
    const tableContainer = tableContainerRef.current;
    if (!topScroll || !tableContainer) return;

    let activeSource: "top" | "container" | null = null;
    let clearSourceTimer = 0;

    const scheduleUnlock = () => {
      window.clearTimeout(clearSourceTimer);
      clearSourceTimer = window.setTimeout(() => {
        activeSource = null;
      }, 60);
    };

    const handleTopScroll = () => {
      if (activeSource === "container") return;
      activeSource = "top";
      if (Math.abs(tableContainer.scrollLeft - topScroll.scrollLeft) > 0.5) {
        tableContainer.scrollLeft = topScroll.scrollLeft;
      }
      scheduleUnlock();
    };

    const handleContainerScroll = () => {
      if (activeSource === "top") return;
      activeSource = "container";
      if (Math.abs(topScroll.scrollLeft - tableContainer.scrollLeft) > 0.5) {
        topScroll.scrollLeft = tableContainer.scrollLeft;
      }
      scheduleUnlock();
    };

    // Align initial horizontal position when mounting/re-mounting
    if (Math.abs(topScroll.scrollLeft - tableContainer.scrollLeft) > 0.5) {
      topScroll.scrollLeft = tableContainer.scrollLeft;
    }

    topScroll.addEventListener("scroll", handleTopScroll, { passive: true });
    tableContainer.addEventListener("scroll", handleContainerScroll, { passive: true });

    return () => {
      window.clearTimeout(clearSourceTimer);
      topScroll.removeEventListener("scroll", handleTopScroll);
      tableContainer.removeEventListener("scroll", handleContainerScroll);
    };
  }, [isShipmentsTableMounted, colConfigs.length, quickRepColWidth, currentPage]);

  // Keep the scrollWidth of the top auxiliary scrollbar matched to the table's exact scrollable range
  useEffect(() => {
    if (!isShipmentsTableMounted) return;
    const container = tableContainerRef.current;
    if (!container) return;

    let rafId = 0;
    const updateWidth = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const topEl = topScrollRef.current;
        const vScrollbarWidth = topEl
          ? Math.max(0, topEl.clientWidth - container.clientWidth)
          : 0;
        const nextWidth = container.scrollWidth + vScrollbarWidth;
        setTableScrollWidth((prev) => (prev === nextWidth ? prev : nextWidth));
        if (topEl && Math.abs(topEl.scrollLeft - container.scrollLeft) > 0.5) {
          topEl.scrollLeft = container.scrollLeft;
        }
      });
    };

    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);

    const topEl = topScrollRef.current;
    if (topEl) {
      observer.observe(topEl);
    }

    const tableEl = container.querySelector("table");
    if (tableEl) {
      observer.observe(tableEl);
    }

    updateWidth();
    const t1 = window.setTimeout(updateWidth, 120);
    const t2 = window.setTimeout(updateWidth, 350);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isShipmentsTableMounted, invoices.length, colConfigs, quickRepColWidth, currentPage, sidebarCollapsed]);

  // Sync sidebar states to storage
  useEffect(() => {
    localStorage.setItem("fatori_sidebar_tab", sidebarTab);
  }, [sidebarTab]);

  useEffect(() => {
    localStorage.setItem("fatori_sidebar_collapsed", sidebarCollapsed.toString());
  }, [sidebarCollapsed]);

  // Editing & Undo State
  const [modifiedCells, setModifiedCells] = useState<Record<string, string>>({}); // Key: rowId_colName -> OriginalValue
  const [history, setHistory] = useState<ActionHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem("fatori_change_history");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((h: any, i: number) => ({
        entryId: h.entryId || `legacy-${i}-${h.id || 0}`,
        actionType: (h.actionType as HistoryActionType) || "cell_edit",
        id: Number(h.id) || 0,
        customerName: h.customerName || "غير محدد",
        sender: h.sender || h.deletedRow?.sender || "",
        code: h.code || h.deletedRow?.code || "",
        daily: h.daily || "",
        col: h.col || "",
        colLabel: h.colLabel || h.col || "",
        oldVal: String(h.oldVal ?? ""),
        newVal: String(h.newVal ?? ""),
        time: formatHistoryEntryTime({ time: h.time, timestamp: Number(h.timestamp) }),
        date: formatHistoryEntryDate({ date: h.date, timestamp: Number(h.timestamp) }),
        timestamp: Number(h.timestamp) || i + 1,
        editorName: h.editorName || "مستخدم",
        eventLabel: h.eventLabel,
        reverted: Boolean(h.reverted),
        deletedRow: h.deletedRow,
        deletedRawDbRow: h.deletedRawDbRow,
        deletedRowStyle: h.deletedRowStyle,
        styleBefore: h.styleBefore,
        styleAfter: h.styleAfter,
      }));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem("fatori_change_history", JSON.stringify(history.slice(-500)));
      } catch {
        // ignore storage quota errors
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [history]);

  const buildHistoryEntry = useCallback(
    (params: {
      actionType: HistoryActionType;
      row?: Partial<InvoiceRow>;
      id: number;
      col: string;
      colLabel?: string;
      oldVal: string;
      newVal: string;
      eventLabel?: string;
      deletedRow?: InvoiceRow;
      deletedRawDbRow?: Record<string, any>;
      deletedRowStyle?: { bg?: string; color?: string };
      styleBefore?: { bg?: string; color?: string };
      styleAfter?: { bg?: string; color?: string };
    }): ActionHistoryEntry => {
      const now = new Date();
      return {
        entryId: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
        actionType: params.actionType,
        id: params.id,
        customerName: (params.row?.customerName || "").trim() || "غير محدد",
        sender: (params.row?.sender || "").trim(),
        code: (params.row?.code || "").trim(),
        daily: (params.row?.daily || "").trim(),
        col: params.col,
        colLabel: params.colLabel || params.col,
        oldVal: params.oldVal,
        newVal: params.newVal,
        time: formatEnglishTime(now),
        date: formatEnglishDate(now),
        timestamp: now.getTime(),
        editorName: supervisorNameRef.current.trim() || "مستخدم",
        eventLabel: params.eventLabel,
        reverted: false,
        deletedRow: params.deletedRow,
        deletedRawDbRow: params.deletedRawDbRow,
        deletedRowStyle: params.deletedRowStyle,
        styleBefore: params.styleBefore,
        styleAfter: params.styleAfter,
      };
    },
    []
  );
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
  const [isAddDataModalOpen, setIsAddDataModalOpen] = useState<boolean>(false);
  const [isChartsModalOpen, setIsChartsModalOpen] = useState<boolean>(false);
  const [isColumnsModalOpen, setIsColumnsModalOpen] = useState<boolean>(false);

  // Bulk update states
  const [isBulkActionChooserOpen, setIsBulkActionChooserOpen] = useState<boolean>(false);
  const [isBulkUpdateModalOpen, setIsBulkUpdateModalOpen] = useState<boolean>(false);
  const [bulkUpdateMode, setBulkUpdateMode] = useState<"code" | "phone_any" | "other">("code");
  const [bulkUpdateSearchField, setBulkUpdateSearchField] = useState<string>("code");
  const [bulkUpdateInputText, setBulkUpdateInputText] = useState<string>("");
  const [bulkPhoneSearchTerms, setBulkPhoneSearchTerms] = useState<string[]>([]);
  const [bulkPhoneCurrentInput, setBulkPhoneCurrentInput] = useState<string>("");
  const deferredBulkPhoneInput = useDeferredValue(bulkPhoneCurrentInput);
  const [bulkPhoneInputHint, setBulkPhoneInputHint] = useState<string>("");
  const [bulkModalVisibleLimit, setBulkModalVisibleLimit] = useState<number>(
    BULK_MODAL_INITIAL_VISIBLE_ROWS
  );
  const bulkPhoneInputRef = useRef<HTMLInputElement | null>(null);
  const [bulkModalRepInput, setBulkModalRepInput] = useState<string>("");
  const [bulkModalSelectedIds, setBulkModalSelectedIds] = useState<Set<number>>(new Set());
  const [bulkModalSelectedRepInput, setBulkModalSelectedRepInput] = useState<string>("");
  const [bulkModalSelectedStatusInput, setBulkModalSelectedStatusInput] = useState<string>("");
  const [bulkModalCustomCol, setBulkModalCustomCol] = useState<string>("daily");
  const [bulkModalCustomVal, setBulkModalCustomVal] = useState<string>("");

  // Independent Daily (active/archived multi-select) & Rep filter states inside Bulk Update modal
  const [bulkDailyMode, setBulkDailyMode] = useState<DailyArchiveMode>("active");
  const [bulkSelectedDailies, setBulkSelectedDailies] = useState<string[]>([]);
  const [bulkLoadedInvoices, setBulkLoadedInvoices] = useState<InvoiceRow[]>([]);
  const [isBulkDailiesLoading, setIsBulkDailiesLoading] = useState<boolean>(false);
  const [bulkDailiesError, setBulkDailiesError] = useState<string>("");
  const [bulkRepFilter, setBulkRepFilter] = useState<string>("");
  const bulkLoadAbortRef = useRef<AbortController | null>(null);
  const bulkLoadSeqRef = useRef<number>(0);

  // Enable dragging by mouse on all modal windows in any direction
  useEffect(() => {
    return enableDraggableModals();
  }, []);

  // Quick assigning state
  const [quickRepName, setQuickRepName] = useState<string>("");
  const [bulkRepName, setBulkRepName] = useState<string>("");
  const [bulkStatusName, setBulkStatusName] = useState<string>("");
  const [bulkCustomCol, setBulkCustomCol] = useState<string>("daily");
  const [bulkCustomVal, setBulkCustomVal] = useState<string>("");
  const [dbRepAccounts, setDbRepAccounts] = useState<UserAccountRow[]>([]);
  const [isLoadingDbRepAccounts, setIsLoadingDbRepAccounts] = useState<boolean>(false);
  const [dbRepAccountsError, setDbRepAccountsError] = useState<string>("");
  const [createRepModalTarget, setCreateRepModalTarget] = useState<{
    target: "main" | "modal" | "qr";
    initialName: string;
  } | null>(null);

  const loadDbRepAccounts = useCallback(async () => {
    setIsLoadingDbRepAccounts(true);
    setDbRepAccountsError("");
    try {
      const rows = await fetchUserAccounts({ hidePrivileged: true });
      const repsOnly = rows
        .filter((acc) => isRepRole(acc.role) && acc.username.trim().length > 0)
        .sort((a, b) => a.username.localeCompare(b.username, "ar"));
      setDbRepAccounts(repsOnly);
    } catch (err: any) {
      setDbRepAccountsError(
        err?.message || "تعذر تحميل حسابات المندوبين من قاعدة البيانات."
      );
    } finally {
      setIsLoadingDbRepAccounts(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setDbRepAccounts([]);
      setDbRepAccountsError("");
      return;
    }
    if (activePage === "shipments") {
      loadDbRepAccounts();
    }
  }, [isAuthenticated, activePage, loadDbRepAccounts]);
  const [pendingBulkConfirm, setPendingBulkConfirm] = useState<{
    target: "main" | "modal" | "qr";
    repName: string;
    statusName: string;
    customCol?: string;
    customVal?: string;
    items: BulkChangePreviewItem[];
    priceMap?: Record<number, string>;
  } | null>(null);
  const [pendingPriceInput, setPendingPriceInput] = useState<PendingPriceInputState | null>(null);
  const [pendingTableEdit, setPendingTableEdit] = useState<PendingTableEditConfirm | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState<boolean>(false);
  const [deletePassword, setDeletePassword] = useState<string>("");
  const [showDeletePassword, setShowDeletePassword] = useState<boolean>(false);
  const [deletePasswordError, setDeletePasswordError] = useState<string>("");
  const [isVerifyingDeletePassword, setIsVerifyingDeletePassword] = useState<boolean>(false);
  const [deleteProgress, setDeleteProgress] = useState<DeleteProgressState>({
    isOpen: false,
    phase: "fetching",
    total: 0,
    processed: 0,
    deletedCount: 0,
    failedCount: 0,
    statusText: "",
    errors: [],
    remainingRows: [],
  });
  const [bulkUpdateProgress, setBulkUpdateProgress] = useState<BulkUpdateProgressState>({
    isOpen: false,
    phase: "preparing",
    target: "main",
    batchSummaryLabel: "",
    total: 0,
    processed: 0,
    updatedCount: 0,
    verifiedCount: 0,
    failedCount: 0,
    statusText: "",
    errors: [],
    remainingItems: [],
  });
  const [openColorPicker, setOpenColorPicker] = useState<"bg" | "text" | null>(null);
  const [openToolbarColorPicker, setOpenToolbarColorPicker] = useState<"bg" | "text" | null>(null);
  const toolbarColorPickerRef = useRef<HTMLDivElement | null>(null);
  const fillSwatches = ["#fef9c3", "#dcfce7", "#dbeafe", "#fee2e2", "#f3e8ff", "#ffedd5"];
  const textSwatches = ["#0f172a", "#dc2626", "#15803d", "#1d4ed8", "#7e22ce", "#c2410c", "#ffffff"];
  const [rowStyles, setRowStyles] = useState<Record<number, { bg?: string; color?: string }>>(() => {
    try {
      const saved = localStorage.getItem("fatori_row_styles");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [cellStyles, setCellStyles] = useState<Record<number, Record<string, CellColorStyle>>>(() => {
    try {
      const saved = localStorage.getItem("fatori_cell_styles");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [activeCell, setActiveCell] = useState<{ rowId: number; colKey: string } | null>(null);
  const [fillDrag, setFillDrag] = useState<{
    colKey: string;
    sourceRowIndex: number;
    currentRowIndex: number;
    value: string;
  } | null>(null);
  const fillDragRef = useRef<{
    colKey: string;
    sourceRowIndex: number;
    currentRowIndex: number;
    value: string;
  } | null>(null);
  const isFillDragging = fillDrag !== null;
  const clipboardCellRef = useRef<string>("");
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);
  const [repFilterInput, setRepFilterInput] = useState<string>("");
  const [isRepDropdownOpen, setIsRepDropdownOpen] = useState<boolean>(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem("fatori_row_styles", JSON.stringify(rowStyles));
      } catch {
        // ignore storage quota errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [rowStyles]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem("fatori_cell_styles", JSON.stringify(cellStyles));
      } catch {
        // ignore storage quota errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [cellStyles]);

  // Barcode / QR Scanner Modal (rep-free with independent daily scope & Bulk Update-style selection)
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);
  const [qrScannedRows, setQrScannedRows] = useState<InvoiceRow[]>([]);
  const [qrError, setQrError] = useState<string>("");
  const [qrSuccess, setQrSuccess] = useState<string>("");
  const [qrDailyMode, setQrDailyMode] = useState<DailyArchiveMode>("active");
  const [qrSelectedDailies, setQrSelectedDailies] = useState<string[]>([]);
  const [qrLoadedInvoices, setQrLoadedInvoices] = useState<InvoiceRow[]>([]);
  const [isQrDailiesLoading, setIsQrDailiesLoading] = useState<boolean>(false);
  const [qrDailiesError, setQrDailiesError] = useState<string>("");
  const qrLoadAbortRef = useRef<AbortController | null>(null);
  const qrLoadSeqRef = useRef<number>(0);
  const [qrModalSelectedIds, setQrModalSelectedIds] = useState<Set<number>>(new Set());
  const [qrModalSelectedRepInput, setQrModalSelectedRepInput] = useState<string>("");
  const [qrModalSelectedStatusInput, setQrModalSelectedStatusInput] = useState<string>("");
  const [qrModalCustomCol, setQrModalCustomCol] = useState<string>("daily");
  const [qrModalCustomVal, setQrModalCustomVal] = useState<string>("");

  useEffect(() => {
    if (isQrModalOpen && isAuthenticated) {
      loadDbRepAccounts();
    }
  }, [isQrModalOpen, isAuthenticated, loadDbRepAccounts]);

  const isQrSameScopeAsMain = useMemo(() => {
    if (qrDailyMode !== dailyMode) return false;
    if (qrSelectedDailies.length !== selectedDailies.length) return false;
    const mainSet = new Set(selectedDailies);
    return qrSelectedDailies.every((d) => mainSet.has(d));
  }, [qrDailyMode, qrSelectedDailies, dailyMode, selectedDailies]);

  // Initialize Barcode modal daily scope to active daily whenever opened
  useEffect(() => {
    if (!isQrModalOpen) {
      qrLoadAbortRef.current?.abort();
      qrLoadAbortRef.current = null;
      return;
    }
    setQrDailyMode("active");
    setQrDailiesError("");
    setQrError("");
    setQrSuccess("");
    setQrModalSelectedIds(new Set());
    setQrModalSelectedRepInput("");
    setQrModalSelectedStatusInput("");
    setQrModalCustomCol("daily");
    setQrModalCustomVal("");
    if (dailyMode === "active" && selectedDailies.length > 0) {
      setQrSelectedDailies([...selectedDailies]);
    } else if (dailySummaries.active.length > 0) {
      setQrSelectedDailies([dailySummaries.active[0].daily]);
    } else {
      setQrSelectedDailies([]);
    }
  }, [isQrModalOpen]);

  // Load invoices when Barcode modal selects different dailies or archived mode
  useEffect(() => {
    if (!isQrModalOpen) return;

    qrLoadAbortRef.current?.abort();
    qrLoadAbortRef.current = null;

    if (qrSelectedDailies.length === 0) {
      setQrLoadedInvoices([]);
      setIsQrDailiesLoading(false);
      setQrDailiesError("");
      return;
    }

    if (isQrSameScopeAsMain) {
      setIsQrDailiesLoading(false);
      setQrDailiesError("");
      return;
    }

    const controller = new AbortController();
    qrLoadAbortRef.current = controller;
    const seq = ++qrLoadSeqRef.current;

    setIsQrDailiesLoading(true);
    setQrDailiesError("");

    fetchInvoicesByDailies(qrSelectedDailies, qrDailyMode, controller.signal)
      .then((rows) => {
        if (seq !== qrLoadSeqRef.current || controller.signal.aborted) return;
        setQrLoadedInvoices(sortRowsByExcelOrder(rows, qrSelectedDailies));
      })
      .catch((err: any) => {
        if (seq !== qrLoadSeqRef.current || controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setQrDailiesError(err?.message || "تعذر تحميل بيانات اليوميات المحددة.");
        setQrLoadedInvoices([]);
      })
      .finally(() => {
        if (seq === qrLoadSeqRef.current) {
          setIsQrDailiesLoading(false);
          qrLoadAbortRef.current = null;
        }
      });

    return () => {
      controller.abort();
    };
  }, [isQrModalOpen, qrSelectedDailies, qrDailyMode, isQrSameScopeAsMain]);

  const qrSourceInvoices = useMemo(() => {
    if (qrSelectedDailies.length === 0) return [];
    return isQrSameScopeAsMain ? invoices : qrLoadedInvoices;
  }, [qrSelectedDailies.length, isQrSameScopeAsMain, invoices, qrLoadedInvoices]);

  const handleQrScanCode = useCallback(
    (
      codeVal: string
    ): { status: "added" | "duplicate" | "not_found" | "no_daily"; count?: number } => {
      const cleanCode = String(codeVal || "").trim();
      if (!cleanCode) return { status: "not_found" };
      setQrError("");
      setQrSuccess("");

      if (qrSelectedDailies.length === 0) {
        setQrError("برجاء اختيار يومية واحدة على الأقل من الأعلى قبل المسح.");
        return { status: "no_daily" };
      }

      const cleanLower = cleanCode.toLowerCase();
      const cleanDigits = normalizeSearchDigits(cleanCode);

      const matches = qrSourceInvoices.filter((r) => {
        const rowCode = String(r.code || "").trim().toLowerCase();
        if (rowCode && rowCode === cleanLower) return true;
        const rowPhone = String(r.phone || "").trim();
        const rowAltPhone = String(r.altPhone || "").trim();
        if (rowPhone === cleanCode || rowAltPhone === cleanCode) return true;
        if (cleanDigits.length >= 6) {
          if (normalizeSearchDigits(rowPhone) === cleanDigits) return true;
          if (normalizeSearchDigits(rowAltPhone) === cleanDigits) return true;
        }
        return false;
      });

      if (matches.length === 0) {
        setQrError(`لم يتم العثور على شحنة بالكود أو الهاتف: ${cleanCode}`);
        return { status: "not_found" };
      }

      const existingIds = new Set(qrScannedRows.map((r) => r._id));
      const newRows = matches.filter((r) => !existingIds.has(r._id));

      if (newRows.length === 0) {
        const first = matches[0];
        setQrSuccess(
          matches.length === 1
            ? `الشحنة (${first.customerName || first.code}) مضافة بالفعل في القائمة`
            : `الشحنات المطابقة (${matches.length}) مضافة بالفعل في القائمة`
        );
        return { status: "duplicate", count: matches.length };
      }

      setQrScannedRows((prev) => {
        const seen = new Set(prev.map((r) => r._id));
        const uniqueNew = newRows.filter((r) => !seen.has(r._id));
        return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
      });

      setQrSuccess(
        newRows.length === 1
          ? `تم إضافة الشحنة (${newRows[0].customerName || newRows[0].code})`
          : `تم العثور على ${newRows.length} شحنة وإضافتها إلى القائمة`
      );
      return { status: "added", count: newRows.length };
    },
    [qrSelectedDailies.length, qrSourceInvoices, qrScannedRows]
  );

  // File drag context & refs
  // Deferred states for extreme UI responsiveness & zero keystroke lag on large datasets
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const deferredSidebarSearch = useDeferredValue(sidebarSearch);
  const deferredRepFilterInput = useDeferredValue(repFilterInput);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Verify active Supabase session on mount & listen for auth changes
  useEffect(() => {
    let active = true;

    async function checkInitialSession() {
      setIsAuthChecking(true);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          if (active) {
            setAuthUser(null);
            setIsAuthChecking(false);
          }
          return;
        }

        const { profile, error: profileErr } = await fetchAndValidateUserProfile(
          session.user.id
        );
        if (!active) return;

        if (profileErr || !profile) {
          await supabase.auth.signOut();
          setAuthUser(null);
          setAuthError(profileErr || "غير مصرح لك بالدخول.");
        } else {
          setAuthError("");
          setAuthUser(profile);
          setEmployeeName(profile.username);
          supervisorNameRef.current = profile.username;
        }
      } catch (err: any) {
        if (active) {
          setAuthUser(null);
          setAuthError(err?.message || "تعذر التحقق من الجلسة الحالية.");
        }
      } finally {
        if (active) setIsAuthChecking(false);
      }
    }

    checkInitialSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        setAuthUser(null);
        setEmployeeName("");
        supervisorNameRef.current = "";
        setInvoices([]);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Update active user's last_seen timestamp in Supabase (non-blocking, skips if column missing)
  useEffect(() => {
    if (!authUser?.id) return;
    touchUserLastSeen(authUser.id);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        touchUserLastSeen(authUser.id);
      }
    }, 120000);
    return () => window.clearInterval(intervalId);
  }, [authUser?.id]);

  // Helper to load daily summaries and/or selected dailies from Supabase with cancellation
  const loadDailiesData = useCallback(
    async (opts: {
      mode: DailyArchiveMode;
      dailies: string[];
      refreshSummaries: boolean;
    }): Promise<InvoiceRow[] | null> => {
      cancelActiveLoad();
      const controller = new AbortController();
      loadAbortRef.current = controller;
      const seq = loadSeqRef.current;

      const requestedDailies = Array.from(
        new Set(opts.dailies.map((d) => d.trim()).filter(Boolean))
      );

      if (opts.refreshSummaries) setIsSummariesLoading(true);
      if (requestedDailies.length > 0) {
        setIsDataLoading(true);
        setDataError("");
      }

      try {
        let effectiveDailies = requestedDailies;

        if (opts.refreshSummaries) {
          const summaries = await fetchDailySummaries(controller.signal);
          if (seq !== loadSeqRef.current || controller.signal.aborted) return null;
          setDailySummaries(summaries);

          const validSet = new Set(
            (opts.mode === "archived" ? summaries.archived : summaries.active).map(
              (item) => item.daily
            )
          );
          effectiveDailies = requestedDailies.filter((d) => validSet.has(d));
          if (effectiveDailies.length !== requestedDailies.length) {
            setSelectedDailies(effectiveDailies);
            persistDailySelection(opts.mode, effectiveDailies);
          }
        }

        if (effectiveDailies.length === 0) {
          if (seq !== loadSeqRef.current || controller.signal.aborted) return null;
          setInvoices([]);
          setSelectedRowIds(new Set());
          setModifiedCells({});
          setCurrentPage(1);
          setFileName("");
          setDataError("");
          return [];
        }

        setIsDataLoading(true);
        const fetchedRows = await fetchInvoicesByDailies(
          effectiveDailies,
          opts.mode,
          controller.signal
        );
        if (seq !== loadSeqRef.current || controller.signal.aborted) return null;

        const rows = sortRowsByExcelOrder(fetchedRows, effectiveDailies);
        setInvoices(rows);
        setSelectedRowIds(new Set());
        setModifiedCells({});
        setCurrentPage(1);
        const modeSuffix = opts.mode === "archived" ? " (مؤرشفة)" : "";
        setFileName(
          effectiveDailies.length === 1
            ? `يومية: ${effectiveDailies[0]}${modeSuffix}`
            : `${effectiveDailies.length} يوميات مختارة${modeSuffix}`
        );
        return rows;
      } catch (err: any) {
        if (seq !== loadSeqRef.current || controller.signal.aborted || isAbortError(err)) {
          return null;
        }
        setDataError(err?.message || "تعذر تحميل البيانات من قاعدة البيانات.");
        return null;
      } finally {
        if (seq === loadSeqRef.current) {
          setIsDataLoading(false);
          setIsSummariesLoading(false);
          loadAbortRef.current = null;
        }
      }
    },
    [cancelActiveLoad, persistDailySelection]
  );

  const handleDailyModeChange = useCallback(
    (nextMode: DailyArchiveMode) => {
      cancelActiveLoad();
      setDailyMode(nextMode);
      setSelectedDailies([]);
      persistDailySelection(nextMode, []);
      setInvoices([]);
      setSelectedRowIds(new Set());
      setModifiedCells({});
      setFileName("");
      setDataError("");
      setCurrentPage(1);
      setIsDataLoading(false);
      setIsSummariesLoading(false);
    },
    [cancelActiveLoad, persistDailySelection]
  );

  const handleApplyDailies = useCallback(
    (nextDailies: string[]) => {
      const cleaned = Array.from(
        new Set(nextDailies.map((d) => d.trim()).filter(Boolean))
      );
      setSelectedDailies(cleaned);
      persistDailySelection(dailyMode, cleaned);
      if (cleaned.length === 0) {
        cancelActiveLoad();
        setInvoices([]);
        setSelectedRowIds(new Set());
        setModifiedCells({});
        setFileName("");
        setDataError("");
        setCurrentPage(1);
        setIsDataLoading(false);
        return;
      }
      loadDailiesData({
        mode: dailyMode,
        dailies: cleaned,
        refreshSummaries: false,
      });
    },
    [cancelActiveLoad, dailyMode, loadDailiesData, persistDailySelection]
  );

  const handleRefresh = useCallback(() => {
    loadDailiesData({
      mode: dailyMode,
      dailies: selectedDailies,
      refreshSummaries: true,
    });
  }, [dailyMode, loadDailiesData, selectedDailies]);

  // Load daily summaries & saved selection once authenticated
  useEffect(() => {
    if (!authUser) return;
    let savedMode: DailyArchiveMode = "active";
    let savedDailies: string[] = [];
    try {
      const rawMode = localStorage.getItem(DAILY_MODE_STORAGE_KEY);
      if (rawMode === "archived") savedMode = "archived";
      const rawDailies = localStorage.getItem(SELECTED_DAILIES_STORAGE_KEY);
      if (rawDailies) {
        const parsed = JSON.parse(rawDailies);
        if (Array.isArray(parsed)) {
          savedDailies = parsed.filter(
            (x): x is string => typeof x === "string" && x.trim().length > 0
          );
        }
      }
    } catch {
      // ignore storage errors
    }

    loadDailiesData({
      mode: savedMode,
      dailies: savedDailies,
      refreshSummaries: true,
    });

    return () => {
      cancelActiveLoad();
    };
  }, [authUser, loadDailiesData, cancelActiveLoad]);

  // Sync columns back to LocalStorage whenever they change
  useEffect(() => {
    localStorage.setItem("fatori_columns_config", JSON.stringify(colConfigs));
  }, [colConfigs]);

  // Keep sidebar tab valid and updated with visibilities
  useEffect(() => {
    const visibleTabs = sidebarTabsConfig.filter(t => t.visible);
    const isCurrentTabVisible = visibleTabs.some(t => t.key === sidebarTab);
    if (visibleTabs.length > 0 && !isCurrentTabVisible) {
      setSidebarTab(visibleTabs[0].key);
    }
  }, [sidebarTabsConfig, sidebarTab]);

  // Dark Mode side effects
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  // Optimized Toggle Dark Mode that bypasses CSS transition lag for instant switching
  const toggleDarkMode = () => {
    // Inject a stylesheet to temporarily disable transitions/animations completely across the entire app
    const css = document.createElement("style");
    css.type = "text/css";
    css.appendChild(
      document.createTextNode(
        `* {
           -webkit-transition: none !important;
           -moz-transition: none !important;
           -o-transition: none !important;
           -ms-transition: none !important;
           transition: none !important;
        }`
      )
    );
    document.head.appendChild(css);

    // Toggle parent state
    setDarkMode(!darkMode);

    // Force a style reflow immediately
    const _ = window.getComputedStyle(document.body).opacity;

    // Remove the transition-bypass styles once the rendering is done
    setTimeout(() => {
      if (document.head.contains(css)) {
        document.head.removeChild(css);
      }
    }, 20);
  };

  // Excel File Parsing with chunks processing for 10,000+ invoices
  const handleExcelImport = async (file: File) => {
    if (!file) return;
    setIsLoading(true);
    setLoadProgress(10);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          if (!e.target?.result) throw new Error("تعذر قراءة محتوى الملف");
          setLoadProgress(40);

          const data = new Uint8Array(e.target.result as ArrayBuffer);
          const { readWorkbookFromBytes, extractSheetsMetadata } = await import("./utils/excelImport");
          const workbook = readWorkbookFromBytes(data, file.name);
          const sheets = extractSheetsMetadata(workbook);

          setLoadProgress(100);
          setIsLoading(false);
          setPendingWorkbook({
            workbook,
            rawBytes: data,
            sheets,
            fileName: file.name,
            sourcePath: "",
            resetFiltersOnConfirm: true,
          });
        } catch (excelErr: any) {
          setIsLoading(false);
          alert("حدث خطأ أثناء فحص محتوى الإكسل: " + excelErr.message);
        }
      };

      reader.readAsArrayBuffer(file);
    } catch (err: any) {
      setIsLoading(false);
      alert("تعذر قراءة الملف: " + err.message);
    }
  };

  // Drag and drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleExcelImport(e.dataTransfer.files[0]);
    }
  };

  // Check Duplicate elements (phone/code duplicates & same-daily code duplicates) across the 10k array
  const duplicateIndicators = useMemo(() => {
    const phoneCounts: Record<string, number> = {};
    const codeCounts: Record<string, number> = {};
    const dailyCodeCounts: Record<string, number> = {};
    
    invoices.forEach((item) => {
      if (item.phone) phoneCounts[item.phone] = (phoneCounts[item.phone] || 0) + 1;
      if (item.altPhone) phoneCounts[item.altPhone] = (phoneCounts[item.altPhone] || 0) + 1;
      const codeTrim = (item.code || "").trim();
      if (codeTrim) {
        codeCounts[item.code] = (codeCounts[item.code] || 0) + 1;
        const dailyTrim = (item.daily || "").trim();
        const dcKey = `${dailyTrim}|||${codeTrim}`;
        dailyCodeCounts[dcKey] = (dailyCodeCounts[dcKey] || 0) + 1;
      }
    });
    
    return {
      phoneCounts,
      codeCounts,
      dailyCodeCounts,
    };
  }, [invoices]);

  // Pre-tokenized search keywords for fast faceted cross-filtering
  const searchKeywords = useMemo(() => {
    const rawQuery = normalizeArabic(deferredSearchQuery);
    return rawQuery.split(/\s+/).filter(Boolean);
  }, [deferredSearchQuery]);

  // Unified row filter predicate supporting per-facet exclusions for cross-filtering
  const matchesActiveFilters = useCallback(
    (
      row: InvoiceRow,
      exclude?: {
        search?: boolean;
        sender?: boolean;
        rep?: boolean;
        status?: boolean;
        statTab?: boolean;
        colKey?: string;
        bgColor?: boolean;
        textColor?: boolean;
      }
    ) => {
      // 1. Text Query Filter
      if (!exclude?.search && searchKeywords.length > 0) {
        const rowSearch = row._search || "";
        const isMatch = searchKeywords.every((kw) => rowSearch.includes(kw));
        if (!isMatch) return false;
      }

      // 2. Sidebar Filters
      if (
        !exclude?.sender &&
        selectedSenderFilters.length > 0 &&
        !selectedSenderFilters.includes((row.sender || "").trim() || "الكل")
      ) {
        return false;
      }

      if (!exclude?.rep) {
        if (deferredRepFilterInput.trim() !== "") {
          const rowRep = (row.rep || "").toLowerCase();
          if (!rowRep.includes(deferredRepFilterInput.trim().toLowerCase())) {
            return false;
          }
        } else if (
          selectedRepFilters.length > 0 &&
          !selectedRepFilters.includes((row.rep || "").trim() || "الكل")
        ) {
          return false;
        }
      }

      const unifiedStatus = getUnifiedStatus(row.status);
      const displayStatus = unifiedStatus || (row.status || "").trim() || "غير محدد";
      if (
        !exclude?.status &&
        selectedStatusFilters.length > 0 &&
        !selectedStatusFilters.includes(displayStatus)
      ) {
        return false;
      }

      // 3. Header Statistical Filters
      if (!exclude?.statTab) {
        if (activeStatTab === "withRep" && !row.rep) return false;
        if (activeStatTab === "withoutRep" && row.rep) return false;
        if (
          activeStatTab === "withoutPhone" &&
          ((row.phone || "").trim() || (row.altPhone || "").trim())
        ) {
          return false;
        }
        if (
          activeStatTab === "withoutAmount" &&
          (row.amount || "").trim() !== "" &&
          !isNaN(parseFloat(row.amount))
        ) {
          return false;
        }

        if (activeStatTab === "duplicate") {
          const isPhoneDup =
            (row.phone && duplicateIndicators.phoneCounts[row.phone] > 1) ||
            (row.altPhone && duplicateIndicators.phoneCounts[row.altPhone] > 1);
          if (!isPhoneDup) return false;
        }

        if (activeStatTab === "duplicateCode") {
          const codeTrim = (row.code || "").trim();
          const dailyTrim = (row.daily || "").trim();
          const dcKey = `${dailyTrim}|||${codeTrim}`;
          const isDupCodeSameDaily =
            Boolean(codeTrim) && (duplicateIndicators.dailyCodeCounts[dcKey] || 0) > 1;
          if (!isDupCodeSameDaily) return false;
        }

        if (activeStatTab === "done" && unifiedStatus !== "تم") return false;
        if (activeStatTab === "adjusted" && unifiedStatus !== "تعديل سعر") return false;
        if (activeStatTab === "shipping" && unifiedStatus !== "شحن") return false;
        if (activeStatTab === "cancel" && unifiedStatus !== "الغاء") return false;
        if (activeStatTab === "deferred" && unifiedStatus !== "مؤجل") return false;
        if (activeStatTab === "pendingDelivery" && unifiedStatus !== "قيد التوصيل") return false;
        if (activeStatTab === "majash" && unifiedStatus !== "مجاش") return false;
        if (activeStatTab === "pendingHold" && unifiedStatus !== "معلق") return false;
        if (activeStatTab === "financial" && !["تم", "تعديل سعر", "شحن"].includes(unifiedStatus)) {
          return false;
        }
      }

      // 4. Custom Column Popup Filtering (undefined = all selected, [] = none selected)
      for (const [colKey, allowedVals] of Object.entries(colFilters) as [string, string[]][]) {
        if (exclude?.colKey === colKey) continue;
        if (Array.isArray(allowedVals)) {
          if (allowedVals.length === 0) return false;
          const rawVal = String((row as any)[colKey] || "").trim();
          const cellVal = colKey === "status" ? (getUnifiedStatus(rawVal) || rawVal) : rawVal;
          if (!allowedVals.includes(cellVal)) {
            return false;
          }
        }
      }

      // 5. Cell Fill Color & Text Color Filtering
      if (!exclude?.bgColor && bgColorFilter !== null) {
        const rowBg = (rowStyles[row._id]?.bg || "").toLowerCase();
        if (bgColorFilter === "__none__") {
          if (rowBg) return false;
        } else if (rowBg !== bgColorFilter) {
          return false;
        }
      }

      if (!exclude?.textColor && textColorFilter !== null) {
        const rowText = (rowStyles[row._id]?.color || "").toLowerCase();
        if (textColorFilter === "__none__") {
          if (rowText) return false;
        } else if (rowText !== textColorFilter) {
          return false;
        }
      }

      return true;
    },
    [
      searchKeywords,
      selectedSenderFilters,
      selectedRepFilters,
      selectedStatusFilters,
      activeStatTab,
      colFilters,
      duplicateIndicators,
      deferredRepFilterInput,
      rowStyles,
      bgColorFilter,
      textColorFilter,
    ]
  );

  // Dynamic fill & text colors present under the active filters (only scanned when a column filter popup is open)
  const usedTableColors = useMemo(() => {
    if (!activeColFilterDropdown) {
      return {
        bgColors: [] as string[],
        textColors: [] as string[],
        hasUncoloredBg: false,
        hasUncoloredText: false,
      };
    }
    const bgSet = new Set<string>();
    const textSet = new Set<string>();
    let hasUncoloredBg = false;
    let hasUncoloredText = false;
    invoices.forEach((row) => {
      const st = rowStyles[row._id];
      if (matchesActiveFilters(row, { bgColor: true })) {
        if (st?.bg) {
          bgSet.add(st.bg.toLowerCase());
        } else {
          hasUncoloredBg = true;
        }
      }
      if (matchesActiveFilters(row, { textColor: true })) {
        if (st?.color) {
          textSet.add(st.color.toLowerCase());
        } else {
          hasUncoloredText = true;
        }
      }
    });
    return {
      bgColors: Array.from(bgSet),
      textColors: Array.from(textSet),
      hasUncoloredBg: bgSet.size > 0 && hasUncoloredBg,
      hasUncoloredText: textSet.size > 0 && hasUncoloredText,
    };
  }, [activeColFilterDropdown, invoices, rowStyles, matchesActiveFilters]);

  // Memoized metadata passed to HistoryPage only when the history page is active
  const historyAvailableDailies = useMemo(() => {
    if (activePage !== "history") return [];
    return Array.from(
      new Set(
        [
          ...dailySummaries.active.map((d) => d.daily.trim()),
          ...dailySummaries.archived.map((d) => d.daily.trim()),
          ...invoices.map((inv) => (inv.daily || "").trim()),
        ].filter(Boolean)
      )
    );
  }, [activePage, dailySummaries.active, dailySummaries.archived, invoices]);

  const historyInvoiceMetaById = useMemo(() => {
    if (activePage !== "history") return new Map<number, { sender: string; code: string }>();
    return new Map(
      invoices.map((inv) => [
        inv._id,
        { sender: (inv.sender || "").trim(), code: (inv.code || "").trim() },
      ])
    );
  }, [activePage, invoices]);

  // Fast Filter Mechanism - Optimized for 10k capacity with instant rendering output
  const filteredInvoices = useMemo(() => {
    const filtered = invoices.filter((row) => matchesActiveFilters(row));

    if (!sortConfig) return filtered;

    const { colKey, direction } = sortConfig;
    const dirFactor = direction === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      const rawA = String((a as any)[colKey] ?? "").trim();
      const rawB = String((b as any)[colKey] ?? "").trim();

      const emptyA = rawA === "";
      const emptyB = rawB === "";
      if (emptyA && emptyB) return 0;
      if (emptyA) return 1; // Always push empty values to the bottom (Excel behavior)
      if (emptyB) return -1;

      const normA = rawA.replace(/,/g, "");
      const normB = rawB.replace(/,/g, "");
      const numA = Number(normA);
      const numB = Number(normB);
      if (Number.isFinite(numA) && Number.isFinite(numB) && normA !== "" && normB !== "") {
        return (numA - numB) * dirFactor;
      }

      return rawA.localeCompare(rawB, "ar", { numeric: true, sensitivity: "base" }) * dirFactor;
    });
  }, [invoices, matchesActiveFilters, sortConfig]);

  // Sum of amount for filtered invoices (used for the dynamic Amount statistics card)
  const filteredTotalAmountVal = useMemo(() => {
    let sum = 0;
    filteredInvoices.forEach((row) => {
      const amt = parseFloat(row.amount);
      if (!isNaN(amt)) sum += amt;
    });
    return sum;
  }, [filteredInvoices]);

  // Compute stats on the full dataset - memoized
  const invoiceStatistics = useMemo(() => {
    let total = invoices.length;
    let withRep = 0;
    let withoutRep = 0;
    let totalAmountVal = 0;
    let withoutPhone = 0;
    let withoutAmount = 0;
    let totalDuplicate = 0;
    let duplicateCodeCount = 0;
    
    // Status metrics
    let pendingDeliveryCount = 0;
    let doneCount = 0;
    let adjustedCount = 0;
    let shippingCount = 0;
    let deferredCount = 0;
    let cancelCount = 0;
    let majashCount = 0;
    let pendingHoldCount = 0;
    
    // financial elements
    let doneTotalMoney = 0;
    let adjustedTotalMoney = 0;
    let shippingTotalMoney = 0;
    let representativeCommissionTotal = 0;
    let totalLiquidityAfterCommission = 0;

    invoices.forEach((row) => {
      // Rep matching
      if ((row.rep || "").trim()) withRep++;
      else withoutRep++;
      
      // Financial
      const amt = parseFloat(row.amount);
      if (!isNaN(amt)) totalAmountVal += amt;
      else withoutAmount++;
      
      // Phone check
      if (!(row.phone || "").trim() && !(row.altPhone || "").trim()) withoutPhone++;
      
      // Phone Duplicate count
      const isPhoneDup = (row.phone && duplicateIndicators.phoneCounts[row.phone] > 1) ||
                         (row.altPhone && duplicateIndicators.phoneCounts[row.altPhone] > 1);
      if (isPhoneDup) totalDuplicate++;

      // Duplicate Code within the SAME daily name
      const codeTrim = (row.code || "").trim();
      if (codeTrim) {
        const dailyTrim = (row.daily || "").trim();
        const dcKey = `${dailyTrim}|||${codeTrim}`;
        if ((duplicateIndicators.dailyCodeCounts[dcKey] || 0) > 1) {
          duplicateCodeCount++;
        }
      }

      // Status metrics (unified)
      const unifiedStatus = getUnifiedStatus(row.status);
      if (unifiedStatus === "تم") {
        doneCount++;
        const adj = getEffectivePaidAmount(row);
        if (!isNaN(adj)) doneTotalMoney += adj;
      } else if (unifiedStatus === "تعديل سعر") {
        adjustedCount++;
        const adj = getEffectivePaidAmount(row);
        if (!isNaN(adj)) adjustedTotalMoney += adj;
      } else if (unifiedStatus === "شحن") {
        shippingCount++;
        const adj = getEffectivePaidAmount(row);
        if (!isNaN(adj)) shippingTotalMoney += adj;
      } else if (unifiedStatus === "الغاء") {
        cancelCount++;
      } else if (unifiedStatus === "مؤجل") {
        deferredCount++;
      } else if (unifiedStatus === "قيد التوصيل") {
        pendingDeliveryCount++;
      } else if (unifiedStatus === "مجاش") {
        majashCount++;
      } else if (unifiedStatus === "معلق") {
        pendingHoldCount++;
      }

      // Commission calculations
      const comm = parseFloat(row.repCommission);
      if (!isNaN(comm) && ["تم", "تعديل سعر", "شحن"].includes(unifiedStatus)) {
        representativeCommissionTotal += comm;
      }
    });

    const overallActiveLiquidity = doneTotalMoney + adjustedTotalMoney + shippingTotalMoney;
    totalLiquidityAfterCommission = overallActiveLiquidity - representativeCommissionTotal;

    return {
      total,
      withRep,
      withoutRep,
      totalAmountVal,
      withoutPhone,
      withoutAmount,
      totalDuplicate,
      duplicateCodeCount,
      pendingDeliveryCount,
      doneCount,
      adjustedCount,
      shippingCount,
      deferredCount,
      cancelCount,
      majashCount,
      pendingHoldCount,
      doneTotalMoney,
      adjustedTotalMoney,
      shippingTotalMoney,
      overallActiveLiquidity,
      representativeCommissionTotal,
      totalLiquidityAfterCommission
    };
  }, [invoices, duplicateIndicators]);

  // Scoped stats across all active filters EXCEPT the selected stat card (so card counts cross-filter live & allow quick switching)
  const scopedStatCardsStats = useMemo(() => {
    let withRep = 0;
    let withoutRep = 0;
    let totalAmountVal = 0;
    let withoutPhone = 0;
    let withoutAmount = 0;
    let totalDuplicate = 0;
    let duplicateCodeCount = 0;

    let pendingDeliveryCount = 0;
    let doneCount = 0;
    let adjustedCount = 0;
    let shippingCount = 0;
    let deferredCount = 0;
    let cancelCount = 0;
    let majashCount = 0;
    let pendingHoldCount = 0;

    let doneTotalMoney = 0;
    let adjustedTotalMoney = 0;
    let shippingTotalMoney = 0;

    invoices.forEach((row) => {
      if (!matchesActiveFilters(row, { statTab: true })) return;

      if ((row.rep || "").trim()) withRep++;
      else withoutRep++;

      const amt = parseFloat(row.amount);
      if (!isNaN(amt)) totalAmountVal += amt;
      else withoutAmount++;

      if (!(row.phone || "").trim() && !(row.altPhone || "").trim()) withoutPhone++;

      const isPhoneDup =
        (row.phone && duplicateIndicators.phoneCounts[row.phone] > 1) ||
        (row.altPhone && duplicateIndicators.phoneCounts[row.altPhone] > 1);
      if (isPhoneDup) totalDuplicate++;

      const codeTrim = (row.code || "").trim();
      if (codeTrim) {
        const dailyTrim = (row.daily || "").trim();
        const dcKey = `${dailyTrim}|||${codeTrim}`;
        if ((duplicateIndicators.dailyCodeCounts[dcKey] || 0) > 1) {
          duplicateCodeCount++;
        }
      }

      const unifiedStatus = getUnifiedStatus(row.status);
      if (unifiedStatus === "تم") {
        doneCount++;
        const adj = getEffectivePaidAmount(row);
        if (!isNaN(adj)) doneTotalMoney += adj;
      } else if (unifiedStatus === "تعديل سعر") {
        adjustedCount++;
        const adj = getEffectivePaidAmount(row);
        if (!isNaN(adj)) adjustedTotalMoney += adj;
      } else if (unifiedStatus === "شحن") {
        shippingCount++;
        const adj = getEffectivePaidAmount(row);
        if (!isNaN(adj)) shippingTotalMoney += adj;
      } else if (unifiedStatus === "الغاء") {
        cancelCount++;
      } else if (unifiedStatus === "مؤجل") {
        deferredCount++;
      } else if (unifiedStatus === "قيد التوصيل") {
        pendingDeliveryCount++;
      } else if (unifiedStatus === "مجاش") {
        majashCount++;
      } else if (unifiedStatus === "معلق") {
        pendingHoldCount++;
      }
    });

    return {
      withRep,
      withoutRep,
      totalAmountVal,
      withoutPhone,
      withoutAmount,
      totalDuplicate,
      duplicateCodeCount,
      pendingDeliveryCount,
      doneCount,
      adjustedCount,
      shippingCount,
      deferredCount,
      cancelCount,
      majashCount,
      pendingHoldCount,
      doneTotalMoney,
      adjustedTotalMoney,
      shippingTotalMoney,
    };
  }, [invoices, matchesActiveFilters, duplicateIndicators]);

  const filteredDeliveryStats = scopedStatCardsStats;

  const addBulkPhoneSearchTerms = useCallback((rawText: string) => {
    const parts = rawText
      .split(/[\n,\s\t]+/)
      .map((val) => val.trim())
      .filter((val) => val.length > 0);
    if (parts.length === 0) return false;

    const validParts = parts.filter(
      (part) => normalizeSearchDigits(part).length >= MIN_BULK_PHONE_DIGITS
    );
    if (validParts.length === 0) {
      setBulkPhoneInputHint(
        `يرجى إدخال ${MIN_BULK_PHONE_DIGITS} أرقام على الأقل للبحث السريع.`
      );
      return false;
    }

    setBulkPhoneInputHint("");
    setBulkPhoneSearchTerms((prev) => {
      const seen = new Set(prev.map((p) => normalizeSearchDigits(p)));
      const next = [...prev];
      for (const part of validParts) {
        const key = normalizeSearchDigits(part);
        if (!seen.has(key)) {
          seen.add(key);
          next.push(part);
        }
      }
      return next;
    });
    return true;
  }, []);

  const clearBulkUpdateSearch = useCallback(() => {
    setBulkUpdateInputText("");
    setBulkPhoneSearchTerms([]);
    setBulkPhoneCurrentInput("");
    setBulkPhoneInputHint("");
    setBulkModalVisibleLimit(BULK_MODAL_INITIAL_VISIBLE_ROWS);
  }, []);

  const bulkUpdateActiveField =
    bulkUpdateMode === "code" ? "code" : bulkUpdateSearchField;

  // Check if Bulk Update modal's daily scope matches the main table's already-loaded scope
  const isBulkSameScopeAsMain = useMemo(() => {
    if (bulkDailyMode !== dailyMode) return false;
    if (bulkSelectedDailies.length !== selectedDailies.length) return false;
    const mainSet = new Set(selectedDailies);
    return bulkSelectedDailies.every((d) => mainSet.has(d));
  }, [bulkDailyMode, bulkSelectedDailies, dailyMode, selectedDailies]);

  // Initialize modal daily scope to active daily & rep filter to "all" whenever opened
  useEffect(() => {
    if (!isBulkUpdateModalOpen) {
      bulkLoadAbortRef.current?.abort();
      bulkLoadAbortRef.current = null;
      return;
    }
    setBulkDailyMode("active");
    setBulkRepFilter("");
    setBulkDailiesError("");
    if (dailyMode === "active" && selectedDailies.length > 0) {
      setBulkSelectedDailies([...selectedDailies]);
    } else if (dailySummaries.active.length > 0) {
      setBulkSelectedDailies([dailySummaries.active[0].daily]);
    } else {
      setBulkSelectedDailies([]);
    }
  }, [isBulkUpdateModalOpen]);

  // Load invoices when modal selects different dailies or archived mode
  useEffect(() => {
    if (!isBulkUpdateModalOpen) return;

    bulkLoadAbortRef.current?.abort();
    bulkLoadAbortRef.current = null;

    if (bulkSelectedDailies.length === 0) {
      setBulkLoadedInvoices([]);
      setIsBulkDailiesLoading(false);
      setBulkDailiesError("");
      return;
    }

    if (isBulkSameScopeAsMain) {
      setIsBulkDailiesLoading(false);
      setBulkDailiesError("");
      return;
    }

    const controller = new AbortController();
    bulkLoadAbortRef.current = controller;
    const seq = ++bulkLoadSeqRef.current;

    setIsBulkDailiesLoading(true);
    setBulkDailiesError("");

    fetchInvoicesByDailies(bulkSelectedDailies, bulkDailyMode, controller.signal)
      .then((rows) => {
        if (seq !== bulkLoadSeqRef.current || controller.signal.aborted) return;
        setBulkLoadedInvoices(sortRowsByExcelOrder(rows, bulkSelectedDailies));
      })
      .catch((err: any) => {
        if (seq !== bulkLoadSeqRef.current || controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setBulkDailiesError(err?.message || "تعذر تحميل بيانات اليوميات المحددة.");
        setBulkLoadedInvoices([]);
      })
      .finally(() => {
        if (seq === bulkLoadSeqRef.current) {
          setIsBulkDailiesLoading(false);
          bulkLoadAbortRef.current = null;
        }
      });

    return () => {
      controller.abort();
    };
  }, [isBulkUpdateModalOpen, bulkSelectedDailies, bulkDailyMode, isBulkSameScopeAsMain]);

  // Active source dataset for the Bulk Update modal
  const bulkSourceInvoices = useMemo(() => {
    if (bulkSelectedDailies.length === 0) return [];
    return isBulkSameScopeAsMain ? invoices : bulkLoadedInvoices;
  }, [bulkSelectedDailies.length, isBulkSameScopeAsMain, invoices, bulkLoadedInvoices]);

  // Available reps inside the selected modal dailies (with counts)
  const bulkAvailableReps = useMemo(() => {
    const counts = new Map<string, number>();
    let withoutRepCount = 0;
    for (let i = 0; i < bulkSourceInvoices.length; i++) {
      const repName = (bulkSourceInvoices[i].rep || "").trim();
      if (!repName) {
        withoutRepCount++;
      } else {
        counts.set(repName, (counts.get(repName) || 0) + 1);
      }
    }
    const items = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));
    return { items, withoutRepCount };
  }, [bulkSourceInvoices]);

  // Reset rep filter if the selected rep doesn't exist in newly loaded dailies
  useEffect(() => {
    if (!bulkRepFilter || bulkRepFilter === "__EMPTY__") return;
    if (isBulkDailiesLoading) return;
    const stillExists = bulkAvailableReps.items.some((item) => item.name === bulkRepFilter);
    if (!stillExists) {
      setBulkRepFilter("");
    }
  }, [bulkAvailableReps, bulkRepFilter, isBulkDailiesLoading]);

  // Pre-normalized digit index built ONLY when modal is open in phone mode & source changes
  const bulkPhoneSearchIndex = useMemo(() => {
    if (!isBulkUpdateModalOpen || bulkUpdateMode !== "phone_any") return [];
    const index: Array<{
      row: InvoiceRow;
      repTrimmed: string;
      phoneDigits: string;
      altPhoneDigits: string;
    }> = [];
    for (let i = 0; i < bulkSourceInvoices.length; i++) {
      const row = bulkSourceInvoices[i];
      const phoneDigits = normalizeSearchDigits(String(row.phone ?? ""));
      const altPhoneDigits = normalizeSearchDigits(String(row.altPhone ?? ""));
      if (phoneDigits || altPhoneDigits) {
        index.push({
          row,
          repTrimmed: (row.rep || "").trim(),
          phoneDigits,
          altPhoneDigits,
        });
      }
    }
    return index;
  }, [bulkSourceInvoices, isBulkUpdateModalOpen, bulkUpdateMode]);

  // Effective phone search digit terms (committed chips + deferred live query >= 4 digits)
  const bulkPhoneEffectiveDigitTerms = useMemo(() => {
    const unique: string[] = [];
    const seen = new Set<string>();
    const pushTerm = (raw: string) => {
      const digits = normalizeSearchDigits(raw);
      if (digits.length < MIN_BULK_PHONE_DIGITS) return;
      if (!seen.has(digits)) {
        seen.add(digits);
        unique.push(digits);
      }
    };
    for (let i = 0; i < bulkPhoneSearchTerms.length; i++) {
      pushTerm(bulkPhoneSearchTerms[i]);
    }
    if (deferredBulkPhoneInput) {
      const liveParts = deferredBulkPhoneInput.split(/[\n,\s\t]+/);
      for (let i = 0; i < liveParts.length; i++) {
        pushTerm(liveParts[i]);
      }
    }
    return unique;
  }, [bulkPhoneSearchTerms, deferredBulkPhoneInput]);

  // Pre-sorted longest-first for fast cell highlighting without sorting per row
  const bulkPhoneHighlightTerms = useMemo(() => {
    if (bulkPhoneEffectiveDigitTerms.length === 0) return [];
    return [...bulkPhoneEffectiveDigitTerms].sort((a, b) => b.length - a.length);
  }, [bulkPhoneEffectiveDigitTerms]);

  const bulkPhoneCurrentDigitsCount = useMemo(
    () => normalizeSearchDigits(bulkPhoneCurrentInput).length,
    [bulkPhoneCurrentInput]
  );

  // Split pasted keys for bulk update (preserve spaces for non-code text columns)
  const bulkUpdateParsedValues = useMemo(() => {
    if (bulkUpdateMode === "phone_any") {
      return bulkPhoneEffectiveDigitTerms;
    }
    const isSpaceDelimitedField =
      bulkUpdateActiveField === "code" ||
      bulkUpdateActiveField === "m" ||
      bulkUpdateActiveField === "phone" ||
      bulkUpdateActiveField === "altPhone";
    const splitter = isSpaceDelimitedField ? /[\n,\s\t]+/ : /[\n,\t]+/;
    const unique = new Set(
      bulkUpdateInputText
        .split(splitter)
        .map((val) => val.trim())
        .filter((val) => val.length > 0)
    );
    return Array.from(unique);
  }, [bulkUpdateMode, bulkPhoneEffectiveDigitTerms, bulkUpdateInputText, bulkUpdateActiveField]);

  // Find matched invoices for bulk update (filtered by selected dailies + rep filter + search query)
  const bulkUpdateMatchedInvoices = useMemo(() => {
    if (!isBulkUpdateModalOpen || bulkSelectedDailies.length === 0) return [];

    const hasRepFilter = bulkRepFilter !== "";
    const matchesRep = (repVal: string) => {
      if (!hasRepFilter) return true;
      const trimmed = (repVal || "").trim();
      return bulkRepFilter === "__EMPTY__" ? trimmed === "" : trimmed === bulkRepFilter;
    };

    // If user selected a specific rep with no search query, show all shipments for that rep
    if (bulkUpdateParsedValues.length === 0) {
      if (!hasRepFilter) return [];
      return bulkSourceInvoices.filter((row) => matchesRep(row.rep));
    }

    if (bulkUpdateMode === "phone_any") {
      const terms = bulkPhoneEffectiveDigitTerms;
      const termCount = terms.length;
      if (termCount === 0) {
        if (!hasRepFilter) return [];
        return bulkSourceInvoices.filter((row) => matchesRep(row.rep));
      }
      const matched: InvoiceRow[] = [];
      for (let i = 0; i < bulkPhoneSearchIndex.length; i++) {
        const entry = bulkPhoneSearchIndex[i];
        if (hasRepFilter) {
          const isMatchRep =
            bulkRepFilter === "__EMPTY__"
              ? entry.repTrimmed === ""
              : entry.repTrimmed === bulkRepFilter;
          if (!isMatchRep) continue;
        }
        const p = entry.phoneDigits;
        const ap = entry.altPhoneDigits;
        for (let j = 0; j < termCount; j++) {
          const term = terms[j];
          if ((p && p.includes(term)) || (ap && ap.includes(term))) {
            matched.push(entry.row);
            break;
          }
        }
      }
      return matched;
    }

    const lookupSet = new Set(bulkUpdateParsedValues);
    return bulkSourceInvoices.filter((row) => {
      if (!matchesRep(row.rep)) return false;
      const rawVal = (row as unknown as Record<string, unknown>)[bulkUpdateActiveField];
      const valueToCompare = String(rawVal ?? "").trim();
      return valueToCompare !== "" && lookupSet.has(valueToCompare);
    });
  }, [
    isBulkUpdateModalOpen,
    bulkSelectedDailies.length,
    bulkSourceInvoices,
    bulkRepFilter,
    bulkUpdateMode,
    bulkUpdateParsedValues,
    bulkPhoneEffectiveDigitTerms,
    bulkPhoneSearchIndex,
    bulkUpdateActiveField,
  ]);

  const bulkUpdateVisibleInvoices = useMemo(() => {
    if (bulkUpdateMatchedInvoices.length <= bulkModalVisibleLimit) {
      return bulkUpdateMatchedInvoices;
    }
    return bulkUpdateMatchedInvoices.slice(0, bulkModalVisibleLimit);
  }, [bulkUpdateMatchedInvoices, bulkModalVisibleLimit]);

  // Reset visible row cap when search query or modal filters change
  useEffect(() => {
    setBulkModalVisibleLimit(BULK_MODAL_INITIAL_VISIBLE_ROWS);
  }, [
    bulkUpdateMode,
    bulkPhoneEffectiveDigitTerms,
    bulkUpdateInputText,
    bulkRepFilter,
    bulkSelectedDailies,
    bulkDailyMode,
  ]);

  // Clear bulkModalSelectedIds and staged inputs when modal closes or matched invoices change
  useEffect(() => {
    setBulkModalSelectedIds(new Set());
    setBulkModalSelectedRepInput("");
    setBulkModalSelectedStatusInput("");
    setBulkModalCustomCol("daily");
    setBulkModalCustomVal("");
  }, [isBulkUpdateModalOpen, bulkUpdateMatchedInvoices]);

  // Clear staged main bar inputs and color popover when selection becomes empty
  useEffect(() => {
    if (selectedRowIds.size === 0) {
      setBulkRepName("");
      setBulkStatusName("");
      setBulkCustomCol("daily");
      setBulkCustomVal("");
      setOpenColorPicker(null);
    }
  }, [selectedRowIds.size]);

  // Close top toolbar color picker on outside click or Escape
  useEffect(() => {
    if (!openToolbarColorPicker) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        toolbarColorPickerRef.current &&
        !toolbarColorPickerRef.current.contains(e.target as Node)
      ) {
        setOpenToolbarColorPicker(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenToolbarColorPicker(null);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [openToolbarColorPicker]);

  // Clear staged bulk modal inputs when selection becomes empty
  useEffect(() => {
    if (bulkModalSelectedIds.size === 0) {
      setBulkModalSelectedRepInput("");
      setBulkModalSelectedStatusInput("");
      setBulkModalCustomCol("daily");
      setBulkModalCustomVal("");
    }
  }, [bulkModalSelectedIds.size]);

  // Visible Statistics for the current filtered rows (ignoring hidden rows)
  const visibleStats = useMemo(() => {
    let paidTotal = 0;
    let repCommissionTotal = 0;
    let shippingTotal = 0;
    let amountColTotal = 0;
    let shippingColTotal = 0;
    let netColTotal = 0;
    const uniqueReps = new Set<string>();
    
    filteredInvoices.forEach((row) => {
      const unifiedStatus = getUnifiedStatus(row.status);
      const repClean = (row.rep || "").trim();

      const rawAmount = parseFloat(row.amount);
      if (!isNaN(rawAmount)) {
        amountColTotal += rawAmount;
      }
      const rawShipping = parseFloat(row.shipping);
      if (!isNaN(rawShipping)) {
        shippingColTotal += rawShipping;
      }
      const rawNet = parseFloat(row.net);
      if (!isNaN(rawNet)) {
        netColTotal += rawNet;
      }
      
      if (["تم", "تعديل سعر", "شحن"].includes(unifiedStatus)) {
        const adj = getEffectivePaidAmount(row);
        if (!isNaN(adj)) {
          paidTotal += adj;
        }
        const comm = parseFloat(row.repCommission);
        if (!isNaN(comm)) {
          repCommissionTotal += comm;
        }
        const ship = parseFloat(row.shipping);
        if (!isNaN(ship)) {
          shippingTotal += ship;
        }
      }

      // Representatives counter according to visible bills with unified statuses
      if (repClean && ["تم", "تعديل سعر", "شحن", "الغاء", "مؤجل"].includes(unifiedStatus)) {
        uniqueReps.add(repClean);
      }
    });
    
    const afterCommissionTotal = paidTotal - repCommissionTotal;
    const tawreedTotal = paidTotal - repCommissionTotal;
    const netTotal = paidTotal - shippingTotal;
    
    return {
      paidTotal,
      repCommissionTotal,
      afterCommissionTotal,
      tawreedTotal,
      amountColTotal,
      shippingColTotal,
      netColTotal,
      shippingTotal,
      netTotal,
      visibleRepsCount: uniqueReps.size
    };
  }, [filteredInvoices]);

  // Pagination slice
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredInvoices.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredInvoices, currentPage, rowsPerPage]);

  const totalPages = Math.ceil(filteredInvoices.length / rowsPerPage);

  // Faceted unique values & counts for the active column header filter popup
  const activeColumnFilterMeta = useMemo(() => {
    if (!activeColFilterDropdown) {
      return { values: [] as string[], counts: {} as Record<string, number>, totalRows: 0 };
    }
    const counts: Record<string, number> = {};
    let totalRows = 0;

    invoices.forEach((row) => {
      if (!matchesActiveFilters(row, { colKey: activeColFilterDropdown })) return;
      totalRows++;
      const raw = String((row as any)[activeColFilterDropdown] || "").trim();
      const val =
        activeColFilterDropdown === "status" ? (getUnifiedStatus(raw) || raw) : raw;
      if (val) {
        counts[val] = (counts[val] || 0) + 1;
      }
    });

    // Keep any currently checked values visible (with count 0) so the user can uncheck them
    const existingSelection = colFilters[activeColFilterDropdown];
    if (Array.isArray(existingSelection)) {
      existingSelection.forEach((v) => {
        if (v && counts[v] === undefined) {
          counts[v] = 0;
        }
      });
    }

    const arr = Object.keys(counts);
    if (activeColFilterDropdown === "status") {
      arr.sort((a, b) => {
        const ia = UNIFIED_STATUSES.indexOf(a as any);
        const ib = UNIFIED_STATUSES.indexOf(b as any);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b, "ar");
      });
    } else {
      arr.sort((a, b) => a.localeCompare(b, "ar"));
    }

    return { values: arr, counts, totalRows };
  }, [invoices, activeColFilterDropdown, matchesActiveFilters, colFilters]);

  // Sidebar list counts dynamically cross-filtered by all OTHER active filters & stat cards
  const sidebarDataList = useMemo(() => {
    const term = deferredSidebarSearch.trim().toLowerCase();
    const frequencyMap: Record<string, number> = {};
    const excludeFacet =
      sidebarTab === "sender"
        ? { sender: true }
        : sidebarTab === "rep"
          ? { rep: true }
          : sidebarTab === "status"
            ? { status: true }
            : { colKey: sidebarTab };

    let totalMatchingOtherFilters = 0;

    invoices.forEach((row) => {
      if (!matchesActiveFilters(row, excludeFacet)) return;
      totalMatchingOtherFilters++;
      const raw = String((row as any)[sidebarTab] || "").trim();
      const val =
        sidebarTab === "status"
          ? (getUnifiedStatus(raw) || raw || "غير محدد")
          : (raw || "غير محدد");
      frequencyMap[val] = (frequencyMap[val] || 0) + 1;
    });

    // Keep currently selected items visible (with count 0) so users can always see and clear them
    const currentSelectedForTab =
      sidebarTab === "sender"
        ? selectedSenderFilters
        : sidebarTab === "rep"
          ? selectedRepFilters
          : sidebarTab === "status"
            ? selectedStatusFilters
            : colFilters[sidebarTab] || [];

    currentSelectedForTab.forEach((sel) => {
      if (sel && sel !== "الكل" && frequencyMap[sel] === undefined) {
        frequencyMap[sel] = 0;
      }
    });

    const items = Object.entries(frequencyMap)
      .map(([name, count]) => ({ name, count }))
      .filter((item) => (term ? item.name.toLowerCase().includes(term) : true))
      .sort((a, b) => {
        if (sidebarTab === "status") {
          const ia = UNIFIED_STATUSES.indexOf(a.name as any);
          const ib = UNIFIED_STATUSES.indexOf(b.name as any);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
        }
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name, "ar");
      });

    if (!term || "الكل".includes(term)) {
      items.unshift({
        name: "الكل",
        count: totalMatchingOtherFilters,
      });
    }

    return items;
  }, [
    invoices,
    sidebarTab,
    deferredSidebarSearch,
    matchesActiveFilters,
    selectedSenderFilters,
    selectedRepFilters,
    selectedStatusFilters,
    colFilters,
  ]);

  // Memoized unique representative list for the header combobox selection
  const uniqueReps = useMemo(() => {
    const repsSet = new Set<string>();
    invoices.forEach((inv) => {
      const rep = (inv.rep || "").trim();
      if (rep) {
        repsSet.add(rep);
      }
    });
    return Array.from(repsSet).sort((a, b) => a.localeCompare(b, "ar"));
  }, [invoices]);

  const buildPricePromptItems = useCallback(
    (rows: InvoiceRow[], targetStatus: string): PriceInputModalItem[] =>
      rows.map((r) => ({
        id: r._id,
        m: String(r.m || ""),
        code: String(r.code || ""),
        customerName: String(r.customerName || "غير محدد"),
        oldStatus: String(r.status || ""),
        originalAmount: String(r.amount || ""),
        currentAdjusted: String(r.adjustedPrice || ""),
        suggestedPrice: getInitialSuggestedPrice(
          r.status,
          targetStatus,
          r.amount,
          r.adjustedPrice
        ),
      })),
    []
  );

  // Handle batch cell edit update safely in a single transaction
  const handleBatchCellBlur = (
    rowId: number,
    updates: { colKey: string; newValue: string }[],
    priceMap?: Record<number, string>
  ) => {
    const originalRowForPrompt = invoices.find((r) => r._id === rowId);
    if (!originalRowForPrompt) return;

    const statusUpdate = updates.find((u) => u.colKey === "status");
    if (statusUpdate) {
      const oldStatus = String(originalRowForPrompt.status || "");
      const newStatus = statusUpdate.newValue.trim();
      if (newStatus !== oldStatus) {
        const preCheck = resolveAdjustedPrice(
          oldStatus,
          newStatus,
          String(originalRowForPrompt.amount || ""),
          String(originalRowForPrompt.adjustedPrice || ""),
          priceMap?.[rowId],
          String(originalRowForPrompt.statusReason || "")
        );
        if (preCheck.needsPricePrompt) {
          setPendingPriceInput({
            targetStatus: newStatus,
            items: buildPricePromptItems([originalRowForPrompt], newStatus),
            onConfirm: (enteredPrices) => {
              handleBatchCellBlur(rowId, updates, enteredPrices);
              showToast(`تم تعديل عمود ${getColumnDisplayLabel("status")} والمدفوع`);
            },
          });
          return;
        }
      }
    }

    runWithSupervisor(() => {
      const originalRowEntry = invoices.find((r) => r._id === rowId);
      if (!originalRowEntry) return;

      let updatedRow = { ...originalRowEntry };
      const historyEntries: ActionHistoryEntry[] = [];
      const modifiedCellsUpdates: Record<string, string> = {};
      const eventLabel = updates.length === 1 ? "تعديل مباشر" : "تعديل عبر QR";

      updates.forEach(({ colKey, newValue }) => {
        const oldVal = String((originalRowEntry as any)[colKey] || "");
        const cleanedNewVal = newValue.trim();
        const hasStatusPriceOverride =
          colKey === "status" &&
          priceMap !== undefined &&
          priceMap[rowId] !== undefined &&
          String(originalRowEntry.adjustedPrice || "") !== priceMap[rowId];

        if (cleanedNewVal === oldVal && !hasStatusPriceOverride) return;

        // Calculate updated status, adjustedPrice, statusReason based on unified transition rules
        const prevAdjusted = String(updatedRow.adjustedPrice || "");
        const prevReason = String(updatedRow.statusReason || "");
        let statusUpdatedValue = colKey === "status" ? cleanedNewVal : String(updatedRow.status || "");
        let adjustedPriceUpdatedValue = colKey === "adjustedPrice" ? cleanedNewVal : prevAdjusted;
        let statusReasonUpdatedValue = colKey === "statusReason" ? cleanedNewVal : prevReason;

        if (colKey === "status") {
          const resolved = resolveAdjustedPrice(
            oldVal,
            cleanedNewVal,
            String(originalRowEntry.amount || ""),
            prevAdjusted,
            priceMap?.[rowId],
            prevReason
          );
          adjustedPriceUpdatedValue = resolved.adjustedPrice;
          statusReasonUpdatedValue = resolved.statusReason;
        }

        if (cleanedNewVal !== oldVal) {
          historyEntries.push(
            buildHistoryEntry({
              actionType: "cell_edit",
              row: originalRowEntry,
              id: rowId,
              col: colKey,
              colLabel: getColumnDisplayLabel(colKey),
              oldVal,
              newVal: cleanedNewVal,
              eventLabel,
            })
          );
          modifiedCellsUpdates[`${rowId}_${colKey}`] = oldVal;
        }

        // If adjustedPrice changed automatically or via PriceInputModal, track & log it too
        if (adjustedPriceUpdatedValue !== prevAdjusted && colKey !== "adjustedPrice") {
          modifiedCellsUpdates[`${rowId}_adjustedPrice`] = String(originalRowEntry.adjustedPrice || "");
          historyEntries.push(
            buildHistoryEntry({
              actionType: "cell_edit",
              row: originalRowEntry,
              id: rowId,
              col: "adjustedPrice",
              colLabel: getColumnDisplayLabel("adjustedPrice"),
              oldVal: prevAdjusted,
              newVal: adjustedPriceUpdatedValue,
              eventLabel,
            })
          );
        }

        // If statusReason changed, track its modifications too
        if (statusReasonUpdatedValue !== prevReason && colKey !== "statusReason") {
          modifiedCellsUpdates[`${rowId}_statusReason`] = String(originalRowEntry.statusReason || "");
        }

        // Apply to updatedRow
        (updatedRow as any)[colKey] = cleanedNewVal;
        updatedRow.status = statusUpdatedValue;
        updatedRow.adjustedPrice = adjustedPriceUpdatedValue;
        updatedRow.statusReason = statusReasonUpdatedValue;
      });

      if (historyEntries.length === 0) return;

      const dbPatch: Partial<InvoiceRow> = {
        event: updates.length === 1 ? `تعديل ${updates[0].colKey}` : "تعديل عبر المسح السريع/QR",
        employeeName: supervisorNameRef.current,
      };
      updates.forEach(({ colKey }) => {
        (dbPatch as any)[colKey] = (updatedRow as any)[colKey];
      });
      if (updatedRow.status !== originalRowEntry.status) {
        dbPatch.status = updatedRow.status;
      }
      if (updatedRow.adjustedPrice !== originalRowEntry.adjustedPrice) {
        dbPatch.adjustedPrice = updatedRow.adjustedPrice;
      }
      if (updatedRow.statusReason !== originalRowEntry.statusReason) {
        dbPatch.statusReason = updatedRow.statusReason;
      }

      const prevModSnapshot = { ...modifiedCells };

      setModifiedCells((prev) => {
        const copy = { ...prev };
        Object.entries(modifiedCellsUpdates).forEach(([key, value]) => {
          if (!(key in copy)) {
            copy[key] = value;
          } else if (copy[key] === (updatedRow as any)[key.split("_")[1]]) {
            delete copy[key];
          }
        });
        return copy;
      });

      const optimisticRow: InvoiceRow = {
        ...updatedRow,
        event: dbPatch.event!,
        employeeName: supervisorNameRef.current,
      };
      optimisticRow._search = buildSearchIndex(optimisticRow);

      setInvoices((prev) =>
        prev.map((r) => (r._id === rowId ? optimisticRow : r))
      );

      // Persist directly to Supabase; revert UI cleanly on failure
      updateInvoiceFields(rowId, dbPatch)
        .then(() => {
          setHistory((prev) => [...prev, ...historyEntries]);
        })
        .catch((err: any) => {
          setInvoices((prev) =>
            prev.map((r) => (r._id === rowId ? originalRowEntry : r))
          );
          setModifiedCells(prevModSnapshot);
          showToast(`فشل حفظ التعديل في القاعدة (تم التراجع): ${err?.message || err}`);
        });
    });
  };

  const getColumnDisplayLabel = useCallback(
    (colKey: string): string =>
      colConfigs.find((c) => c.key === colKey)?.label ||
      INITIAL_COLUMNS.find((c) => c.key === colKey)?.label ||
      colKey,
    [colConfigs]
  );

  const editableColumnOptions = useMemo<ColumnOption[]>(
    () =>
      colConfigs
        .filter(
          (c) =>
            !c.key.startsWith("_") &&
            c.key !== "quickRep" &&
            c.key !== "event" &&
            c.key !== "employeeName" &&
            c.key in ROW_TO_DB_COLUMNS
        )
        .map((c) => ({ key: c.key, label: c.label })),
    [colConfigs]
  );

  const getRowDisplayLabel = useCallback((row: InvoiceRow): string => {
    const name = (row.customerName || "").trim() || "شحنة بدون اسم";
    if ((row.code || "").trim()) return `${name} (${row.code.trim()})`;
    if ((row.m || "").trim()) return `${name} (#${row.m.trim()})`;
    return name;
  }, []);

  // Handle cell edit direct update (shows Before/After confirmation or mandatory PriceInputModal)
  const handleCellBlur = (
    rowId: number,
    colKey: string,
    newValue: string,
    tdEl?: HTMLElement | null
  ) => {
    const originalRow = invoices.find((r) => r._id === rowId);
    if (!originalRow) return;
    const oldVal = String((originalRow as any)[colKey] || "");
    const cleanedNewVal = newValue.trim();
    if (cleanedNewVal === oldVal) return;

    const fieldLabel = getColumnDisplayLabel(colKey);
    const restoreDomText = () => {
      if (!tdEl) return;
      // Restore only the text node(s), keeping any fill-handle span intact
      Array.from(tdEl.childNodes)
        .map((n) => n as ChildNode)
        .forEach((n) => {
          if (!(n instanceof HTMLElement && n.hasAttribute("data-fill-handle"))) {
            tdEl.removeChild(n);
          }
        });
      tdEl.insertBefore(document.createTextNode(oldVal), tdEl.firstChild);
    };

    // For "تعديل سعر" or "شحن", open mandatory PriceInputModal directly (cancel restores DOM text)
    if (colKey === "status") {
      const preCheck = resolveAdjustedPrice(
        oldVal,
        cleanedNewVal,
        String(originalRow.amount || ""),
        String(originalRow.adjustedPrice || ""),
        undefined,
        String(originalRow.statusReason || "")
      );
      if (preCheck.needsPricePrompt) {
        setPendingPriceInput({
          targetStatus: cleanedNewVal,
          items: buildPricePromptItems([originalRow], cleanedNewVal),
          onConfirm: (priceByRowId) => {
            handleBatchCellBlur(rowId, [{ colKey, newValue: cleanedNewVal }], priceByRowId);
            showToast(`تم تعديل عمود ${fieldLabel} والمدفوع`);
          },
          onCancel: restoreDomText,
        });
        return;
      }
    }

    setPendingTableEdit({
      title: "تأكيد تعديل الخلية",
      subtitle: `عمود: ${fieldLabel} · اضغط Enter للتأكيد أو Esc للإلغاء`,
      items: [
        {
          rowId,
          label: getRowDisplayLabel(originalRow),
          fieldLabel,
          beforeValue: oldVal,
          afterValue: cleanedNewVal,
          kind: "text",
        },
      ],
      onConfirm: () => {
        handleBatchCellBlur(rowId, [{ colKey, newValue: cleanedNewVal }]);
        showToast(`تم تعديل عمود ${fieldLabel}`);
      },
      onCancel: restoreDomText,
    });
  };

  // Helper to check if a cell is a duplicate phone/altPhone or duplicate code
  const isDuplicateCell = (row: InvoiceRow, colKey: string): "phone" | "code" | null => {
    if (colKey === "phone" && row.phone && duplicateIndicators.phoneCounts[row.phone] > 1) {
      return "phone";
    }
    if (colKey === "altPhone" && row.altPhone && duplicateIndicators.phoneCounts[row.altPhone] > 1) {
      return "phone";
    }
    if (colKey === "code" && row.code) {
      const codeTrim = row.code.trim();
      const dailyTrim = (row.daily || "").trim();
      const dcKey = `${dailyTrim}|||${codeTrim}`;
      if (
        duplicateIndicators.codeCounts[row.code] > 1 ||
        (duplicateIndicators.dailyCodeCounts[dcKey] || 0) > 1
      ) {
        return "code";
      }
    }
    return null;
  };

  // Cell inline style to highlight active edits or errors
  const getCellClassName = (row: InvoiceRow, colKey: string) => {
    let className = "px-3 py-2 text-sm border-b border-gray-200 dark:border-gray-800 transition-colors duration-150 align-middle truncate focus:bg-blue-50 focus:outline-none dark:focus:bg-blue-950/40 ";
    const modKey = `${row._id}_${colKey}`;
    
    // Modified cells — crisp & clearly visible in both Light and Dark mode
    if (modKey in modifiedCells) {
      className += "bg-amber-100/90 dark:bg-amber-500/25 text-amber-950 dark:text-amber-100 font-semibold shadow-[inset_0_0_0_1px_rgba(245,158,11,0.55)] dark:shadow-[inset_0_0_0_1px_rgba(251,191,36,0.6)] ";
    }
    
    // High-contrast duplicate highlighting (preserved even when row fill/text color changes)
    const dupKind = isDuplicateCell(row, colKey);
    if (dupKind === "phone") {
      className += "text-emerald-800 dark:text-emerald-200 font-bold bg-emerald-100/95 dark:bg-emerald-500/25 shadow-[inset_0_0_0_1.5px_rgba(16,185,129,0.8)] dark:shadow-[inset_0_0_0_1.5px_rgba(52,211,153,0.75)] ";
    } else if (dupKind === "code") {
      className += "text-rose-800 dark:text-rose-200 font-bold bg-rose-100/95 dark:bg-rose-500/25 shadow-[inset_0_0_0_1.5px_rgba(244,63,94,0.85)] dark:shadow-[inset_0_0_0_1.5px_rgba(251,113,133,0.8)] ";
    }

    // Highlight missing values
    if (colKey === "amount" && (row.amount === "" || isNaN(parseFloat(row.amount)))) {
      className += "bg-red-50 dark:bg-red-500/20 text-red-600 dark:text-red-300 font-semibold ";
    }

    return className;
  };

  // Revert a single history entry (persists revert/re-insert directly to Supabase)
  const revertHistoryEntry = useCallback(
    async (entry: ActionHistoryEntry) => {
      if (entry.reverted) return;

      if (entry.actionType === "delete") {
        if (!entry.deletedRawDbRow && !entry.deletedRow) {
          showToast("لا تتوفر بيانات الشحنة للاسترجاع");
          return;
        }
        try {
          const inserted = entry.deletedRawDbRow
            ? await insertRawInvoiceRow(entry.deletedRawDbRow)
            : await insertInvoiceRow(entry.deletedRow!);
          setInvoices((prev) => {
            if (prev.some((r) => r._id === inserted._id)) return prev;
            return [...prev, inserted].sort((a, b) => a._id - b._id);
          });
          if (entry.deletedRowStyle) {
            setRowStyles((prev) => ({
              ...prev,
              [inserted._id]: entry.deletedRowStyle!,
            }));
          }
          setHistory((prev) =>
            prev.map((h) => (h.entryId === entry.entryId ? { ...h, reverted: true } : h))
          );
          showToast(`تم استرجاع الشحنة إلى قاعدة البيانات: ${entry.customerName}`);
        } catch (err: any) {
          showToast(`فشل استرجاع الشحنة إلى القاعدة: ${err?.message || err}`);
        }
        return;
      }

      if (entry.actionType === "color_bg" || entry.actionType === "color_text") {
        const prop = entry.actionType === "color_bg" ? "bg" : "color";
        const restoreVal = entry.oldVal || "";
        setRowStyles((prev) => {
          const next = { ...prev };
          const cur = next[entry.id] ? { ...next[entry.id] } : {};
          if (restoreVal) cur[prop] = restoreVal;
          else delete cur[prop];
          if (cur.bg || cur.color) next[entry.id] = cur;
          else delete next[entry.id];
          return next;
        });
        setHistory((prev) =>
          prev.map((h) => (h.entryId === entry.entryId ? { ...h, reverted: true } : h))
        );
        showToast(
          entry.actionType === "color_bg"
            ? "تم إرجاع لون الخلية السابق"
            : "تم إرجاع لون الخط السابق"
        );
        return;
      }

      // Default: revert cell value edit in Supabase first, then update UI
      const existingRow = invoices.find((r) => r._id === entry.id);
      if (!existingRow) {
        showToast("لم يتم العثور على الصف للتراجع عنه");
        return;
      }

      const executeSingleRevert = async (
        enteredPrice?: string,
        pairedAdjEntry?: ActionHistoryEntry
      ) => {
        const patch: Partial<InvoiceRow> = {
          [entry.col]: entry.oldVal,
          employeeName: supervisorNameRef.current,
          event: `تراجع عن تعديل ${entry.colLabel || entry.col}`,
        };
        const stateUpdate: Partial<InvoiceRow> = { [entry.col]: entry.oldVal };
        const modKeysToClear: string[] = [`${entry.id}_${entry.col}`];
        const revertedEntryIds = new Set<string>([entry.entryId]);

        if (entry.col === "status") {
          const resolved = resolveAdjustedPrice(
            String(existingRow.status || ""),
            entry.oldVal,
            String(existingRow.amount || ""),
            String(existingRow.adjustedPrice || ""),
            enteredPrice,
            String(existingRow.statusReason || "")
          );
          if (resolved.adjustedPrice !== String(existingRow.adjustedPrice || "")) {
            patch.adjustedPrice = resolved.adjustedPrice;
            stateUpdate.adjustedPrice = resolved.adjustedPrice;
            modKeysToClear.push(`${entry.id}_adjustedPrice`);
          }
          if (resolved.statusReason !== String(existingRow.statusReason || "")) {
            patch.statusReason = resolved.statusReason;
            stateUpdate.statusReason = resolved.statusReason;
            modKeysToClear.push(`${entry.id}_statusReason`);
          }
          if (pairedAdjEntry) {
            revertedEntryIds.add(pairedAdjEntry.entryId);
          }
        } else if (entry.col === "adjustedPrice" && enteredPrice !== undefined) {
          patch.adjustedPrice = enteredPrice;
          stateUpdate.adjustedPrice = enteredPrice;
        }

        try {
          await updateInvoiceFields(entry.id, patch);

          setInvoices((prev) =>
            prev.map((r) => {
              if (r._id === entry.id) {
                const revertedRow = { ...r, ...stateUpdate };
                revertedRow._search = buildSearchIndex(revertedRow);
                return revertedRow;
              }
              return r;
            })
          );

          setModifiedCells((prev) => {
            const copy = { ...prev };
            for (const mk of modKeysToClear) {
              delete copy[mk];
            }
            return copy;
          });

          setHistory((prev) =>
            prev.map((h) => (revertedEntryIds.has(h.entryId) ? { ...h, reverted: true } : h))
          );
          showToast(`تم التراجع عن تعديل (${entry.colLabel || entry.col})`);
        } catch (err: any) {
          showToast(`فشل حفظ التراجع في القاعدة: ${err?.message || err}`);
        }
      };

      // Guard status reverts through resolveAdjustedPrice so paid rules are never bypassed silently
      if (entry.col === "status") {
        const pairedAdjEntry = history.find(
          (h) =>
            !h.reverted &&
            h.entryId !== entry.entryId &&
            h.id === entry.id &&
            h.col === "adjustedPrice" &&
            h.actionType === entry.actionType &&
            Math.abs((h.timestamp || 0) - (entry.timestamp || 0)) < 2000
        );
        const preCheck = resolveAdjustedPrice(
          String(existingRow.status || ""),
          entry.oldVal,
          String(existingRow.amount || ""),
          String(existingRow.adjustedPrice || ""),
          undefined,
          String(existingRow.statusReason || "")
        );
        if (preCheck.needsPricePrompt) {
          const suggested =
            pairedAdjEntry && (pairedAdjEntry.oldVal || "").trim() !== ""
              ? pairedAdjEntry.oldVal
              : getInitialSuggestedPrice(
                  existingRow.status,
                  entry.oldVal,
                  existingRow.amount,
                  existingRow.adjustedPrice
                );
          setPendingPriceInput({
            targetStatus: entry.oldVal,
            items: [
              {
                ...buildPricePromptItems([existingRow], entry.oldVal)[0],
                suggestedPrice: suggested,
              },
            ],
            onConfirm: (priceByRowId) => {
              void executeSingleRevert(priceByRowId[existingRow._id], pairedAdjEntry);
            },
          });
          return;
        }
        await executeSingleRevert(undefined, pairedAdjEntry);
        return;
      }

      // Guard reverting adjustedPrice to blank while the row remains in a paid status
      if (
        entry.col === "adjustedPrice" &&
        !(entry.oldVal || "").trim() &&
        (isPricePromptStatus(existingRow.status) || getUnifiedStatus(existingRow.status) === "تم")
      ) {
        setPendingPriceInput({
          targetStatus: existingRow.status,
          items: buildPricePromptItems([existingRow], existingRow.status),
          onConfirm: (priceByRowId) => {
            void executeSingleRevert(priceByRowId[existingRow._id]);
          },
        });
        return;
      }

      await executeSingleRevert();
    },
    [invoices, history, buildPricePromptItems, showToast]
  );

  // Revert multiple selected history entries sequentially and persist every change to Supabase
  const revertHistoryEntries = useCallback(
    async (entries: ActionHistoryEntry[]) => {
      const targets = entries.filter((e) => !e.reverted);
      if (targets.length === 0) return;

      const executeBatchRevert = async (priceMap?: Record<number, string>) => {
        const succeededIds = new Set<string>();
        const restoredRows: InvoiceRow[] = [];
        const restoredStyles: Record<number, { bg?: string; color?: string }> = {};
        const cellUpdates = new Map<number, Record<string, string>>();
        const colorPatches: Array<{ id: number; prop: "bg" | "color"; val: string }> = [];
        const clearedModKeys: string[] = [];
        let failedCount = 0;
        let firstError = "";

        const pairedAdjEntryByRowId = new Map<number, ActionHistoryEntry>();
        targets.forEach((t) => {
          if (t.col === "adjustedPrice" && t.actionType !== "delete" && t.actionType !== "color_bg" && t.actionType !== "color_text") {
            pairedAdjEntryByRowId.set(t.id, t);
          }
        });

        for (const entry of targets) {
          if (entry.actionType === "delete") {
            if (!entry.deletedRawDbRow && !entry.deletedRow) {
              failedCount++;
              if (!firstError) firstError = "لا تتوفر بيانات كاملة لبعض الشحنات المحذوفة";
              continue;
            }
            try {
              const inserted = entry.deletedRawDbRow
                ? await insertRawInvoiceRow(entry.deletedRawDbRow)
                : await insertInvoiceRow(entry.deletedRow!);
              restoredRows.push(inserted);
              if (entry.deletedRowStyle) {
                restoredStyles[inserted._id] = entry.deletedRowStyle;
              }
              succeededIds.add(entry.entryId);
            } catch (err: any) {
              failedCount++;
              if (!firstError) firstError = err?.message || String(err);
            }
            continue;
          }

          if (entry.actionType === "color_bg" || entry.actionType === "color_text") {
            const prop = entry.actionType === "color_bg" ? "bg" : "color";
            colorPatches.push({ id: entry.id, prop, val: entry.oldVal || "" });
            succeededIds.add(entry.entryId);
            continue;
          }

          // Skip paired adjustedPrice entries if handled jointly with the status revert for the same row
          const rowSnapshot = invoices.find((r) => r._id === entry.id);
          const hasStatusInBatch = targets.some(
            (t) =>
              t.id === entry.id &&
              t.col === "status" &&
              t.actionType !== "delete" &&
              t.actionType !== "color_bg" &&
              t.actionType !== "color_text"
          );
          if (entry.col === "adjustedPrice" && hasStatusInBatch && !priceMap?.[entry.id]) {
            const pairedVal = (entry.oldVal || "").trim();
            if (pairedVal !== "" || !rowSnapshot) {
              try {
                await updateInvoiceFields(entry.id, {
                  adjustedPrice: entry.oldVal,
                  employeeName: supervisorNameRef.current,
                  event: `تراجع جماعي عن تعديل ${entry.colLabel || entry.col}`,
                });
                const existingPatch = cellUpdates.get(entry.id) || {};
                existingPatch.adjustedPrice = entry.oldVal;
                cellUpdates.set(entry.id, existingPatch);
                clearedModKeys.push(`${entry.id}_adjustedPrice`);
                succeededIds.add(entry.entryId);
              } catch (err: any) {
                failedCount++;
                if (!firstError) firstError = err?.message || String(err);
              }
            } else {
              succeededIds.add(entry.entryId);
            }
            continue;
          }

          const patch: Partial<InvoiceRow> = {
            [entry.col]: entry.oldVal,
            employeeName: supervisorNameRef.current,
            event: `تراجع جماعي عن تعديل ${entry.colLabel || entry.col}`,
          };
          const localPatch: Record<string, string> = { [entry.col]: entry.oldVal };
          const modKeys = [`${entry.id}_${entry.col}`];

          if (entry.col === "status" && rowSnapshot) {
            const pairedAdj = pairedAdjEntryByRowId.get(entry.id);
            const resolved = resolveAdjustedPrice(
              String(rowSnapshot.status || ""),
              entry.oldVal,
              String(rowSnapshot.amount || ""),
              String(rowSnapshot.adjustedPrice || ""),
              priceMap?.[entry.id] ?? (pairedAdj && (pairedAdj.oldVal || "").trim() !== "" ? pairedAdj.oldVal : undefined),
              String(rowSnapshot.statusReason || "")
            );
            if (resolved.adjustedPrice !== String(rowSnapshot.adjustedPrice || "")) {
              patch.adjustedPrice = resolved.adjustedPrice;
              localPatch.adjustedPrice = resolved.adjustedPrice;
              modKeys.push(`${entry.id}_adjustedPrice`);
            }
            if (resolved.statusReason !== String(rowSnapshot.statusReason || "")) {
              patch.statusReason = resolved.statusReason;
              localPatch.statusReason = resolved.statusReason;
              modKeys.push(`${entry.id}_statusReason`);
            }
          } else if (entry.col === "adjustedPrice" && priceMap?.[entry.id] !== undefined) {
            patch.adjustedPrice = priceMap[entry.id];
            localPatch.adjustedPrice = priceMap[entry.id];
          }

          // Standard cell value revert in Supabase
          try {
            await updateInvoiceFields(entry.id, patch);

            const existingPatch = cellUpdates.get(entry.id) || {};
            Object.assign(existingPatch, localPatch);
            cellUpdates.set(entry.id, existingPatch);
            clearedModKeys.push(...modKeys);
            succeededIds.add(entry.entryId);
          } catch (err: any) {
            failedCount++;
            if (!firstError) firstError = err?.message || String(err);
          }
        }

        if (restoredRows.length > 0 || cellUpdates.size > 0) {
          setInvoices((prev) => {
            let next = prev.map((row) => {
              const patch = cellUpdates.get(row._id);
              if (!patch) return row;
              const updated = { ...row, ...patch };
              updated._search = buildSearchIndex(updated);
              return updated;
            });
            if (restoredRows.length > 0) {
              const existingIds = new Set(next.map((r) => r._id));
              const toAdd = restoredRows.filter((r) => !existingIds.has(r._id));
              if (toAdd.length > 0) {
                next = [...next, ...toAdd].sort((a, b) => a._id - b._id);
              }
            }
            return next;
          });
        }

        if (Object.keys(restoredStyles).length > 0 || colorPatches.length > 0) {
          setRowStyles((prev) => {
            const next = { ...prev, ...restoredStyles };
            for (const cp of colorPatches) {
              const cur = next[cp.id] ? { ...next[cp.id] } : {};
              if (cp.val) cur[cp.prop] = cp.val;
              else delete cur[cp.prop];
              if (cur.bg || cur.color) next[cp.id] = cur;
              else delete next[cp.id];
            }
            return next;
          });
        }

        if (clearedModKeys.length > 0) {
          setModifiedCells((prev) => {
            const copy = { ...prev };
            for (const k of clearedModKeys) delete copy[k];
            return copy;
          });
        }

        if (succeededIds.size > 0) {
          setHistory((prev) =>
            prev.map((h) => (succeededIds.has(h.entryId) ? { ...h, reverted: true } : h))
          );
        }

        if (failedCount > 0) {
          showToast(
            `تم التراجع عن ${succeededIds.size.toLocaleString("en-US")} عملية وفشل ${failedCount.toLocaleString("en-US")}: ${firstError}`
          );
        } else {
          showToast(
            `تم التراجع عن ${succeededIds.size.toLocaleString("en-US")} عملية بنجاح`
          );
        }
      };

      // Check if any status revert (or blank adjustedPrice revert on a paid status) needs a mandatory price prompt
      const pairedAdjByRow = new Map<number, ActionHistoryEntry>();
      targets.forEach((t) => {
        if (t.col === "adjustedPrice" && t.actionType !== "delete" && t.actionType !== "color_bg" && t.actionType !== "color_text") {
          pairedAdjByRow.set(t.id, t);
        }
      });

      const promptItems: PriceInputModalItem[] = [];
      let promptTargetStatus = "تعديل سعر";
      const seenPromptIds = new Set<number>();

      for (const entry of targets) {
        if (entry.actionType === "delete" || entry.actionType === "color_bg" || entry.actionType === "color_text") {
          continue;
        }
        const rowSnapshot = invoices.find((r) => r._id === entry.id);
        if (!rowSnapshot || seenPromptIds.has(entry.id)) continue;

        if (entry.col === "status") {
          const pairedAdj = pairedAdjByRow.get(entry.id);
          const hasValidPairedAdj = Boolean(pairedAdj && (pairedAdj.oldVal || "").trim() !== "");
          if (hasValidPairedAdj) continue;
          const check = resolveAdjustedPrice(
            String(rowSnapshot.status || ""),
            entry.oldVal,
            String(rowSnapshot.amount || ""),
            String(rowSnapshot.adjustedPrice || ""),
            undefined,
            String(rowSnapshot.statusReason || "")
          );
          if (check.needsPricePrompt) {
            promptTargetStatus = entry.oldVal;
            seenPromptIds.add(entry.id);
            promptItems.push(buildPricePromptItems([rowSnapshot], entry.oldVal)[0]);
          }
        } else if (
          entry.col === "adjustedPrice" &&
          !(entry.oldVal || "").trim() &&
          (isPricePromptStatus(rowSnapshot.status) || getUnifiedStatus(rowSnapshot.status) === "تم")
        ) {
          promptTargetStatus = rowSnapshot.status;
          seenPromptIds.add(entry.id);
          promptItems.push(buildPricePromptItems([rowSnapshot], rowSnapshot.status)[0]);
        }
      }

      if (promptItems.length > 0) {
        setPendingPriceInput({
          targetStatus: promptTargetStatus,
          items: promptItems,
          onConfirm: (priceByRowId) => {
            void executeBatchRevert(priceByRowId);
          },
        });
        return;
      }

      await executeBatchRevert();
    },
    [invoices, buildPricePromptItems, showToast]
  );

  // Undo implementation (Ctrl+Z & header undo button) — reverts the latest non-reverted entry
  const triggerUndo = () => {
    for (let i = history.length - 1; i >= 0; i--) {
      if (!history[i].reverted) {
        revertHistoryEntry(history[i]);
        return;
      }
    }
  };

  // Quick assigning representative to specific row
  const fastAssignRepToRow = (rowId: number) => {
    if (!quickRepName.trim()) {
      alert("برجاء كتابة اسم المندوب في شريط التوزيع السريع أولاً");
      return;
    }
    handleCellBlur(rowId, "rep", quickRepName);
  };

  // Bulk operation actions
  const toggleSelectRow = (id: number) => {
    setSelectedRowIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) copy.delete(id);
      else copy.add(id);
      return copy;
    });
  };

  const toggleSelectAllRows = () => {
    if (selectedRowIds.size === filteredInvoices.length) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(filteredInvoices.map((r) => r._id)));
    }
  };

  const handleBulkRepAssign = () => {
    if (!quickRepName.trim()) {
      alert("برجاء كتابة اسم المندوب في مربع التوزيع");
      return;
    }
    if (selectedRowIds.size === 0) {
      alert("برجاء تحديد الفواتير المراد تعديلها");
      return;
    }

    runWithSupervisor(() => {
      setInvoices((prev) =>
        prev.map((r) => {
          if (selectedRowIds.has(r._id)) {
            const modKey = `${r._id}_rep`;
            setModifiedCells((prevMod) => ({
              ...prevMod,
              [modKey]: prevMod[modKey] || r.rep
            }));
            const updated = {
              ...r,
              rep: quickRepName,
              employeeName: supervisorNameRef.current,
              event: "تعديل مندوب جماعي"
            };
            updated._search = buildSearchIndex(updated);
            return updated;
          }
          return r;
        })
      );
      setSelectedRowIds(new Set());
      alert(`تم بنجاح تعيين المندوب لـ ${selectedRowIds.size} شحنة.`);
    });
  };

  const buildBulkPreviewItems = (
    repName: string,
    statusName: string,
    targetIds: Set<number>,
    priceMap?: Record<number, string>,
    sourceRows?: InvoiceRow[],
    customCol?: string,
    customVal?: string
  ): BulkChangePreviewItem[] => {
    const items: BulkChangePreviewItem[] = [];
    const adjustedLabel = getColumnDisplayLabel("adjustedPrice");
    const rows = sourceRows || invoices;
    const cleanCustomCol = (customCol || "").trim();
    const cleanCustomVal = (customVal || "").trim();

    rows.forEach((r) => {
      if (!targetIds.has(r._id)) return;
      const changes: BulkChangePreviewItem["changes"] = [];
      let statusChangedAdjusted = false;
      let statusChangedReason = false;

      if (repName) {
        const oldRep = (r.rep || "").trim();
        if (oldRep !== repName) {
          changes.push({ field: "المندوب", before: oldRep, after: repName });
        }
      }

      if (statusName) {
        const oldStatus = (r.status || "").trim();
        const prevAdjusted = String(r.adjustedPrice || "");
        const prevReason = String(r.statusReason || "");
        const resolved = resolveAdjustedPrice(
          oldStatus,
          statusName,
          String(r.amount || ""),
          prevAdjusted,
          priceMap?.[r._id],
          prevReason
        );

        if (oldStatus !== statusName) {
          changes.push({ field: "الحالة", before: oldStatus, after: statusName });
        }
        if (resolved.adjustedPrice !== prevAdjusted) {
          statusChangedAdjusted = true;
          changes.push({
            field: adjustedLabel,
            before: prevAdjusted,
            after: resolved.adjustedPrice,
          });
        }
        if (resolved.statusReason !== prevReason) {
          statusChangedReason = true;
          changes.push({
            field: "سبب الحالة",
            before: prevReason,
            after: resolved.statusReason,
          });
        }
      }

      if (cleanCustomCol && cleanCustomVal) {
        const alreadyHandled =
          (cleanCustomCol === "rep" && Boolean(repName)) ||
          (cleanCustomCol === "status" && Boolean(statusName)) ||
          (cleanCustomCol === "adjustedPrice" && statusChangedAdjusted) ||
          (cleanCustomCol === "statusReason" && statusChangedReason);
        if (!alreadyHandled) {
          const oldVal = String((r as Record<string, any>)[cleanCustomCol] ?? "").trim();
          if (oldVal !== cleanCustomVal) {
            changes.push({
              field: getColumnDisplayLabel(cleanCustomCol),
              before: oldVal,
              after: cleanCustomVal,
            });
          }
        }
      }

      if (changes.length > 0) {
        items.push({
          id: r._id,
          m: String(r.m || ""),
          code: String(r.code || ""),
          customerName: String(r.customerName || "غير محدد"),
          changes,
        });
      }
    });

    return items;
  };

  const openBulkConfirmPreview = (
    target: "main" | "modal" | "qr",
    rawRepName: string,
    rawStatusName: string,
    rawCustomCol?: string,
    rawCustomVal?: string
  ) => {
    const repName = (rawRepName || "").trim();
    const statusName = (rawStatusName || "").trim();
    const customCol = (rawCustomCol || "").trim();
    const customVal = (rawCustomVal || "").trim();
    const hasCustom = customCol !== "" && customVal !== "";
    if (!repName && !statusName && !hasCustom) return;

    if (hasCustom) {
      const dbCol = ROW_TO_DB_COLUMNS[customCol];
      if (!dbCol) {
        showToast("العمود المحدد غير قابل للتعديل.");
        return;
      }
      if (NUMERIC_DB_COLUMNS.has(dbCol)) {
        const parsed = parseNumericValue(customVal);
        if (parsed.error) {
          showToast(
            `قيمة رقمية غير صالحة في عمود «${getColumnDisplayLabel(customCol)}»: "${customVal}"`
          );
          return;
        }
      }
    }

    const targetIds = new Set<number>(
      Array.from(
        target === "main"
          ? selectedRowIds
          : target === "qr"
          ? qrModalSelectedIds
          : bulkModalSelectedIds
      )
    );
    if (targetIds.size === 0) return;

    const sourceRows =
      target === "modal"
        ? bulkSourceInvoices
        : target === "qr"
        ? qrSourceInvoices
        : invoices;

    if (statusName) {
      const promptRows = sourceRows.filter((r) => {
        if (!targetIds.has(r._id)) return false;
        const oldStatus = (r.status || "").trim();
        const prevAdjusted = String(r.adjustedPrice || "").trim();
        if (oldStatus === statusName && prevAdjusted !== "") return false;
        return resolveAdjustedPrice(
          oldStatus,
          statusName,
          String(r.amount || ""),
          prevAdjusted,
          undefined,
          String(r.statusReason || "")
        ).needsPricePrompt;
      });

      if (promptRows.length > 0) {
        setPendingPriceInput({
          targetStatus: statusName,
          items: buildPricePromptItems(promptRows, statusName),
          onConfirm: (priceByRowId) => {
            const items = buildBulkPreviewItems(
              repName,
              statusName,
              targetIds,
              priceByRowId,
              sourceRows,
              hasCustom ? customCol : undefined,
              hasCustom ? customVal : undefined
            );
            setPendingBulkConfirm({
              target,
              repName,
              statusName,
              customCol: hasCustom ? customCol : undefined,
              customVal: hasCustom ? customVal : undefined,
              items,
              priceMap: priceByRowId,
            });
          },
        });
        return;
      }
    }

    const items = buildBulkPreviewItems(
      repName,
      statusName,
      targetIds,
      undefined,
      sourceRows,
      hasCustom ? customCol : undefined,
      hasCustom ? customVal : undefined
    );
    setPendingBulkConfirm({
      target,
      repName,
      statusName,
      customCol: hasCustom ? customCol : undefined,
      customVal: hasCustom ? customVal : undefined,
      items,
    });
  };

  const runVerifiedBulkUpdate = (
    itemsToUpdate: BulkUpdateProgressItem[],
    target: "main" | "modal" | "qr",
    batchSummaryLabel: string
  ) => {
    if (itemsToUpdate.length === 0) return;

    const total = itemsToUpdate.length;
    setBulkUpdateProgress({
      isOpen: true,
      phase: "preparing",
      target,
      batchSummaryLabel,
      total,
      processed: 0,
      updatedCount: 0,
      verifiedCount: 0,
      failedCount: 0,
      statusText: `جاري تجهيز وتجميع ${total.toLocaleString("en-US")} شحنة للتحديث السريع...`,
      errors: [],
      remainingItems: itemsToUpdate,
    });

    (async () => {
      const errors: string[] = [];
      const addUniqueError = (msg: string) => {
        const clean = msg.trim();
        if (!clean) return;
        if (errors.length < 40 && !errors.includes(clean)) {
          errors.push(clean);
        } else if (errors.length === 40 && !errors.includes("تم إخفاء بقية الأخطاء المتكررة.")) {
          errors.push("تم إخفاء بقية الأخطاء المتكررة.");
        }
      };

      const itemById = new Map<number, BulkUpdateProgressItem>();
      itemsToUpdate.forEach((it) => itemById.set(it.id, it));

      // Phase 1: Convert patches to DB payloads and group identical payloads into bulk batches
      const groups = new Map<
        string,
        { dbPatch: Record<string, any>; items: BulkUpdateProgressItem[] }
      >();
      const allColsToVerify = new Set<string>();
      const preparedEntries: Array<{ id: number; expectedDbPatch: Record<string, any> }> = [];
      const prepareFailedIds = new Set<number>();
      let touchesDaily = false;

      for (let i = 0; i < itemsToUpdate.length; i++) {
        const item = itemsToUpdate[i];
        try {
          const dbPatch = rowToDb(item.patch);
          const keys = Object.keys(dbPatch);
          if (keys.length === 0) {
            prepareFailedIds.add(item.id);
            continue;
          }
          keys.forEach((k) => {
            allColsToVerify.add(k);
            if (k === "اليومية") touchesDaily = true;
          });
          preparedEntries.push({ id: item.id, expectedDbPatch: dbPatch });

          const sortedSignatureObj: Record<string, any> = {};
          keys.sort().forEach((k) => {
            sortedSignatureObj[k] = dbPatch[k];
          });
          const signature = JSON.stringify(sortedSignatureObj);
          const existingGroup = groups.get(signature);
          if (existingGroup) {
            existingGroup.items.push(item);
          } else {
            groups.set(signature, { dbPatch, items: [item] });
          }
        } catch (err: any) {
          prepareFailedIds.add(item.id);
          const code = item.snapshot.code ? ` [${item.snapshot.code}]` : "";
          addUniqueError(`تعذر تجهيز الشحنة${code}: ${err?.message || String(err)}`);
        }
      }

      const groupCount = groups.size;
      setBulkUpdateProgress((prev) => ({
        ...prev,
        phase: "updating",
        processed: 0,
        failedCount: prepareFailedIds.size,
        statusText: `جاري تحديث ${preparedEntries.length.toLocaleString("en-US")} شحنة ضمن ${groupCount.toLocaleString("en-US")} دفعة سريعة...`,
        errors: [...errors],
      }));

      // Helper: execute a chunk update with automatic retry and recursive split on error
      // so one duplicate-key/constraint row never blocks the other 149 valid rows in its chunk
      const confirmedUpdatedIds = new Set<number>();
      const failedUpdateIds = new Set<number>(prepareFailedIds);
      let processedUpdateCount = prepareFailedIds.size;

      const formatRowError = (item: BulkUpdateProgressItem, err: any): string => {
        const codeLabel = item.snapshot.code ? `كود ${item.snapshot.code}` : `#${item.id}`;
        const rawCode = err?.code || "";
        const msg = err?.message || String(err);
        if (rawCode === "23505" || msg.includes("duplicate key") || msg.includes("unique")) {
          return `${codeLabel}: تعارض قيمة مكررة (اليومية + كود الشحنة موجود مسبقاً).`;
        }
        return `${codeLabel}: ${msg}`;
      };

      const runChunkWithSplit = async (
        chunkItems: BulkUpdateProgressItem[],
        dbPatch: Record<string, any>
      ): Promise<void> => {
        if (chunkItems.length === 0) return;
        const ids = chunkItems.map((it) => it.id);

        try {
          const updated = await updateInvoicesBatchVerified(ids, dbPatch);
          updated.forEach((id) => confirmedUpdatedIds.add(id));
          processedUpdateCount += chunkItems.length;
          setBulkUpdateProgress((prev) => ({
            ...prev,
            phase: "updating",
            processed: Math.min(total, processedUpdateCount),
            updatedCount: confirmedUpdatedIds.size,
            statusText: `جاري الحفظ في القاعدة: ${Math.min(total, processedUpdateCount).toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
          }));
          return;
        } catch (err: any) {
          const isUniqueOrConstraint =
            err?.code === "23505" ||
            err?.code === "23503" ||
            err?.code === "23514" ||
            err?.code === "22P02";

          // Retry transient errors once on the same chunk
          if (!isUniqueOrConstraint) {
            await new Promise((res) => window.setTimeout(res, 300));
            try {
              const updatedRetry = await updateInvoicesBatchVerified(ids, dbPatch);
              updatedRetry.forEach((id) => confirmedUpdatedIds.add(id));
              processedUpdateCount += chunkItems.length;
              setBulkUpdateProgress((prev) => ({
                ...prev,
                phase: "updating",
                processed: Math.min(total, processedUpdateCount),
                updatedCount: confirmedUpdatedIds.size,
                statusText: `جاري الحفظ في القاعدة: ${Math.min(total, processedUpdateCount).toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
              }));
              return;
            } catch {
              // Fall through to split strategy
            }
          }

          if (chunkItems.length === 1) {
            failedUpdateIds.add(chunkItems[0].id);
            processedUpdateCount += 1;
            addUniqueError(formatRowError(chunkItems[0], err));
            setBulkUpdateProgress((prev) => ({
              ...prev,
              phase: "updating",
              processed: Math.min(total, processedUpdateCount),
              updatedCount: confirmedUpdatedIds.size,
              failedCount: failedUpdateIds.size,
              statusText: `جاري الحفظ في القاعدة: ${Math.min(total, processedUpdateCount).toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
              errors: [...errors],
            }));
            return;
          }

          // Split into smaller sub-batches (e.g. 150 -> 25 -> 1)
          const subSize = chunkItems.length > 25 ? 25 : 1;
          for (let j = 0; j < chunkItems.length; j += subSize) {
            await runChunkWithSplit(chunkItems.slice(j, j + subSize), dbPatch);
          }
        }
      };

      // Phase 2: Run batched updates for every group
      for (const group of groups.values()) {
        for (let i = 0; i < group.items.length; i += BULK_UPDATE_BATCH_SIZE) {
          const chunk = group.items.slice(i, i + BULK_UPDATE_BATCH_SIZE);
          await runChunkWithSplit(chunk, group.dbPatch);
        }
      }

      // Phase 3: Directly read back ALL prepared rows from Supabase to prove every single row saved safely
      setBulkUpdateProgress((prev) => ({
        ...prev,
        phase: "verifying",
        processed: 0,
        statusText: `جاري التحقق المباشر من قاعدة البيانات (${preparedEntries.length.toLocaleString("en-US")} شحنة)...`,
      }));

      let verifiedIds = new Set<number>();
      let verificationSucceeded = false;

      if (preparedEntries.length > 0) {
        try {
          const verifyResult = await verifyInvoicesUpdatedInDb(
            preparedEntries,
            Array.from(allColsToVerify),
            (checked, verifyTotal) => {
              setBulkUpdateProgress((prev) => ({
                ...prev,
                phase: "verifying",
                processed: checked,
                verifiedCount: prev.verifiedCount,
                statusText: `جاري التحقق المباشر من القاعدة: ${checked.toLocaleString("en-US")} / ${verifyTotal.toLocaleString("en-US")}`,
              }));
            }
          );
          verifiedIds = verifyResult.verifiedIds;
          verificationSucceeded = true;

          if (verifyResult.mismatchedIds.size > 0) {
            const sample = Array.from(verifyResult.mismatchedIds)
              .slice(0, 5)
              .map((id) => itemById.get(id)?.snapshot.code || `#${id}`)
              .join("، ");
            addUniqueError(
              `لم تتطابق قيم ${verifyResult.mismatchedIds.size.toLocaleString("en-US")} شحنة في قاعدة البيانات بعد التحديث (قد تكون صلاحيات RLS تمنع تعديلها أو حدث تعارض): ${sample}`
            );
          }
          if (verifyResult.missingIds.size > 0) {
            addUniqueError(
              `تعذر العثور على ${verifyResult.missingIds.size.toLocaleString("en-US")} شحنة أثناء التحقق من قاعدة البيانات (ربما حُذفت).`
            );
          }
        } catch (err: any) {
          verificationSucceeded = false;
          // Fall back to IDs explicitly returned by .select("id") if final read failed
          verifiedIds = confirmedUpdatedIds;
          addUniqueError(
            err?.message || "تعذر إتمام التحقق النهائي من قاعدة البيانات."
          );
        }
      }

      // Commit ONLY rows verified updated in DB to local state, history, and modifiedCells
      const verifiedItems = itemsToUpdate.filter((it) => verifiedIds.has(it.id));
      const remainingItems = itemsToUpdate.filter((it) => !verifiedIds.has(it.id));

      if (verifiedItems.length > 0) {
        const updatedMap = new Map(verifiedItems.map((it) => [it.id, it.updated]));
        setInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));
        if (target === "modal" && !isBulkSameScopeAsMain) {
          setBulkLoadedInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));
        }
        if (target === "qr") {
          if (!isQrSameScopeAsMain) {
            setQrLoadedInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));
          }
          setQrScannedRows((prev) => prev.map((r) => updatedMap.get(r._id) || r));
        }

        const okModEntries: Array<{ key: string; oldVal: string }> = [];
        const okHistoryEntries: ActionHistoryEntry[] = [];
        verifiedItems.forEach((it) => {
          okModEntries.push(...it.modKeys);
          okHistoryEntries.push(...it.entries);
        });

        if (okModEntries.length > 0) {
          setModifiedCells((prevMod) => {
            const copy = { ...prevMod };
            okModEntries.forEach(({ key, oldVal }) => {
              if (!(key in copy)) copy[key] = oldVal;
            });
            return copy;
          });
        }
        if (okHistoryEntries.length > 0) {
          setHistory((prev) => [...prev, ...okHistoryEntries]);
        }

        if (touchesDaily) {
          fetchDailySummaries()
            .then((freshSummaries) => setDailySummaries(freshSummaries))
            .catch(() => {});
        }
      }

      if (remainingItems.length === 0 && verificationSucceeded) {
        if (target === "main") {
          setSelectedRowIds(new Set());
          setBulkRepName("");
          setBulkStatusName("");
          setBulkCustomCol("daily");
          setBulkCustomVal("");
        } else if (target === "qr") {
          setQrModalSelectedIds(new Set());
          setQrModalSelectedRepInput("");
          setQrModalSelectedStatusInput("");
          setQrModalCustomCol("daily");
          setQrModalCustomVal("");
        } else {
          setBulkModalSelectedIds(new Set());
          setBulkModalSelectedRepInput("");
          setBulkModalSelectedStatusInput("");
          setBulkModalCustomCol("daily");
          setBulkModalCustomVal("");
        }

        setBulkUpdateProgress({
          isOpen: true,
          phase: "success",
          target,
          batchSummaryLabel,
          total,
          processed: total,
          updatedCount: confirmedUpdatedIds.size,
          verifiedCount: verifiedItems.length,
          failedCount: 0,
          statusText: `تم تحديث والتحقق من ${verifiedItems.length.toLocaleString("en-US")} شحنة بنجاح 100%`,
          errors: [],
          remainingItems: [],
        });
        showToast(
          `تم حفظ والتحقق من تحديث ${verifiedItems.length.toLocaleString("en-US")} شحنة بأمان`
        );
      } else {
        setBulkUpdateProgress({
          isOpen: true,
          phase: "error",
          target,
          batchSummaryLabel,
          total,
          processed: total,
          updatedCount: confirmedUpdatedIds.size,
          verifiedCount: verifiedItems.length,
          failedCount: remainingItems.length,
          statusText: `تم تأكيد ${verifiedItems.length.toLocaleString("en-US")} وتبقي ${remainingItems.length.toLocaleString("en-US")} شحنة بدون تأكيد`,
          errors,
          remainingItems,
        });
        showToast(
          `تم تأكيد ${verifiedItems.length.toLocaleString("en-US")} شحنة وتبقي ${remainingItems.length.toLocaleString("en-US")} شحنة بدون تأكيد`
        );
      }
    })();
  };

  const executePendingBulkConfirm = () => {
    if (!pendingBulkConfirm) return;
    const { target, repName, statusName, customCol, customVal, items, priceMap } =
      pendingBulkConfirm;
    if (items.length === 0) {
      setPendingBulkConfirm(null);
      return;
    }

    const cleanCustomCol = (customCol || "").trim();
    const cleanCustomVal = (customVal || "").trim();
    const hasCustom = cleanCustomCol !== "" && cleanCustomVal !== "";
    const customColLabel = hasCustom ? getColumnDisplayLabel(cleanCustomCol) : "";

    const targetIds = new Set(items.map((i) => i.id));
    setPendingBulkConfirm(null);

    runWithSupervisor(async () => {
      const pendingItems: BulkUpdateProgressItem[] = [];
      const bulkEventLabel =
        target === "modal"
          ? "تعديل جماعي (أكواد)"
          : target === "qr"
          ? "مسح باركود (تحديث)"
          : "تحديث جماعي";
      const sourceRows =
        target === "modal"
          ? bulkSourceInvoices
          : target === "qr"
          ? qrSourceInvoices
          : invoices;

      const labelParts = new Set<string>();

      sourceRows.forEach((r) => {
        if (!targetIds.has(r._id)) return;

        let nextRep = r.rep;
        let nextStatus = r.status;
        let nextAdjusted = String(r.adjustedPrice || "");
        let nextReason = String(r.statusReason || "");
        let statusChangedAdjusted = false;
        let statusChangedReason = false;
        let appliedCustom = false;
        const eventParts: string[] = [];
        const modKeys: Array<{ key: string; oldVal: string }> = [];
        const patch: Partial<InvoiceRow> = {
          employeeName: supervisorNameRef.current,
        };
        const rowEntries: ActionHistoryEntry[] = [];

        if (repName && (r.rep || "").trim() !== repName) {
          modKeys.push({ key: `${r._id}_rep`, oldVal: r.rep });
          rowEntries.push(
            buildHistoryEntry({
              actionType: "bulk_update",
              row: r,
              id: r._id,
              col: "rep",
              colLabel: getColumnDisplayLabel("rep"),
              oldVal: r.rep || "",
              newVal: repName,
              eventLabel: bulkEventLabel,
            })
          );
          nextRep = repName;
          patch.rep = repName;
          eventParts.push("مندوب");
          labelParts.add("المندوب");
        }

        if (statusName) {
          const oldStatus = (r.status || "").trim();
          const prevAdjusted = String(r.adjustedPrice || "");
          const prevReason = String(r.statusReason || "");
          const resolved = resolveAdjustedPrice(
            oldStatus,
            statusName,
            String(r.amount || ""),
            prevAdjusted,
            priceMap?.[r._id],
            prevReason
          );
          nextAdjusted = resolved.adjustedPrice;
          nextReason = resolved.statusReason;

          if (oldStatus !== statusName) {
            modKeys.push({ key: `${r._id}_status`, oldVal: r.status });
            rowEntries.push(
              buildHistoryEntry({
                actionType: "bulk_update",
                row: r,
                id: r._id,
                col: "status",
                colLabel: getColumnDisplayLabel("status"),
                oldVal: r.status || "",
                newVal: statusName,
                eventLabel: bulkEventLabel,
              })
            );
            nextStatus = statusName;
            patch.status = statusName;
            eventParts.push("حالة");
            labelParts.add("الحالة");
          }
          if (nextAdjusted !== prevAdjusted) {
            statusChangedAdjusted = true;
            modKeys.push({ key: `${r._id}_adjustedPrice`, oldVal: prevAdjusted });
            rowEntries.push(
              buildHistoryEntry({
                actionType: "bulk_update",
                row: r,
                id: r._id,
                col: "adjustedPrice",
                colLabel: getColumnDisplayLabel("adjustedPrice"),
                oldVal: prevAdjusted,
                newVal: nextAdjusted,
                eventLabel: bulkEventLabel,
              })
            );
            patch.adjustedPrice = nextAdjusted;
            eventParts.push("المدفوع");
            labelParts.add("المدفوع");
          }
          if (nextReason !== prevReason) {
            statusChangedReason = true;
            modKeys.push({ key: `${r._id}_statusReason`, oldVal: prevReason });
            patch.statusReason = nextReason;
          }
        }

        if (hasCustom) {
          const alreadyHandled =
            (cleanCustomCol === "rep" && Boolean(repName)) ||
            (cleanCustomCol === "status" && Boolean(statusName)) ||
            (cleanCustomCol === "adjustedPrice" && statusChangedAdjusted) ||
            (cleanCustomCol === "statusReason" && statusChangedReason);
          if (!alreadyHandled) {
            const oldCustomRaw = String((r as Record<string, any>)[cleanCustomCol] ?? "");
            const oldCustomVal = oldCustomRaw.trim();
            if (oldCustomVal !== cleanCustomVal) {
              modKeys.push({ key: `${r._id}_${cleanCustomCol}`, oldVal: oldCustomRaw });
              rowEntries.push(
                buildHistoryEntry({
                  actionType: "bulk_update",
                  row: r,
                  id: r._id,
                  col: cleanCustomCol,
                  colLabel: customColLabel,
                  oldVal: oldCustomVal,
                  newVal: cleanCustomVal,
                  eventLabel: bulkEventLabel,
                })
              );
              (patch as Record<string, any>)[cleanCustomCol] = cleanCustomVal;
              appliedCustom = true;
              eventParts.push(customColLabel);
              labelParts.add(customColLabel);
            }
          }
        }

        if (eventParts.length === 0) return;

        patch.event =
          target === "modal"
            ? `تعديل جماعي (${eventParts.join(" و")})`
            : target === "qr"
            ? `مسح باركود (${eventParts.join(" و")})`
            : `تحديث ${eventParts.join(" و")} جماعي`;

        const updated: InvoiceRow = {
          ...r,
          rep: nextRep,
          status: nextStatus,
          adjustedPrice: nextAdjusted,
          statusReason: nextReason,
          employeeName: supervisorNameRef.current,
          event: patch.event,
        };
        if (appliedCustom) {
          (updated as Record<string, any>)[cleanCustomCol] = cleanCustomVal;
        }
        updated._search = buildSearchIndex(updated);

        pendingItems.push({
          id: r._id,
          patch,
          updated,
          snapshot: r,
          entries: rowEntries,
          modKeys,
        });
      });

      if (pendingItems.length === 0) return;

      const summaryTitle =
        labelParts.size > 0
          ? `جاري تحديث (${Array.from(labelParts).join(" + ")}) والتحقق من القاعدة`
          : "جاري التحديث والتحقق من قاعدة البيانات";

      runVerifiedBulkUpdate(pendingItems, target, summaryTitle);
    });
  };

  const applyBulkStatusDirect = (
    targetIds: Set<number>,
    status: string,
    eventLabel: string,
    clearSelection: (() => void) | null,
    doneMessage: string,
    priceMap?: Record<number, string>
  ) => {
    const cleanedNewVal = status.trim();
    const promptRows = invoices.filter((r) => {
      if (!targetIds.has(r._id)) return false;
      const oldStatus = (r.status || "").trim();
      const prevAdjusted = String(r.adjustedPrice || "").trim();
      if (oldStatus === cleanedNewVal && prevAdjusted !== "") return false;
      return resolveAdjustedPrice(
        oldStatus,
        cleanedNewVal,
        String(r.amount || ""),
        prevAdjusted,
        priceMap?.[r._id],
        String(r.statusReason || "")
      ).needsPricePrompt;
    });

    if (promptRows.length > 0) {
      setPendingPriceInput({
        targetStatus: cleanedNewVal,
        items: buildPricePromptItems(promptRows, cleanedNewVal),
        onConfirm: (enteredPrices) => {
          applyBulkStatusDirect(
            targetIds,
            cleanedNewVal,
            eventLabel,
            clearSelection,
            doneMessage,
            enteredPrices
          );
        },
      });
      return;
    }

    runWithSupervisor(() => {
      const modUpdates: Record<string, string> = {};
      setInvoices((prev) =>
        prev.map((r) => {
          if (!targetIds.has(r._id)) return r;
          const oldVal = (r.status || "").trim();
          const prevAdjusted = String(r.adjustedPrice || "");
          const prevReason = String(r.statusReason || "");
          const resolved = resolveAdjustedPrice(
            oldVal,
            cleanedNewVal,
            String(r.amount || ""),
            prevAdjusted,
            priceMap?.[r._id],
            prevReason
          );

          modUpdates[`${r._id}_status`] = r.status;
          if (resolved.adjustedPrice !== prevAdjusted) {
            modUpdates[`${r._id}_adjustedPrice`] = prevAdjusted;
          }
          if (resolved.statusReason !== prevReason) {
            modUpdates[`${r._id}_statusReason`] = prevReason;
          }

          const updated = {
            ...r,
            status,
            adjustedPrice: resolved.adjustedPrice,
            statusReason: resolved.statusReason,
            employeeName: supervisorNameRef.current,
            event: eventLabel,
          };
          updated._search = buildSearchIndex(updated);
          return updated;
        })
      );

      if (Object.keys(modUpdates).length > 0) {
        setModifiedCells((prevMod) => {
          const copy = { ...prevMod };
          Object.entries(modUpdates).forEach(([k, v]) => {
            if (!(k in copy)) copy[k] = v;
          });
          return copy;
        });
      }

      clearSelection?.();
      alert(doneMessage);
    });
  };

  const handleBulkRepAssignWithName = (repName: string) => {
    openBulkConfirmPreview("main", repName, "");
  };

  const handleBulkStatusAssign = (status: string) => {
    if (selectedRowIds.size === 0) {
      alert("برجاء تحديد فواتير أولاً");
      return;
    }
    const targetIds = new Set<number>(Array.from(selectedRowIds));
    applyBulkStatusDirect(
      targetIds,
      status,
      "تعديل حالة جماعي",
      () => setSelectedRowIds(new Set()),
      `تم بنجاح تحديث حالة ${targetIds.size} شحنة إلى "${status}".`
    );
  };

  const handleModalBulkRepAssign = (repName: string) => {
    const trimmedRepName = (repName || "").trim();
    if (!trimmedRepName) {
      alert("برجاء كتابة أو اختيار اسم المندوب أولاً من قائمة التعيين");
      return;
    }
    if (bulkUpdateMatchedInvoices.length === 0) {
      alert("لا توجد شحنات متطابقة لتعديلها");
      return;
    }

    runWithSupervisor(() => {
      const matchedIds = new Set(bulkUpdateMatchedInvoices.map((inv) => inv._id));

      setInvoices((prev) =>
        prev.map((r) => {
          if (matchedIds.has(r._id)) {
            const modKey = `${r._id}_rep`;
            setModifiedCells((prevMod) => ({
              ...prevMod,
              [modKey]: prevMod[modKey] || r.rep
            }));
            const updated = {
              ...r,
              rep: trimmedRepName,
              employeeName: supervisorNameRef.current,
              event: "تعديل مندوب جماعي (أكواد)"
            };
            updated._search = buildSearchIndex(updated);
            return updated;
          }
          return r;
        })
      );
      alert(`تم بنجاح تعيين المندوب "${trimmedRepName}" لـ ${matchedIds.size} شحنة من الشحنات المتطابقة.`);
    });
  };

  const handleModalBulkStatusAssign = (status: string) => {
    if (bulkUpdateMatchedInvoices.length === 0) {
      alert("لا توجد شحنات متطابقة لتعديلها");
      return;
    }
    const matchedIds = new Set<number>(bulkUpdateMatchedInvoices.map((inv) => inv._id));
    applyBulkStatusDirect(
      matchedIds,
      status,
      "تعديل حالة جماعي (أكواد)",
      null,
      `تم بنجاح تحديث حالة ${matchedIds.size} شحنة متطابقة إلى "${status}".`
    );
  };

  const handleModalSelectedRepAssign = (repName: string) => {
    const trimmedRepName = (repName || "").trim();
    if (!trimmedRepName) {
      alert("برجاء كتابة أو اختيار اسم المندوب أولاً من قائمة التعيين");
      return;
    }
    if (bulkModalSelectedIds.size === 0) {
      alert("برجاء اختيار بعض الشحنات من الجدول أولاً");
      return;
    }

    runWithSupervisor(() => {
      setInvoices((prev) =>
        prev.map((r) => {
          if (bulkModalSelectedIds.has(r._id)) {
            const modKey = `${r._id}_rep`;
            setModifiedCells((prevMod) => ({
              ...prevMod,
              [modKey]: prevMod[modKey] || r.rep
            }));
            const updated = {
              ...r,
              rep: trimmedRepName,
              employeeName: supervisorNameRef.current,
              event: "تعديل مندوب جماعي (تحديد شحنات)"
            };
            updated._search = buildSearchIndex(updated);
            return updated;
          }
          return r;
        })
      );
      alert(`تم بنجاح تعيين المندوب "${trimmedRepName}" لـ ${bulkModalSelectedIds.size} شحنة محددة.`);
      setBulkModalSelectedIds(new Set());
    });
  };

  const handleModalSelectedStatusAssign = (status: string) => {
    if (bulkModalSelectedIds.size === 0) {
      alert("برجاء اختيار بعض الشحنات من الجدول أولاً");
      return;
    }
    const targetIds = new Set<number>(Array.from(bulkModalSelectedIds));
    applyBulkStatusDirect(
      targetIds,
      status,
      "تعديل حالة جماعي (تحديد شحنات)",
      () => setBulkModalSelectedIds(new Set()),
      `تم بنجاح تحديث حالة ${targetIds.size} شحنة محددة إلى "${status}".`
    );
  };

  const commitColumnValueToRows = useCallback(
    (
      targetRowIds: Set<number>,
      colKey: string,
      newValue: string,
      eventLabel: string,
      priceMap?: Record<number, string>
    ): number => {
      if (targetRowIds.size === 0) return 0;
      const cleanedNewVal = newValue.trim();
      const colLabel = getColumnDisplayLabel(colKey);
      const pendingItems: Array<{
        original: InvoiceRow;
        updated: InvoiceRow;
        patch: Partial<InvoiceRow>;
        mods: Record<string, string>;
        entries: ActionHistoryEntry[];
      }> = [];

      invoices.forEach((r) => {
        if (!targetRowIds.has(r._id)) return;
        const oldVal = String((r as any)[colKey] || "");
        const prevAdjusted = String(r.adjustedPrice || "");
        const prevReason = String(r.statusReason || "");
        const hasStatusPriceOverride =
          colKey === "status" &&
          priceMap !== undefined &&
          priceMap[r._id] !== undefined &&
          prevAdjusted !== priceMap[r._id];
        if (oldVal === cleanedNewVal && !hasStatusPriceOverride) return;

        const updated: InvoiceRow = { ...r };
        const patch: Partial<InvoiceRow> = {
          employeeName: supervisorNameRef.current,
          event: eventLabel,
        };
        const mods: Record<string, string> = {};
        const entries: ActionHistoryEntry[] = [];

        if (oldVal !== cleanedNewVal) {
          (updated as any)[colKey] = cleanedNewVal;
          (patch as any)[colKey] = cleanedNewVal;
          mods[`${r._id}_${colKey}`] = oldVal;
          entries.push(
            buildHistoryEntry({
              actionType: "cell_edit",
              row: r,
              id: r._id,
              col: colKey,
              colLabel,
              oldVal,
              newVal: cleanedNewVal,
              eventLabel,
            })
          );
        }

        if (colKey === "status") {
          const resolved = resolveAdjustedPrice(
            oldVal,
            cleanedNewVal,
            String(r.amount || ""),
            prevAdjusted,
            priceMap?.[r._id],
            prevReason
          );
          updated.adjustedPrice = resolved.adjustedPrice;
          updated.statusReason = resolved.statusReason;
          if (resolved.adjustedPrice !== prevAdjusted) {
            mods[`${r._id}_adjustedPrice`] = prevAdjusted;
            patch.adjustedPrice = resolved.adjustedPrice;
            entries.push(
              buildHistoryEntry({
                actionType: "cell_edit",
                row: r,
                id: r._id,
                col: "adjustedPrice",
                colLabel: getColumnDisplayLabel("adjustedPrice"),
                oldVal: prevAdjusted,
                newVal: resolved.adjustedPrice,
                eventLabel,
              })
            );
          }
          if (resolved.statusReason !== prevReason) {
            mods[`${r._id}_statusReason`] = prevReason;
            patch.statusReason = resolved.statusReason;
          }
        }

        if (entries.length === 0) return;

        updated.employeeName = supervisorNameRef.current;
        updated.event = eventLabel;
        updated._search = buildSearchIndex(updated);

        pendingItems.push({
          original: r,
          updated,
          patch,
          mods,
          entries,
        });
      });

      if (pendingItems.length === 0) return 0;

      const updatedMap = new Map(pendingItems.map((i) => [i.updated._id, i.updated]));
      setInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));

      (async () => {
        const failedIds = new Set<number>();
        const origMap = new Map(pendingItems.map((i) => [i.original._id, i.original]));
        const okEntries: ActionHistoryEntry[] = [];
        const okMods: Record<string, string> = {};
        let firstErr = "";

        for (const item of pendingItems) {
          try {
            await updateInvoiceFields(item.original._id, item.patch);
            okEntries.push(...item.entries);
            Object.assign(okMods, item.mods);
          } catch (err: any) {
            failedIds.add(item.original._id);
            if (!firstErr) firstErr = err?.message || String(err);
          }
        }

        if (failedIds.size > 0) {
          setInvoices((prev) =>
            prev.map((r) => (failedIds.has(r._id) ? origMap.get(r._id) || r : r))
          );
          showToast(
            `فشل حفظ ${failedIds.size} صف في القاعدة (تم التراجع): ${firstErr}`
          );
        }

        if (Object.keys(okMods).length > 0) {
          setModifiedCells((prevMod) => {
            const copy = { ...prevMod };
            Object.entries(okMods).forEach(([k, v]) => {
              if (!(k in copy)) copy[k] = v;
            });
            return copy;
          });
        }
        if (okEntries.length > 0) {
          setHistory((prev) => [...prev, ...okEntries]);
        }
      })();

      return pendingItems.length;
    },
    [invoices, buildHistoryEntry, getColumnDisplayLabel, showToast]
  );

  const applyColumnValueToRows = useCallback(
    (targetRowIds: Set<number>, colKey: string, newValue: string, eventLabel: string): number => {
      if (targetRowIds.size === 0) return 0;
      const cleanedNewVal = newValue.trim();
      const fieldLabel = getColumnDisplayLabel(colKey);

      if (colKey === "status") {
        const promptRows = invoices.filter((r) => {
          if (!targetRowIds.has(r._id)) return false;
          const oldVal = String(r.status || "");
          const prevAdjusted = String(r.adjustedPrice || "").trim();
          if (oldVal === cleanedNewVal && prevAdjusted !== "") return false;
          return resolveAdjustedPrice(
            oldVal,
            cleanedNewVal,
            String(r.amount || ""),
            prevAdjusted,
            undefined,
            String(r.statusReason || "")
          ).needsPricePrompt;
        });

        if (promptRows.length > 0) {
          const allTargetIds = new Set<number>();
          invoices.forEach((r) => {
            if (!targetRowIds.has(r._id)) return;
            const oldVal = String(r.status || "");
            const prevAdjusted = String(r.adjustedPrice || "").trim();
            if (oldVal !== cleanedNewVal || prevAdjusted === "") {
              allTargetIds.add(r._id);
            }
          });
          setPendingPriceInput({
            targetStatus: cleanedNewVal,
            items: buildPricePromptItems(promptRows, cleanedNewVal),
            onConfirm: (priceByRowId) => {
              runWithSupervisor(() => {
                const count = commitColumnValueToRows(
                  allTargetIds,
                  colKey,
                  cleanedNewVal,
                  eventLabel,
                  priceByRowId
                );
                if (count > 0) {
                  showToast(
                    count > 1
                      ? `تم تنفيذ ${eventLabel} وتحديث المدفوع على ${count} صف`
                      : `تم تحديث عمود ${fieldLabel} والمدفوع`
                  );
                }
              });
            },
          });
          return allTargetIds.size;
        }
      }

      const previewItems: EditConfirmChangeItem[] = [];

      invoices.forEach((r) => {
        if (!targetRowIds.has(r._id)) return;
        const oldVal = String((r as any)[colKey] || "");
        if (oldVal === cleanedNewVal) return;
        previewItems.push({
          rowId: r._id,
          label: getRowDisplayLabel(r),
          fieldLabel,
          beforeValue: oldVal,
          afterValue: cleanedNewVal,
          kind: "text",
        });
      });

      if (previewItems.length === 0) return 0;

      const idsSnapshot = new Set<number>(previewItems.map((it) => it.rowId));
      setPendingTableEdit({
        title: `تأكيد ${eventLabel}`,
        subtitle: `سيتم تحديث ${previewItems.length} صف في عمود (${fieldLabel})`,
        items: previewItems,
        onConfirm: () => {
          runWithSupervisor(() => {
            commitColumnValueToRows(idsSnapshot, colKey, cleanedNewVal, eventLabel);
            showToast(
              previewItems.length > 1
                ? `تم تنفيذ ${eventLabel} على ${previewItems.length} صف`
                : `تم تحديث عمود ${fieldLabel}`
            );
          });
        },
      });
      return previewItems.length;
    },
    [
      invoices,
      getColumnDisplayLabel,
      getRowDisplayLabel,
      buildPricePromptItems,
      commitColumnValueToRows,
      showToast,
    ]
  );

  // Fill-handle drag tracking (Excel-style drag down/up to copy cell value)
  useEffect(() => {
    if (!isFillDragging) return;

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "crosshair";

    const resolveRowIdxFromPoint = (clientX: number, clientY: number): number | null => {
      const elements = document.elementsFromPoint
        ? document.elementsFromPoint(clientX, clientY)
        : [document.elementFromPoint(clientX, clientY)].filter(Boolean);
      for (const el of elements) {
        if (!(el instanceof Element)) continue;
        if (el.hasAttribute("data-fill-handle")) continue;
        const td = el.closest("[data-page-row-index]") as HTMLElement | null;
        if (td) {
          const idx = parseInt(td.getAttribute("data-page-row-index") || "", 10);
          if (!isNaN(idx)) return idx;
        }
      }
      return null;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const current = fillDragRef.current;
      if (!current) return;

      const container = tableContainerRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        if (e.clientY > rect.bottom - 28 && e.clientY <= rect.bottom + 80) {
          container.scrollTop += 18;
        } else if (e.clientY < rect.top + 48 && e.clientY >= rect.top - 60) {
          container.scrollTop -= 18;
        }
      }

      const idx = resolveRowIdxFromPoint(e.clientX, e.clientY);
      if (idx !== null && idx !== current.currentRowIndex) {
        const next = { ...current, currentRowIndex: idx };
        fillDragRef.current = next;
        setFillDrag(next);
      }
    };

    const handleMouseUp = () => {
      const current = fillDragRef.current;
      fillDragRef.current = null;
      setFillDrag(null);
      if (!current) return;

      const minIdx = Math.min(current.sourceRowIndex, current.currentRowIndex);
      const maxIdx = Math.max(current.sourceRowIndex, current.currentRowIndex);
      const targetIds = new Set<number>();
      for (let i = minIdx; i <= maxIdx; i++) {
        if (i === current.sourceRowIndex) continue;
        const row = paginatedData[i];
        if (row) targetIds.add(row._id);
      }
      if (targetIds.size > 0) {
        applyColumnValueToRows(targetIds, current.colKey, current.value, "تكرار بالسحب");
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
    };
  }, [isFillDragging, paginatedData, applyColumnValueToRows]);

  // Apply fill / text color style to selected rows (or active row) with Before/After confirmation first
  const applyStyleToSelectedRows = (styleUpdate: { bg?: string | null; color?: string | null }) => {
    const targetIds: number[] =
      selectedRowIds.size > 0
        ? (Array.from(selectedRowIds) as number[])
        : activeCell
        ? [activeCell.rowId]
        : [];
    setOpenColorPicker(null);
    setOpenToolbarColorPicker(null);
    if (targetIds.length === 0) {
      showToast("يرجى تحديد شحنة أو خلية أولاً لتطبيق اللون");
      return;
    }

    const previewItems: EditConfirmChangeItem[] = [];

    targetIds.forEach((id) => {
      const row = invoices.find((r) => r._id === id);
      if (!row) return;
      const existing = rowStyles[id] || {};
      const rowLabel = getRowDisplayLabel(row);

      const existingCellMap = cellStyles[id] as Record<string, CellColorStyle> | undefined;
      const hasCellBgOverride = existingCellMap
        ? Object.values(existingCellMap).some((c) => Boolean(c.bg))
        : false;
      const hasCellTextOverride = existingCellMap
        ? Object.values(existingCellMap).some((c) => Boolean(c.color))
        : false;

      if ("bg" in styleUpdate) {
        const beforeBg = existing.bg || "";
        const afterBg = styleUpdate.bg || "";
        if (beforeBg.toLowerCase() !== afterBg.toLowerCase() || hasCellBgOverride) {
          previewItems.push({
            rowId: id,
            label: rowLabel,
            fieldLabel: "لون الخلية",
            beforeValue: beforeBg,
            afterValue: afterBg,
            kind: "bgColor",
          });
        }
      }

      if ("color" in styleUpdate) {
        const beforeColor = existing.color || "";
        const afterColor = styleUpdate.color || "";
        if (beforeColor.toLowerCase() !== afterColor.toLowerCase() || hasCellTextOverride) {
          previewItems.push({
            rowId: id,
            label: rowLabel,
            fieldLabel: "لون الخط",
            beforeValue: beforeColor,
            afterValue: afterColor,
            kind: "textColor",
          });
        }
      }
    });

    if (previewItems.length === 0) return;

    const modalTitle =
      styleUpdate.bg === null && styleUpdate.color === null
        ? "تأكيد استعادة الألوان الافتراضية"
        : "bg" in styleUpdate
        ? styleUpdate.bg
          ? "تأكيد تغيير لون الخلية"
          : "تأكيد إزالة لون الخلية"
        : styleUpdate.color
        ? "تأكيد تغيير لون الخط"
        : "تأكيد استعادة لون الخط";

    const idsSnapshot = new Set<number>(targetIds);
    setPendingTableEdit({
      title: modalTitle,
      subtitle: `سيتم تحديث الألوان لـ ${idsSnapshot.size} شحنة محددة`,
      items: previewItems,
      onConfirm: () => {
        runWithSupervisor(() => {
          const colorHistoryEntries: ActionHistoryEntry[] = [];
          idsSnapshot.forEach((id) => {
            const row = invoices.find((r) => r._id === id);
            if (!row) return;
            const before = rowStyles[id] ? { ...rowStyles[id] } : {};
            const after = { ...before };
            if ("bg" in styleUpdate) {
              const oldBg = before.bg || "";
              const newBg = styleUpdate.bg || "";
              if (newBg) after.bg = newBg;
              else delete after.bg;
              if (oldBg.toLowerCase() !== newBg.toLowerCase()) {
                colorHistoryEntries.push(
                  buildHistoryEntry({
                    actionType: "color_bg",
                    row,
                    id,
                    col: "bgColor",
                    colLabel: "لون الخلية",
                    oldVal: oldBg,
                    newVal: newBg,
                    styleBefore: before,
                    styleAfter: after,
                  })
                );
              }
            }
            if ("color" in styleUpdate) {
              const oldColor = before.color || "";
              const newColor = styleUpdate.color || "";
              if (newColor) after.color = newColor;
              else delete after.color;
              if (oldColor.toLowerCase() !== newColor.toLowerCase()) {
                colorHistoryEntries.push(
                  buildHistoryEntry({
                    actionType: "color_text",
                    row,
                    id,
                    col: "textColor",
                    colLabel: "لون الخط",
                    oldVal: oldColor,
                    newVal: newColor,
                    styleBefore: before,
                    styleAfter: after,
                  })
                );
              }
            }
          });

          setRowStyles((prev) => {
            const next = { ...prev };
            idsSnapshot.forEach((id) => {
              const existing = next[id] ? { ...next[id] } : {};
              if ("bg" in styleUpdate) {
                if (styleUpdate.bg) existing.bg = styleUpdate.bg;
                else delete existing.bg;
              }
              if ("color" in styleUpdate) {
                if (styleUpdate.color) existing.color = styleUpdate.color;
                else delete existing.color;
              }
              if (existing.bg || existing.color) {
                next[id] = existing;
              } else {
                delete next[id];
              }
            });
            return next;
          });

          // Clear matching per-cell Excel overrides so manual toolbar/bulk color choices always win
          setCellStyles((prev) => {
            let changed = false;
            const next = { ...prev };
            idsSnapshot.forEach((id) => {
              const rowMap = next[id] as Record<string, CellColorStyle> | undefined;
              if (!rowMap) return;
              const updatedRowMap: Record<string, CellColorStyle> = {};
              let keptAny = false;
              Object.entries(rowMap).forEach(([colKey, st]) => {
                const copy: CellColorStyle = { ...st };
                if ("bg" in styleUpdate && copy.bg) {
                  delete copy.bg;
                  changed = true;
                }
                if ("color" in styleUpdate && copy.color) {
                  delete copy.color;
                  changed = true;
                }
                if (copy.bg || copy.color) {
                  updatedRowMap[colKey] = copy;
                  keptAny = true;
                }
              });
              if (keptAny) {
                next[id] = updatedRowMap;
              } else {
                delete next[id];
                changed = true;
              }
            });
            return changed ? next : prev;
          });

          if (colorHistoryEntries.length > 0) {
            setHistory((prev) => [...prev, ...colorHistoryEntries]);
          }

          if (styleUpdate.bg === null && styleUpdate.color === null) {
            showToast("تمت استعادة الألوان الافتراضية");
          } else if ("bg" in styleUpdate) {
            showToast(styleUpdate.bg ? "تم تلوين الخلية" : "تمت إزالة لون الخلية");
          } else if ("color" in styleUpdate) {
            showToast(styleUpdate.color ? "تم تغيير لون الخط" : "تمت استعادة لون الخط");
          }
        });
      },
    });
  };

  // Excel keyboard shortcuts: Ctrl+S (save), Ctrl+Z (undo), Ctrl+C (copy), Ctrl+V (paste), Ctrl+D (fill down)
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleKeyDown = async (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;
      const key = e.key.toLowerCase();
      const code = e.code;
      const isKeyS = key === "s" || code === "KeyS";
      const isKeyZ = key === "z" || code === "KeyZ";
      const isKeyC = key === "c" || code === "KeyC";
      const isKeyV = key === "v" || code === "KeyV";
      const isKeyD = key === "d" || code === "KeyD";
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isFormInput = tag === "input" || tag === "textarea" || tag === "select";
      const isEditableCell = !!target?.isContentEditable;

      // Ignore shortcuts outside the shipments page or inside open modals (except Ctrl+S)
      if (
        activePage !== "shipments" ||
        isBulkActionChooserOpen ||
        isBulkUpdateModalOpen ||
        isDeleteConfirmOpen ||
        deleteProgress.isOpen ||
        bulkUpdateProgress.isOpen ||
        isAddDataModalOpen ||
        pendingBulkConfirm !== null ||
        pendingPriceInput !== null ||
        pendingTableEdit !== null ||
        createRepModalTarget !== null ||
        isHoldModalOpen
      ) {
        if (isKeyS) {
          e.preventDefault();
          await saveChangesDirect();
        }
        return;
      }

      if (isKeyS) {
        e.preventDefault();
        await saveChangesDirect();
        return;
      }

      if (isFormInput) return;

      if (isKeyZ && !e.shiftKey) {
        if (history.length > 0 && !isEditableCell) {
          e.preventDefault();
          triggerUndo();
          showToast("تم التراجع عن آخر تعديل");
        } else if (history.length > 0 && isEditableCell) {
          const sel = window.getSelection();
          if (!sel || sel.toString() === "") {
            e.preventDefault();
            (target as HTMLElement).blur();
            triggerUndo();
            showToast("تم التراجع عن آخر تعديل");
          }
        }
        return;
      }

      if (isKeyC) {
        if (!activeCell) return;
        const sel = window.getSelection();
        if (sel && sel.toString().length > 0 && isEditableCell) return; // allow native substring copy
        const colKey = activeCell.colKey;
        const values: string[] = [];
        if (selectedRowIds.size > 0) {
          filteredInvoices.forEach((r) => {
            if (selectedRowIds.has(r._id)) {
              values.push(String((r as any)[colKey] || ""));
            }
          });
        } else {
          const row = invoices.find((r) => r._id === activeCell.rowId);
          if (row) values.push(String((row as any)[colKey] || ""));
        }
        if (values.length > 0) {
          const joined = values.join("\n");
          clipboardCellRef.current = joined;
          try {
            await navigator.clipboard.writeText(joined);
          } catch {
            // fallback uses clipboardCellRef
          }
          showToast(values.length > 1 ? `تم نسخ ${values.length} خلايا` : "تم نسخ الخلية");
        }
        return;
      }

      if (isKeyV) {
        if (!activeCell) return;
        e.preventDefault();
        let text = clipboardCellRef.current;
        try {
          const clipText = await navigator.clipboard.readText();
          if (clipText !== undefined && clipText !== null && clipText !== "") {
            text = clipText;
          }
        } catch {
          // fallback uses clipboardCellRef
        }
        if (text === undefined || text === null) return;
        const singleVal = text.replace(/\r?\n$/, "");
        if (selectedRowIds.size > 0) {
          const targetIds = new Set(selectedRowIds);
          applyColumnValueToRows(targetIds, activeCell.colKey, singleVal, "لصق جماعي");
        } else {
          applyColumnValueToRows(new Set([activeCell.rowId]), activeCell.colKey, singleVal, "لصق");
        }
        return;
      }

      if (isKeyD) {
        if (!activeCell) return;
        e.preventDefault();
        const colKey = activeCell.colKey;

        if (selectedRowIds.size >= 2) {
          const orderedSelected = filteredInvoices.filter((r) => selectedRowIds.has(r._id));
          if (orderedSelected.length >= 2) {
            const sourceVal = String((orderedSelected[0] as any)[colKey] || "");
            const targetIds = new Set(orderedSelected.slice(1).map((r) => r._id));
            applyColumnValueToRows(targetIds, colKey, sourceVal, "تكرار لأسفل (Ctrl+D)");
          }
        } else {
          const pageIdx = paginatedData.findIndex((r) => r._id === activeCell.rowId);
          if (pageIdx > 0) {
            const aboveRow = paginatedData[pageIdx - 1];
            const sourceVal = String((aboveRow as any)[colKey] || "");
            applyColumnValueToRows(new Set([activeCell.rowId]), colKey, sourceVal, "تكرار لأسفل (Ctrl+D)");
          } else {
            showToast("حدد صفين أو أكثر أو قف على صف أسفل الصف الأول لاستخدام Ctrl+D");
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activePage,
    isAuthenticated,
    isBulkActionChooserOpen,
    isBulkUpdateModalOpen,
    isDeleteConfirmOpen,
    deleteProgress.isOpen,
    bulkUpdateProgress.isOpen,
    isAddDataModalOpen,
    pendingBulkConfirm,
    pendingPriceInput,
    pendingTableEdit,
    createRepModalTarget,
    isHoldModalOpen,
    history,
    activeCell,
    selectedRowIds,
    filteredInvoices,
    paginatedData,
    invoices,
    applyColumnValueToRows,
    showToast,
  ]);

  const handleBulkHold = () => {
    if (selectedRowIds.size === 0) return;
    setOpenColorPicker(null);
    setHoldReasonInput("");
    setHoldReasonError("");
    setIsSubmittingHold(false);
    setIsHoldModalOpen(true);
  };

  const handleConfirmBulkHold = async (e: React.FormEvent) => {
    e.preventDefault();
    const reason = holdReasonInput.trim();
    if (!reason) {
      setHoldReasonError("يرجى كتابة سبب التعليق قبل التأكيد.");
      return;
    }
    if (selectedRowIds.size === 0) {
      setIsHoldModalOpen(false);
      return;
    }

    const targetIds = new Set<number>(Array.from(selectedRowIds) as number[]);
    const eventLabel = `تعليق: ${reason}`;
    const pendingItems: Array<{
      original: InvoiceRow;
      updated: InvoiceRow;
      patch: Partial<InvoiceRow>;
      mods: Record<string, string>;
      entries: ActionHistoryEntry[];
    }> = [];

    invoices.forEach((r) => {
      if (!targetIds.has(r._id)) return;
      const oldStatus = String(r.status || "");
      const prevAdjusted = String(r.adjustedPrice || "");
      const prevReason = String(r.statusReason || "");

      const resolved = resolveAdjustedPrice(
        oldStatus,
        "معلق",
        String(r.amount || ""),
        prevAdjusted,
        undefined,
        prevReason
      );

      const updated: InvoiceRow = {
        ...r,
        status: "معلق",
        statusReason: reason,
        adjustedPrice: resolved.adjustedPrice,
        employeeName: supervisorNameRef.current,
        event: eventLabel,
      };
      updated._search = buildSearchIndex(updated);

      const patch: Partial<InvoiceRow> = {
        status: "معلق",
        statusReason: reason,
        employeeName: supervisorNameRef.current,
        event: eventLabel,
      };

      const mods: Record<string, string> = {};
      const entries: ActionHistoryEntry[] = [];

      if (oldStatus !== "معلق") {
        mods[`${r._id}_status`] = oldStatus;
        entries.push(
          buildHistoryEntry({
            actionType: "cell_edit",
            row: r,
            id: r._id,
            col: "status",
            colLabel: getColumnDisplayLabel("status"),
            oldVal: oldStatus,
            newVal: "معلق",
            eventLabel,
          })
        );
      }

      if (prevReason !== reason) {
        mods[`${r._id}_statusReason`] = prevReason;
        entries.push(
          buildHistoryEntry({
            actionType: "cell_edit",
            row: r,
            id: r._id,
            col: "statusReason",
            colLabel: getColumnDisplayLabel("statusReason"),
            oldVal: prevReason,
            newVal: reason,
            eventLabel,
          })
        );
      }

      if (resolved.adjustedPrice !== prevAdjusted) {
        mods[`${r._id}_adjustedPrice`] = prevAdjusted;
        patch.adjustedPrice = resolved.adjustedPrice;
        entries.push(
          buildHistoryEntry({
            actionType: "cell_edit",
            row: r,
            id: r._id,
            col: "adjustedPrice",
            colLabel: getColumnDisplayLabel("adjustedPrice"),
            oldVal: prevAdjusted,
            newVal: resolved.adjustedPrice,
            eventLabel,
          })
        );
      }

      pendingItems.push({ original: r, updated, patch, mods, entries });
    });

    if (pendingItems.length === 0) {
      setIsHoldModalOpen(false);
      return;
    }

    setIsSubmittingHold(true);
    setHoldReasonError("");

    const updatedMap = new Map(pendingItems.map((i) => [i.updated._id, i.updated]));
    setInvoices((prev) => prev.map((r) => updatedMap.get(r._id) || r));

    const failedIds = new Set<number>();
    const origMap = new Map(pendingItems.map((i) => [i.original._id, i.original]));
    const okEntries: ActionHistoryEntry[] = [];
    const okMods: Record<string, string> = {};
    let okCount = 0;
    let firstErr = "";

    for (const item of pendingItems) {
      try {
        await updateInvoiceFields(item.original._id, item.patch);
        okEntries.push(...item.entries);
        Object.assign(okMods, item.mods);
        okCount += 1;
      } catch (err: any) {
        failedIds.add(item.original._id);
        if (!firstErr) firstErr = err?.message || String(err);
      }
    }

    if (failedIds.size > 0) {
      setInvoices((prev) =>
        prev.map((r) => (failedIds.has(r._id) ? origMap.get(r._id) || r : r))
      );
      showToast(
        `فشل حفظ تعليق ${failedIds.size} شحنة في القاعدة (تم التراجع): ${firstErr}`
      );
    }

    if (Object.keys(okMods).length > 0) {
      setModifiedCells((prevMod) => {
        const copy = { ...prevMod };
        Object.entries(okMods).forEach(([k, v]) => {
          if (!(k in copy)) copy[k] = v;
        });
        return copy;
      });
    }

    if (okEntries.length > 0) {
      setHistory((prev) => [...prev, ...okEntries]);
    }

    setIsSubmittingHold(false);
    setIsHoldModalOpen(false);
    setHoldReasonInput("");
    if (okCount > 0) {
      setSelectedRowIds(new Set());
      showToast(`تم تعليق ${okCount} شحنة وتسجيل السبب في سجل التغييرات`);
    }
  };

  const handleBulkDelete = () => {
    if (selectedRowIds.size === 0) return;
    if (!canDeleteShipments) {
      showToast("صلاحية المشرف تقتصر على التعليق فقط ولا يُسمح بالحذف.");
      return;
    }
    setOpenColorPicker(null);
    setDeletePassword("");
    setDeletePasswordError("");
    setShowDeletePassword(false);
    setIsDeleteConfirmOpen(true);
  };

  const runVerifiedBulkDelete = (rowsToDelete: InvoiceRow[]) => {
    if (rowsToDelete.length === 0) return;

    const allIds = rowsToDelete.map((r) => r._id);
    const total = rowsToDelete.length;

    setDeleteProgress({
      isOpen: true,
      phase: "fetching",
      total,
      processed: 0,
      deletedCount: 0,
      failedCount: 0,
      statusText: "جاري تحضير النسخة الاحتياطية من قاعدة البيانات قبل الحذف...",
      errors: [],
      remainingRows: rowsToDelete,
    });

    (async () => {
      const errors: string[] = [];
      const addUniqueError = (msg: string) => {
        const clean = msg.trim();
        if (clean && !errors.includes(clean)) {
          errors.push(clean);
        }
      };

      const rawBackupMap = new Map<number, Record<string, any>>();
      const idsReadyToDelete: number[] = [];
      let fetchFailedCount = 0;

      // Phase 1: Batch fetch full raw records for safe Undo backup
      for (let i = 0; i < allIds.length; i += DELETE_BATCH_SIZE) {
        const chunk = allIds.slice(i, i + DELETE_BATCH_SIZE);
        try {
          const chunkMap = await fetchRawInvoicesByIds(chunk);
          chunkMap.forEach((raw, id) => rawBackupMap.set(id, raw));
          idsReadyToDelete.push(...chunk);
        } catch (err: any) {
          fetchFailedCount += chunk.length;
          addUniqueError(
            err?.message || "تعذر قراءة دفعة من البيانات من قاعدة البيانات قبل الحذف."
          );
        }

        const processed = Math.min(total, i + chunk.length);
        setDeleteProgress((prev) => ({
          ...prev,
          phase: "fetching",
          processed,
          failedCount: fetchFailedCount,
          statusText: `جاري تجهيز البيانات الاحتياطية: ${processed.toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`,
          errors: [...errors],
        }));
      }

      // Phase 2: Batch delete in Supabase using .select("id") to detect RLS/silent failures
      const confirmedDeletedByBatch = new Set<number>();
      let processedDelete = 0;

      if (idsReadyToDelete.length > 0) {
        setDeleteProgress((prev) => ({
          ...prev,
          phase: "deleting",
          processed: 0,
          statusText: "جاري تنفيذ الحذف على دفعات داخل قاعدة البيانات...",
        }));

        for (let i = 0; i < idsReadyToDelete.length; i += DELETE_BATCH_SIZE) {
          const chunk = idsReadyToDelete.slice(i, i + DELETE_BATCH_SIZE);
          try {
            const deletedIds = await deleteInvoicesByIdsVerified(chunk);
            deletedIds.forEach((id) => confirmedDeletedByBatch.add(id));
          } catch (err: any) {
            addUniqueError(
              `خطأ أثناء حذف دفعة من قاعدة البيانات: ${err?.message || String(err)}`
            );
          }

          processedDelete = Math.min(idsReadyToDelete.length, i + chunk.length);
          setDeleteProgress((prev) => ({
            ...prev,
            phase: "deleting",
            processed: processedDelete,
            deletedCount: confirmedDeletedByBatch.size,
            statusText: `جاري الحذف من القاعدة: ${processedDelete.toLocaleString("en-US")} / ${idsReadyToDelete.length.toLocaleString("en-US")}`,
            errors: [...errors],
          }));
        }
      }

      // Phase 3: Final direct DB verification so NO row is removed from UI unless truly gone
      setDeleteProgress((prev) => ({
        ...prev,
        phase: "verifying",
        statusText: "جاري التحقق النهائي من قاعدة البيانات للتأكد من اختفاء السجلات...",
      }));

      let verifiedDeletedIds = new Set<number>();
      let verificationSucceeded = false;

      try {
        const stillExistingList = await verifyInvoicesStillExist(allIds);
        const stillExistingSet = new Set<number>(stillExistingList);
        verificationSucceeded = true;

        for (const id of allIds) {
          if (!stillExistingSet.has(id)) {
            verifiedDeletedIds.add(id);
          }
        }

        if (stillExistingSet.size > 0) {
          const silentRlsBlocked =
            stillExistingSet.size > 0 && errors.length === 0;
          if (silentRlsBlocked) {
            addUniqueError(
              `لا تزال ${stillExistingSet.size.toLocaleString("en-US")} شحنة موجودة في قاعدة البيانات. قد تكون صلاحيات الحذف (RLS) تمنع حذفها أو تعذر إتمام العملية.`
            );
          } else {
            addUniqueError(
              `لا تزال ${stillExistingSet.size.toLocaleString("en-US")} شحنة موجودة في قاعدة البيانات بعد التحقق النهائي.`
            );
          }
        }
      } catch (err: any) {
        verificationSucceeded = false;
        addUniqueError(
          err?.message || "تعذر الاتصال بقاعدة البيانات للتحقق من إتمام الحذف."
        );
      }

      // Remove from table ONLY the IDs verified absent from Supabase
      const remainingRows = verificationSucceeded
        ? rowsToDelete.filter((r) => !verifiedDeletedIds.has(r._id))
        : rowsToDelete;

      if (verifiedDeletedIds.size > 0) {
        const deletedEntries: ActionHistoryEntry[] = rowsToDelete
          .filter((r) => verifiedDeletedIds.has(r._id))
          .map((row) =>
            buildHistoryEntry({
              actionType: "delete",
              row,
              id: row._id,
              col: "row",
              colLabel: "حذف شحنة",
              oldVal: row.code || row.customerName || "",
              newVal: "محذوفة",
              eventLabel: "حذف مؤكد من قاعدة البيانات",
              deletedRow: { ...row },
              deletedRawDbRow: rawBackupMap.get(row._id),
              deletedRowStyle: rowStyles[row._id]
                ? { ...rowStyles[row._id] }
                : undefined,
            })
          );

        setInvoices((prev) =>
          prev.filter((r) => !verifiedDeletedIds.has(r._id))
        );
        setSelectedRowIds((prev) => {
          const next = new Set(prev);
          verifiedDeletedIds.forEach((id) => next.delete(id));
          return next;
        });
        setRowStyles((prev) => {
          const next = { ...prev };
          verifiedDeletedIds.forEach((id) => {
            delete next[id];
          });
          return next;
        });
        setHistory((prev) => [...prev, ...deletedEntries]);

        if (activeCell && verifiedDeletedIds.has(activeCell.rowId)) {
          setActiveCell(null);
        }

        // Refresh daily counts from Supabase so header counts match the database immediately
        try {
          const freshSummaries = await fetchDailySummaries();
          setDailySummaries(freshSummaries);
        } catch {
          // Non-blocking summary refresh
        }
      }

      const hasErrors = !verificationSucceeded || remainingRows.length > 0 || errors.length > 0;

      if (!hasErrors) {
        setDeleteProgress({
          isOpen: true,
          phase: "success",
          total,
          processed: total,
          deletedCount: verifiedDeletedIds.size,
          failedCount: 0,
          statusText: "تم التحقق الكامل من قاعدة البيانات: حُذفت جميع الشحنات بأمان.",
          errors: [],
          remainingRows: [],
        });
      } else {
        setDeleteProgress({
          isOpen: true,
          phase: "error",
          total,
          processed: total,
          deletedCount: verifiedDeletedIds.size,
          failedCount: remainingRows.length,
          statusText: "اكتمل الفحص مع وجود أخطاء أو شحنات لم تُحذف بعد.",
          errors,
          remainingRows,
        });
      }
    })();
  };

  const executeBulkDelete = async () => {
    if (!canDeleteShipments) {
      setIsDeleteConfirmOpen(false);
      showToast("المدير فقط يمكنه حذف الشحنات.");
      return;
    }
    if (selectedRowIds.size === 0) {
      setIsDeleteConfirmOpen(false);
      return;
    }
    if (!deletePassword.trim()) {
      setDeletePasswordError("يرجى إدخال كلمة المرور لتأكيد الحذف.");
      return;
    }

    setDeletePasswordError("");
    setIsVerifyingDeletePassword(true);
    try {
      await verifyCurrentUserPassword(deletePassword);
    } catch (err: any) {
      setDeletePasswordError(
        err?.message || "كلمة المرور غير صحيحة. لم يتم تنفيذ الحذف."
      );
      setIsVerifyingDeletePassword(false);
      return;
    } finally {
      setIsVerifyingDeletePassword(false);
    }

    const idsToDelete = new Set<number>(Array.from(selectedRowIds) as number[]);
    const rowsToDelete = invoices.filter((r) => idsToDelete.has(r._id));
    setDeletePassword("");
    setDeletePasswordError("");
    setShowDeletePassword(false);
    setIsDeleteConfirmOpen(false);

    runWithSupervisor(() => {
      runVerifiedBulkDelete(rowsToDelete);
    });
  };

  // Generate unique custom serial codes (YYMMDD-XXXXXX) for invoices that lack shipment keys
  const autoGenerateMissingCodes = () => {
    const targets = invoices.filter((row) => !row.code || !row.code.trim());
    if (targets.length === 0) {
      setIsGenCodeAlert(true);
      setGenCodeTargetCount(0);
      setGenCodeSuccessCount(0);
      setIsGenCodeModalOpen(true);
      return;
    }

    setIsGenCodeAlert(false);
    setGenCodeTargetCount(targets.length);
    setGenCodeSuccessCount(0);
    setIsGenCodeModalOpen(true);
  };

  const executeCodeGeneration = () => {
    setIsGenCodeModalOpen(false);

    runWithSupervisor(async () => {
      const existingCodesByDaily = new Map<string, Set<string>>();
      invoices.forEach((r) => {
        const daily = (r.daily || "").trim();
        const code = (r.code || "").trim();
        if (!code) return;
        if (!existingCodesByDaily.has(daily)) existingCodesByDaily.set(daily, new Set());
        existingCodesByDaily.get(daily)!.add(code);
      });

      const targets = invoices.filter((r) => !r.code || !r.code.trim());
      if (targets.length === 0) return;

      const generatedMap = new Map<number, string>();
      const okEntries: ActionHistoryEntry[] = [];
      const okMods: Record<string, string> = {};
      const succeededIds = new Map<number, string>();
      let failedCount = 0;
      let firstErr = "";

      const eligibleTargets: InvoiceRow[] = [];
      targets.forEach((r) => {
        const daily = (r.daily || "").trim();
        const idCode = String(r._id);
        const dailyCodes = existingCodesByDaily.get(daily);
        if (dailyCodes?.has(idCode)) {
          failedCount++;
          if (!firstErr) {
            firstErr = `الكود "${idCode}" مستخدم مسبقاً في اليومية "${daily || "-"}"`;
          }
          return;
        }
        if (!existingCodesByDaily.has(daily)) existingCodesByDaily.set(daily, new Set());
        existingCodesByDaily.get(daily)!.add(idCode);
        generatedMap.set(r._id, idCode);
        eligibleTargets.push(r);
      });

      setIsLoading(true);
      try {
        const CONCURRENCY = 10;
        for (let i = 0; i < eligibleTargets.length; i += CONCURRENCY) {
          const chunk = eligibleTargets.slice(i, i + CONCURRENCY);
          await Promise.all(
            chunk.map(async (r) => {
              const autoCode = generatedMap.get(r._id)!;
              try {
                await updateInvoiceFields(r._id, {
                  code: autoCode,
                  employeeName: supervisorNameRef.current,
                  event: "توليد كود تلقائي (id)",
                });
                succeededIds.set(r._id, autoCode);
                okMods[`${r._id}_code`] = r.code || "";
                okEntries.push(
                  buildHistoryEntry({
                    actionType: "code_gen",
                    row: { ...r, code: autoCode },
                    id: r._id,
                    col: "code",
                    colLabel: getColumnDisplayLabel("code"),
                    oldVal: r.code || "",
                    newVal: autoCode,
                    eventLabel: "توليد كود تلقائي (id)",
                  })
                );
              } catch (err: any) {
                failedCount++;
                if (!firstErr) firstErr = err?.message || String(err);
              }
            })
          );
        }

        if (succeededIds.size > 0) {
          setInvoices((prev) =>
            prev.map((r) => {
              const newCode = succeededIds.get(r._id);
              if (!newCode) return r;
              const updated = {
                ...r,
                code: newCode,
                employeeName: supervisorNameRef.current,
                event: "توليد كود تلقائي (id)",
              };
              updated._search = buildSearchIndex(updated);
              return updated;
            })
          );
          setModifiedCells((prev) => ({ ...prev, ...okMods }));
          setHistory((prev) => [...prev, ...okEntries]);

          setGenCodeSuccessCount(succeededIds.size);
          setIsGenCodeAlert(true);
          setIsGenCodeModalOpen(true);
        }

        if (failedCount > 0) {
          showToast(
            `فشل توليد كود لـ ${failedCount} شحنة في القاعدة: ${firstErr}`
          );
        }
      } finally {
        setIsLoading(false);
      }
    });
  };

  // Export ONLY the visible (filtered) invoices to a crisp RTL Arabic PDF report
  const exportVisiblePdf = async () => {
    if (filteredInvoices.length === 0) {
      showToast("لا توجد شحنات ظاهرة لتصديرها إلى PDF.");
      setIsExportDropdownOpen(false);
      return;
    }
    setIsExportDropdownOpen(false);
    setIsLoading(true);
    try {
      const visibleCols = colConfigs.filter((c) => c.visible && c.key !== "quickRep");
      const exportCols =
        visibleCols.length > 0
          ? visibleCols
          : colConfigs.filter((c) => c.key !== "quickRep");

      await exportShipmentsToPdf({
        rows: filteredInvoices,
        columns: exportCols.map((c) => ({ key: c.key, label: c.label })),
        title: "تقرير الشحنات الظاهرة",
        subtitle: fileName || "",
      });
      showToast('اختر "حفظ بتنسيق PDF / Save as PDF" من نافذة الطباعة لحفظ الملف.');
    } catch (err: any) {
      showToast("تعذر تصدير ملف PDF: " + (err?.message || err));
    } finally {
      setIsLoading(false);
    }
  };

  // Helpers to guarantee valid Excel (.xlsx) exports that open cleanly in Microsoft Excel
  const sanitizeExcelFileName = (rawName: string, fallback: string): string => {
    const withoutExt = String(rawName || "")
      .trim()
      .replace(/\.(xlsx|xlsm|xlsb|xls|csv)$/i, "");
    const cleaned = withoutExt
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .replace(/-+/g, "-")
      .replace(/^[.\s-]+|[.\s-]+$/g, "")
      .slice(0, 120)
      .trim();
    return `${cleaned || fallback}.xlsx`;
  };

  const sanitizeExcelCellValue = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    // Remove illegal XML 1.0 control chars and enforce Excel's 32,767 char per-cell limit
    const cleaned = String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
    return cleaned.length > 32767 ? cleaned.slice(0, 32767) : cleaned;
  };

  const downloadXlsxBytes = (bytes: Uint8Array, safeFileName: string) => {
    const blob = new Blob([bytes.slice()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = safeFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const buildEnhancedXlsxBytes = async (
    XLSXMod: typeof import("xlsx"),
    headers: string[],
    rowsAoa: string[][],
    colWidthsPx: number[],
    tableName: string
  ): Promise<Uint8Array> => {
    const aoa: string[][] = [
      headers.map((h) => sanitizeExcelCellValue(h)),
      ...rowsAoa,
    ];
    const ws = XLSXMod.utils.aoa_to_sheet(aoa);
    ws["!cols"] = colWidthsPx.map((wpx) => ({
      wpx: Math.max(85, Math.min(320, wpx)),
    }));
    const wb = XLSXMod.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    XLSXMod.utils.book_append_sheet(wb, ws, "الشحنات");

    const rawArrayBuf = XLSXMod.write(wb, {
      bookType: "xlsx",
      type: "array",
      compression: true,
    }) as ArrayBuffer;

    return await enhanceWorkbookBytesWithExcelTable(
      rawArrayBuf,
      headers.map((h) => sanitizeExcelCellValue(h)),
      rowsAoa.length,
      tableName
    );
  };

  // Export ONLY the visible (filtered) invoices to a real styled Excel Table (.xlsx)
  const saveWorkToDevice = async () => {
    if (filteredInvoices.length === 0) {
      alert("لا توجد شحنات ظاهرة لتصديرها.");
      return;
    }
    setIsLoading(true);
    try {
      const XLSX = await import("xlsx");
      const exportCols = colConfigs.filter((col) => col.key !== "quickRep");
      const usedHeaders = new Set<string>();
      const headersWithKeys = exportCols.map((col) => {
        const baseLabel = (col.label || col.key).trim() || col.key;
        let header = baseLabel;
        let suffix = 2;
        while (usedHeaders.has(header.toLowerCase())) {
          header = `${baseLabel}_${suffix++}`;
        }
        usedHeaders.add(header.toLowerCase());
        return { key: col.key, header, width: col.width || 120 };
      });

      const headers = headersWithKeys.map((h) => h.header);
      const rowsAoa = filteredInvoices.map((r) =>
        headersWithKeys.map((h) => sanitizeExcelCellValue((r as any)[h.key]))
      );
      const colWidthsPx = headersWithKeys.map((h) => h.width);

      const enhancedBytes = await buildEnhancedXlsxBytes(
        XLSX,
        headers,
        rowsAoa,
        colWidthsPx,
        "ShipmentsTable"
      );

      const rawBase = fileName ? `تصدير_الظاهر_${fileName}` : "تصدير_الظاهر_شحنات";
      const safeFileName = sanitizeExcelFileName(rawBase, "تصدير_الظاهر_شحنات");

      if (isTauriAvailable()) {
        const base64_data = uint8ToBase64(enhancedBytes);
        const result = await exportExcelFilesToDesktop([{ name: safeFileName, base64_data }]);
        setTauriExportResult(result);
        setShowTauriSuccessAlert(true);
      } else {
        downloadXlsxBytes(enhancedBytes, safeFileName);
        showToast(`تم تنزيل جدول الإكسل: ${safeFileName}`);
      }
    } catch (err: any) {
      alert("تعذر حفظ وتنزيل الملف: " + (err?.message || err));
    } finally {
      setIsLoading(false);
      setIsExportDropdownOpen(false);
    }
  };

  // Separate Export by Representative / Sender (Only VISIBLE invoices!)
  const exportDividedFiles = async (divKey: "rep" | "sender") => {
    if (filteredInvoices.length === 0) {
      alert("لا توجد شحنات ظاهرة لتصديرها.");
      return;
    }

    // Group only filtered status / visible invoices
    const grouped: Record<string, InvoiceRow[]> = {};
    filteredInvoices.forEach((row) => {
      const groupVal =
        String((row as any)[divKey] || "").trim() ||
        (divKey === "rep" ? "بدون مندوب" : "بدون راسل");
      if (!grouped[groupVal]) grouped[groupVal] = [];
      grouped[groupVal].push(row);
    });

    const groupsCount = Object.keys(grouped).length;
    const keyLabel = divKey === "rep" ? "المندوب" : "الراسل";
    const isConfirm = window.confirm(
      `سيتم تقسيم وتحميل ${groupsCount} ملف إكسل منفصل بناء على تقسيم (${keyLabel}) للشحنات الظاهرة فقط. هل تود البدء؟`
    );
    if (!isConfirm) return;

    setIsLoading(true);
    try {
      const XLSX = await import("xlsx");
      const filesToExport: { name: string; base64_data: string }[] = [];
      const browserFiles: Array<{ bytes: Uint8Array; name: string }> = [];
      const usedFileNames = new Set<string>();

      const columns =
        divKey === "rep"
          ? [
              { key: "m", label: "m", width: 65 },
              { key: "customerName", label: "اسم العميل", width: 170 },
              { key: "address", label: "العنوان", width: 210 },
              { key: "zone", label: "الزون", width: 125 },
              { key: "product", label: "المنتج", width: 145 },
              { key: "phone", label: "الهاتف", width: 125 },
              { key: "altPhone", label: "هاتف بديل", width: 125 },
              { key: "amount", label: "المبلغ", width: 95 },
              { key: "sender", label: "الراسل", width: 140 },
              { key: "code", label: "كود الشحنة", width: 145 },
              { key: "rep", label: "المندوب", width: 135 },
              { key: "status", label: "الحالة", width: 115 },
              { key: "statusReason", label: "سبب الحالة", width: 145 },
              { key: "adjustedPrice", label: "المدفوع", width: 105 },
              { key: "date", label: "التاريخ", width: 110 },
              { key: "repCommission", label: "عمولة المندوب", width: 115 },
              { key: "daily", label: "اليومية", width: 100 },
            ]
          : [
              { key: "m", label: "m", width: 65 },
              { key: "customerName", label: "اسم العميل", width: 170 },
              { key: "address", label: "العنوان", width: 210 },
              { key: "zone", label: "الزون", width: 125 },
              { key: "product", label: "المنتج", width: 145 },
              { key: "phone", label: "الهاتف", width: 125 },
              { key: "altPhone", label: "هاتف بديل", width: 125 },
              { key: "amount", label: "المبلغ", width: 95 },
              { key: "sender", label: "الراسل", width: 140 },
              { key: "code", label: "كود الشحنة", width: 145 },
              { key: "rep", label: "المندوب", width: 135 },
              { key: "status", label: "الحالة", width: 115 },
              { key: "statusReason", label: "سبب الحالة", width: 145 },
              { key: "adjustedPrice", label: "المدفوع", width: 105 },
              { key: "date", label: "التاريخ", width: 110 },
              { key: "net", label: "الصافي", width: 95 },
              { key: "shipping", label: "الشحن", width: 95 },
              { key: "closing", label: "التقفيل", width: 105 },
              { key: "daily", label: "اليومية", width: 100 },
            ];

      const headers = columns.map((c) => c.label);
      const colWidthsPx = columns.map((c) => c.width);

      const entries = Object.entries(grouped);
      for (const [groupName, rows] of entries) {
        const rowsAoa = rows.map((r) =>
          columns.map((c) => sanitizeExcelCellValue((r as any)[c.key]))
        );
        const enhancedBytes = await buildEnhancedXlsxBytes(
          XLSX,
          headers,
          rowsAoa,
          colWidthsPx,
          divKey === "rep" ? "RepShipmentsTable" : "SenderShipmentsTable"
        );

        let safeFileName = sanitizeExcelFileName(
          groupName,
          divKey === "rep" ? "بدون مندوب" : "بدون راسل"
        );
        if (usedFileNames.has(safeFileName)) {
          const base = safeFileName.replace(/\.xlsx$/i, "");
          let counter = 2;
          while (usedFileNames.has(`${base}_${counter}.xlsx`)) {
            counter++;
          }
          safeFileName = `${base}_${counter}.xlsx`;
        }
        usedFileNames.add(safeFileName);

        if (isTauriAvailable()) {
          filesToExport.push({
            name: safeFileName,
            base64_data: uint8ToBase64(enhancedBytes),
          });
        } else {
          browserFiles.push({ bytes: enhancedBytes, name: safeFileName });
        }
      }

      if (isTauriAvailable() && filesToExport.length > 0) {
        const result = await exportExcelFilesToDesktop(filesToExport);
        setTauriExportResult(result);
        setShowTauriSuccessAlert(true);
      } else if (browserFiles.length > 0) {
        for (let i = 0; i < browserFiles.length; i++) {
          downloadXlsxBytes(browserFiles[i].bytes, browserFiles[i].name);
          if (i < browserFiles.length - 1) {
            await new Promise((res) => window.setTimeout(res, 180));
          }
        }
        showToast(`تم تنزيل ${browserFiles.length} ملف جدول إكسل (.xlsx) بنجاح`);
      }
    } catch (err: any) {
      alert("حدث خطأ أثناء التصدير: " + (err?.message || err));
    } finally {
      setIsLoading(false);
      setIsExportDropdownOpen(false);
    }
  };

  // Toggle visible status of specific columns
  const toggleColumnVisible = (key: string) => {
    setColConfigs((prev) =>
      prev.map((c) => (c.key === key ? { ...c, visible: !c.visible } : c))
    );
  };

  // Move custom column order up/down
  const moveColumnOrder = (index: number, direction: number) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= colConfigs.length) return;
    const copy = [...colConfigs];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setColConfigs(copy);
  };

  // Add custom column checklist filtering popup (for sidebar multi-select)
  const toggleColumnValueFilter = (colKey: string, value: string) => {
    setColFilters((prev) => {
      const copy = { ...prev };
      const currentFilters = copy[colKey] || [];
      if (currentFilters.includes(value)) {
        copy[colKey] = currentFilters.filter((v) => v !== value);
      } else {
        copy[colKey] = [...currentFilters, value];
      }
      if (copy[colKey].length === 0) {
        delete copy[colKey];
      }
      return copy;
    });
    setCurrentPage(1);
  };

  // Excel-style column header quick filter toggle (undefined = all checked, [] = none checked)
  const toggleColumnHeaderValueFilter = (
    colKey: string,
    value: string,
    allUniqueValues: string[]
  ) => {
    setColFilters((prev) => {
      const copy = { ...prev };
      const current = copy[colKey];
      if (current === undefined) {
        // Currently all selected -> unchecking this value leaves all others selected
        copy[colKey] = allUniqueValues.filter((v) => v !== value);
      } else if (current.includes(value)) {
        copy[colKey] = current.filter((v) => v !== value);
      } else {
        const next = [...current, value];
        if (
          allUniqueValues.length > 0 &&
          allUniqueValues.every((v) => next.includes(v))
        ) {
          delete copy[colKey];
        } else {
          copy[colKey] = next;
        }
      }
      return copy;
    });
    setCurrentPage(1);
  };

  const toggleColumnSelectAllFilter = (
    colKey: string,
    allUniqueValues: string[]
  ) => {
    setColFilters((prev) => {
      const copy = { ...prev };
      const current = copy[colKey];
      const allSelected =
        current === undefined ||
        (allUniqueValues.length > 0 &&
          allUniqueValues.every((v) => current.includes(v)));
      if (allSelected) {
        // First click when all are selected -> deselect all
        copy[colKey] = [];
      } else {
        // Second click (or when partial/none) -> select all
        delete copy[colKey];
      }
      return copy;
    });
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedSenderFilters([]);
    setSelectedRepFilters([]);
    setSelectedStatusFilters([]);
    setColFilters({});
    setSortConfig(null);
    setBgColorFilter(null);
    setTextColorFilter(null);
    setActiveStatTab("all");
    setPulsingStatCardKey(null);
    setCurrentPage(1);
  };

  // Print Labels layout generator with QR code for each shipment
  const triggerLabelsPrint = async () => {
    const listToPrint = selectedRowIds.size > 0 
      ? invoices.filter((r) => selectedRowIds.has(r._id))
      : filteredInvoices.slice(0, 50); // limit preview default to avoid crash on 10,000 prints

    if (listToPrint.length === 0) {
      alert("لا يوجد فواتير محددة أو ظاهرة للطباعة.");
      return;
    }

    if (listToPrint.length > 300) {
      const confirmPrint = window.confirm(`أنت بصدد طباعة ${listToPrint.length} بوليصة. قد يستغرق هذا الكثير من الوقت والذاكرة. هل تود المتابعة؟`);
      if (!confirmPrint) return;
    }

    const escapeHtml = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    let qrUrls: string[] = [];
    try {
      const QRCode = (await import("qrcode")).default;
      qrUrls = await Promise.all(
        listToPrint.map((item) => {
          const codeValue = (item.code && item.code.trim()) || `INV-${item._id}`;
          return QRCode.toDataURL(codeValue, {
            width: 120,
            margin: 1,
            errorCorrectionLevel: "M",
          });
        })
      );
    } catch (err: any) {
      alert("تعذر إنشاء رموز QR للطباعة: " + (err?.message || err));
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("تعذر فتح نافذة الطباعة. يرجى السماح بالنوافذ المنبثقة.");
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>طباعة بوليصات الفواتير</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@600;700;800&family=Tajawal:wght@400;500;700&display=swap');
            body { 
              font-family: 'Tajawal', 'Noto Kufi Arabic', sans-serif; 
              direction: rtl; 
              padding: 20px; 
              background: #fff;
              color: #000;
            }
            h1, h2, h3, .header {
              font-family: 'Noto Kufi Arabic', 'Tajawal', sans-serif;
            }
            .grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 20px;
            }
            .label-card {
              border: 3px dashed #000;
              border-radius: 12px;
              padding: 16px;
              page-break-inside: avoid;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              min-height: 290px;
            }
            .header {
              border-bottom: 2px solid #000;
              padding-bottom: 8px;
              margin-bottom: 12px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-weight: bold;
              font-size: 16px;
            }
            .row {
              margin-bottom: 6px;
              font-size: 14px;
            }
            .footer-row {
              display: flex;
              align-items: flex-end;
              justify-content: space-between;
              gap: 12px;
              margin-top: 10px;
            }
            .price {
              font-size: 20px;
              font-weight: 900;
              border: 2px solid #000;
              padding: 4px 10px;
              display: inline-block;
              background-color: #f3f4f6;
            }
            .qr-box {
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 2px;
              flex-shrink: 0;
            }
            .qr-img {
              width: 84px;
              height: 84px;
              border: 1px solid #000;
              padding: 2px;
              background: #fff;
            }
            .code {
              font-family: monospace;
              font-size: 14px;
              font-weight: bold;
            }
            .qr-caption {
              font-family: monospace;
              font-size: 10px;
              font-weight: bold;
              direction: ltr;
            }
            @media print {
              .label-card { border: 2px solid #000; }
            }
          </style>
        </head>
        <body onload="setTimeout(function(){ window.print(); }, 150)">
          <h2 style="text-align: center; margin-bottom: 30px;">بوليصات الشحن المجهزة للتوزيع</h2>
          <div class="grid">
            ${listToPrint.map((item, idx) => {
              const codeText = escapeHtml((item.code && item.code.trim()) || `INV-${item._id}`);
              const senderText = escapeHtml(item.sender || "غير معروف");
              const customerText = escapeHtml(item.customerName || "");
              const phoneText = escapeHtml(item.phone || "");
              const altPhoneText = item.altPhone ? ` / ${escapeHtml(item.altPhone)}` : "";
              const zoneText = escapeHtml(item.zone || "غير محدد");
              const addressText = item.address ? escapeHtml(item.address) : "";
              const productText = escapeHtml(item.product || "شحنة تجارية");
              const amountText = escapeHtml(String(item.amount ?? ""));
              return `
              <div class="label-card">
                <div>
                  <div class="header">
                    <span>الراسل: ${senderText}</span>
                    <span class="code">${codeText}</span>
                  </div>
                  <div class="row"><b>العميل:</b> ${customerText}</div>
                  <div class="row"><b>تليفون:</b> ${phoneText}${altPhoneText}</div>
                  <div class="row"><b>المنطقة:</b> ${zoneText}</div>
                  ${addressText ? `<div class="row"><b>العنوان:</b> ${addressText}</div>` : ""}
                  <div class="row"><b>المنتج:</b> ${productText}</div>
                </div>
                <div class="footer-row">
                  <div class="price">المطلوب تحصيله: ${amountText}</div>
                  <div class="qr-box">
                    <img src="${qrUrls[idx]}" alt="QR ${codeText}" class="qr-img" />
                    <span class="qr-caption">${codeText}</span>
                  </div>
                </div>
              </div>
              `;
            }).join("")}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Recharts Data Prep (Lazy-evaluated to prevent background overhead)
  const chartStatusData = useMemo(() => {
    if (!isChartsModalOpen) return [];
    const rawMap: Record<string, number> = {};
    invoices.forEach((row) => {
      const st = getUnifiedStatus(row.status) || row.status.trim() || "غير معين";
      rawMap[st] = (rawMap[st] || 0) + 1;
    });
    return Object.entries(rawMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => {
        const ia = UNIFIED_STATUSES.indexOf(a.name as any);
        const ib = UNIFIED_STATUSES.indexOf(b.name as any);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return b.value - a.value;
      })
      .slice(0, 10);
  }, [invoices, isChartsModalOpen]);

  const chartRepPerformance = useMemo(() => {
    if (!isChartsModalOpen) return [];
    const rawMap: Record<string, number> = {};
    invoices.forEach((row) => {
      if (row.rep.trim() && ["تم", "تعديل سعر", "شحن"].includes(getUnifiedStatus(row.status))) {
        rawMap[row.rep] = (rawMap[row.rep] || 0) + 1;
      }
    });
    return Object.entries(rawMap).map(([name, value]) => ({ name, value })).slice(0, 10);
  }, [invoices, isChartsModalOpen]);

  const chartCashByStatus = useMemo(() => {
    if (!isChartsModalOpen) return [];
    const rawMap: Record<string, number> = {};
    invoices.forEach((row) => {
      const st = getUnifiedStatus(row.status) || row.status.trim() || "غير معين";
      const adj = getEffectivePaidAmount(row);
      if (!isNaN(adj)) {
        rawMap[st] = (rawMap[st] || 0) + adj;
      }
    });
    return Object.entries(rawMap)
      .map(([name, cash]) => ({ name, cash }))
      .sort((a, b) => {
        const ia = UNIFIED_STATUSES.indexOf(a.name as any);
        const ib = UNIFIED_STATUSES.indexOf(b.name as any);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return b.cash - a.cash;
      })
      .slice(0, 10);
  }, [invoices, isChartsModalOpen]);

  // Hardware USB/Bluetooth scanner listens directly inside QrModal (no remote stream needed)

  const isFilterActive = deferredSearchQuery.trim() !== "" ||
    selectedSenderFilters.length > 0 ||
    selectedRepFilters.length > 0 ||
    selectedStatusFilters.length > 0 ||
    Object.keys(colFilters).length > 0 ||
    sortConfig !== null ||
    bgColorFilter !== null ||
    textColorFilter !== null ||
    activeStatTab !== "all";

  const sidebarSelectedFiltersCount = 
    selectedSenderFilters.length + 
    selectedRepFilters.length + 
    selectedStatusFilters.length + 
    Object.keys(colFilters).reduce(
      (acc, k) => acc + (colFilters[k]?.length === 0 ? 1 : colFilters[k]?.length || 0),
      0
    );

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (deferredSearchQuery.trim() !== "") count += 1;
    count += selectedSenderFilters.length;
    count += selectedRepFilters.length;
    count += selectedStatusFilters.length;
    const colFilterCount = Object.keys(colFilters).reduce(
      (acc, k) => acc + (colFilters[k]?.length === 0 ? 1 : colFilters[k]?.length || 0),
      0
    );
    count += colFilterCount;
    if (sortConfig !== null) count += 1;
    if (bgColorFilter !== null) count += 1;
    if (textColorFilter !== null) count += 1;
    if (activeStatTab !== "all") count += 1;
    return count;
  }, [
    deferredSearchQuery,
    selectedSenderFilters,
    selectedRepFilters,
    selectedStatusFilters,
    colFilters,
    sortConfig,
    bgColorFilter,
    textColorFilter,
    activeStatTab,
  ]);

  // All column keys currently filtered/sorted from ANY source (stat cards, sidebar, table header, sort)
  const filteredColumnKeys = useMemo(() => {
    const keys = new Set<string>();

    // Sidebar quick filters & rep filter input
    if (selectedSenderFilters.length > 0) keys.add("sender");
    if (selectedRepFilters.length > 0 || deferredRepFilterInput.trim() !== "") keys.add("rep");
    if (selectedStatusFilters.length > 0) keys.add("status");

    // Table header / sidebar column value filters
    Object.keys(colFilters).forEach((k) => {
      if (colFilters[k] !== undefined) keys.add(k);
    });

    // Active sort on a column
    if (sortConfig?.colKey) keys.add(sortConfig.colKey);

    // Header stat cards mapped to their corresponding columns
    if (activeStatTab === "withRep" || activeStatTab === "withoutRep") {
      keys.add("rep");
    } else if (activeStatTab === "withoutPhone" || activeStatTab === "duplicate") {
      keys.add("phone");
      keys.add("altPhone");
    } else if (activeStatTab === "withoutAmount") {
      keys.add("amount");
    } else if (activeStatTab === "duplicateCode") {
      keys.add("code");
      keys.add("daily");
    } else if (
      activeStatTab === "done" ||
      activeStatTab === "adjusted" ||
      activeStatTab === "shipping" ||
      activeStatTab === "cancel" ||
      activeStatTab === "deferred" ||
      activeStatTab === "pendingDelivery" ||
      activeStatTab === "majash" ||
      activeStatTab === "pendingHold" ||
      activeStatTab === "financial"
    ) {
      keys.add("status");
    }

    return keys;
  }, [
    selectedSenderFilters,
    selectedRepFilters,
    selectedStatusFilters,
    deferredRepFilterInput,
    colFilters,
    sortConfig,
    activeStatTab,
  ]);

  const toggleStatCardVisible = (key: string) => {
    setStatCardsConfig((prev) =>
      prev.map((c) => (c.key === key ? { ...c, visible: !c.visible } : c))
    );
  };

  const toggleStatsExpanded = () => {
    setIsStatsExpanded(prev => {
      const next = !prev;
      localStorage.setItem("fatori_stats_expanded", next.toString());
      return next;
    });
  };

  const moveStatCardOrder = (index: number, direction: number) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= statCardsConfig.length) return;
    const copy = [...statCardsConfig];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setStatCardsConfig(copy);
  };

  useEffect(() => {
    localStorage.setItem("fatori_stat_cards_config", JSON.stringify(statCardsConfig));
  }, [statCardsConfig]);

  // Dynamic cross-filtered counters for all sidebar filter tabs (each tab excludes its own filter)
  const sidebarTabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    sidebarTabsConfig.forEach((tab) => {
      const excludeFacet =
        tab.key === "sender"
          ? { sender: true }
          : tab.key === "rep"
            ? { rep: true }
            : tab.key === "status"
              ? { status: true }
              : { colKey: tab.key };
      const uniqueVals = new Set<string>();
      invoices.forEach((row) => {
        if (!matchesActiveFilters(row, excludeFacet)) return;
        const raw = String((row as any)[tab.key] || "").trim();
        const val = tab.key === "status" ? (getUnifiedStatus(raw) || raw) : raw;
        if (val) {
          uniqueVals.add(val);
        }
      });
      counts[tab.key] = uniqueVals.size;
    });
    return counts;
  }, [invoices, sidebarTabsConfig, matchesActiveFilters]);

  const sidebarTabItemsCount = sidebarTabCounts[sidebarTab] || 0;

  const renderCardByConfig = (card: StatCardConfig) => {
    const isSelected = activeStatTab === card.key;
    const isInfoPulsing = pulsingStatCardKey === card.key;
    const baseCardClass = "relative overflow-hidden p-2 px-3 rounded-xl border transition-transform duration-100 select-none flex flex-col justify-between h-[58px] shadow-xs cursor-pointer active:scale-95";
    const staticCardClass = "relative overflow-hidden p-2 px-3 rounded-xl border select-none flex flex-col justify-between h-[58px] shadow-xs cursor-default";
    const pulseClass = (colorClass: string, active: boolean) =>
      active ? `animate-stat-card-blink ${colorClass}` : "hover:-translate-y-0.5";

    const handleFilterCardClick = (key: string) => {
      if (activeStatTab === key) {
        setActiveStatTab("all");
        setPulsingStatCardKey(null);
      } else {
        setActiveStatTab(key);
        setPulsingStatCardKey(null);
      }
    };

    const handleInfoCardClick = (key: string) => {
      setPulsingStatCardKey((prev) => (prev === key ? null : key));
    };

    const isDistinct = true;
    const coreAccent = isDistinct ? "border-r-4 bg-white dark:bg-slate-900/90" : "";
    const statusAccent = isDistinct ? "border-t-[3px]" : "";

    switch (card.key) {
      case "total": {
        const isTotalActive = activeStatTab === "all";
        const isTotalPulsing = pulsingStatCardKey === "total" && isTotalActive;
        return (
          <div
            key="total"
            onClick={() => {
              setActiveStatTab("all");
              setPulsingStatCardKey((prev) => (prev === "total" ? null : "total"));
            }}
            className={`${baseCardClass} ${pulseClass("stat-pulse-blue", isTotalPulsing)} ${
              isTotalActive
                ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white border-blue-500 shadow-md shadow-blue-500/25"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-blue-600 dark:border-r-blue-500 text-blue-900 dark:text-blue-200 hover:bg-blue-50/70 dark:hover:bg-blue-950/40`
                : "bg-blue-50/90 dark:bg-blue-950/45 border-blue-200 dark:border-blue-800/80 text-blue-900 dark:text-blue-200 hover:bg-blue-100/90 dark:hover:bg-blue-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="إجمالي الشحنات">إجمالي الشحنات</span>
              <FileSpreadsheet className={`w-4 h-4 shrink-0 opacity-90 ${isTotalActive ? "text-white" : "text-blue-600 dark:text-blue-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isTotalActive ? "text-white" : "text-blue-950 dark:text-blue-100"}`}>{invoiceStatistics.total}</p>
          </div>
        );
      }

      case "filtered":
        return (
          <div
            key="filtered"
            onClick={() => handleInfoCardClick("filtered")}
            className={`${baseCardClass} ${pulseClass(isDistinct ? "stat-pulse-sky" : "stat-pulse-amber", isInfoPulsing)} ${
              isInfoPulsing
                ? isDistinct
                  ? "bg-gradient-to-br from-sky-500 to-sky-600 text-white border-sky-400 shadow-md shadow-sky-500/30"
                  : "bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-sky-500 dark:border-r-sky-400 text-sky-900 dark:text-sky-200 hover:bg-sky-50/70 dark:hover:bg-sky-950/40`
                : "bg-amber-50/90 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 hover:bg-amber-100/90 dark:hover:bg-amber-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="المطابق للبحث">المطابق للبحث</span>
              <Search className={`w-4 h-4 shrink-0 opacity-90 ${isInfoPulsing ? "text-white" : isDistinct ? "text-sky-600 dark:text-sky-400" : "text-amber-600 dark:text-amber-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isInfoPulsing ? "text-white" : isDistinct ? "text-sky-950 dark:text-sky-100" : "text-amber-950 dark:text-amber-100"}`}>{filteredInvoices.length}</p>
          </div>
        );

      case "withRep":
        return (
          <div
            key="withRep"
            onClick={() => handleFilterCardClick("withRep")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-teal", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-teal-600 to-teal-700 text-white border-teal-400 shadow-md shadow-teal-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-teal-600 dark:border-r-teal-500 text-teal-900 dark:text-teal-200 hover:bg-teal-50/70 dark:hover:bg-teal-950/40`
                : "bg-teal-50/90 dark:bg-teal-950/45 border-teal-200 dark:border-teal-800/80 text-teal-900 dark:text-teal-200 hover:bg-teal-100/90 dark:hover:bg-teal-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="بمندوب">بمندوب</span>
              <UserCheck className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-teal-600 dark:text-teal-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-teal-950 dark:text-teal-100"}`}>{scopedStatCardsStats.withRep}</p>
          </div>
        );

      case "withoutRep":
        return (
          <div
            key="withoutRep"
            onClick={() => handleFilterCardClick("withoutRep")}
            className={`${baseCardClass} ${pulseClass(isDistinct ? "stat-pulse-amber" : "stat-pulse-orange", isSelected)} ${
              isSelected
                ? isDistinct
                  ? "bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/30"
                  : "bg-gradient-to-br from-orange-500 to-orange-600 text-white border-orange-400 shadow-md shadow-orange-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-amber-500 dark:border-r-amber-400 text-amber-900 dark:text-amber-200 hover:bg-amber-50/70 dark:hover:bg-amber-950/40`
                : "bg-orange-50/90 dark:bg-orange-950/45 border-orange-200 dark:border-orange-800/80 text-orange-900 dark:text-orange-200 hover:bg-orange-100/90 dark:hover:bg-orange-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="بدون مندوب">بدون مندوب</span>
              <UserMinus className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : isDistinct ? "text-amber-600 dark:text-amber-400" : "text-orange-600 dark:text-orange-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : isDistinct ? "text-amber-950 dark:text-amber-100" : "text-orange-950 dark:text-orange-100"}`}>{scopedStatCardsStats.withoutRep}</p>
          </div>
        );

      case "duplicate":
        return (
          <div
            key="duplicate"
            onClick={() => handleFilterCardClick("duplicate")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-rose", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-rose-600 to-rose-700 text-white border-rose-400 shadow-md shadow-rose-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-rose-600 dark:border-r-rose-500 text-rose-900 dark:text-rose-200 hover:bg-rose-50/70 dark:hover:bg-rose-950/40`
                : "bg-rose-50/90 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/80 text-rose-900 dark:text-rose-200 hover:bg-rose-100/90 dark:hover:bg-rose-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="مكرر">مكرر</span>
              <AlertTriangle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-rose-600 dark:text-rose-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-rose-950 dark:text-rose-100"}`}>{scopedStatCardsStats.totalDuplicate}</p>
          </div>
        );

      case "withoutPhone":
        return (
          <div
            key="withoutPhone"
            onClick={() => handleFilterCardClick("withoutPhone")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-red", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-red-600 to-red-700 text-white border-red-400 shadow-md shadow-red-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-red-600 dark:border-r-red-500 text-red-900 dark:text-red-200 hover:bg-red-50/70 dark:hover:bg-red-950/40`
                : "bg-red-50/90 dark:bg-red-950/45 border-red-200 dark:border-red-800/80 text-red-900 dark:text-red-200 hover:bg-red-100/90 dark:hover:bg-red-900/55"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="بدون هاتف">بدون هاتف</span>
              <PhoneOff className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-red-600 dark:text-red-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-red-950 dark:text-red-100"}`}>{scopedStatCardsStats.withoutPhone}</p>
          </div>
        );

      case "withoutAmount":
        return (
          <div
            key="withoutAmount"
            onClick={() => handleFilterCardClick("withoutAmount")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-slate", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-slate-600 to-slate-700 text-white border-slate-400 shadow-md shadow-slate-500/30"
                : isDistinct
                ? `${coreAccent} border-slate-200 dark:border-slate-700 border-r-slate-600 dark:border-r-slate-400 text-slate-800 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/70`
                : "bg-slate-100/95 dark:bg-slate-800/75 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-800"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="بدون مبلغ">بدون مبلغ</span>
              <AlertCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-slate-600 dark:text-slate-300"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-slate-900 dark:text-white"}`}>{scopedStatCardsStats.withoutAmount}</p>
          </div>
        );

      case "duplicateCode":
        return (
          <div
            key="duplicateCode"
            onClick={() => handleFilterCardClick("duplicateCode")}
            className={`${baseCardClass} ${
              isSelected
                ? `animate-stat-card-blink ${isDistinct ? "stat-pulse-purple" : "stat-pulse-rose"}`
                : scopedStatCardsStats.duplicateCodeCount > 0
                ? "animate-flash-rose"
                : "hover:-translate-y-0.5"
            } ${
              isSelected
                ? isDistinct
                  ? "bg-gradient-to-br from-fuchsia-600 to-purple-700 text-white border-fuchsia-400 shadow-md shadow-fuchsia-500/30"
                  : "bg-gradient-to-br from-rose-600 to-rose-700 text-white border-rose-400 shadow-md shadow-rose-500/30"
                : isDistinct
                ? scopedStatCardsStats.duplicateCodeCount > 0
                  ? `${coreAccent} border-fuchsia-400 dark:border-fuchsia-600 border-r-fuchsia-600 dark:border-r-fuchsia-500 bg-fuchsia-50/90 dark:bg-fuchsia-950/50 text-fuchsia-900 dark:text-fuchsia-200`
                  : `${coreAccent} border-slate-200 dark:border-slate-700 border-r-fuchsia-600 dark:border-r-fuchsia-500 text-fuchsia-900 dark:text-fuchsia-200 hover:bg-fuchsia-50/70 dark:hover:bg-fuchsia-950/40`
                : scopedStatCardsStats.duplicateCodeCount > 0
                ? "bg-rose-100/90 dark:bg-rose-950/60 border-rose-400 dark:border-rose-700 text-rose-900 dark:text-rose-200"
                : "bg-rose-50/75 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/70 text-rose-800 dark:text-rose-200 hover:bg-rose-100/85 dark:hover:bg-rose-900/50"
            }`}
            title="عرض الشحنات التي لها نفس الكود داخل نفس اليومية"
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="كود مكرر">كود مكرر</span>
              <AlertTriangle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : isDistinct ? "text-fuchsia-600 dark:text-fuchsia-400" : "text-rose-600 dark:text-rose-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : isDistinct ? "text-fuchsia-950 dark:text-fuchsia-100" : scopedStatCardsStats.duplicateCodeCount > 0 ? "text-rose-800 dark:text-rose-200" : "text-rose-950 dark:text-rose-100"}`}>{scopedStatCardsStats.duplicateCodeCount}</p>
          </div>
        );

      case "pendingDelivery":
        return (
          <div
            key="pendingDelivery"
            onClick={() => handleFilterCardClick("pendingDelivery")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-indigo", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white border-indigo-400 shadow-md shadow-indigo-500/30"
                : `${statusAccent} bg-indigo-50/90 dark:bg-indigo-950/45 border-indigo-200 dark:border-indigo-800/80 ${isDistinct ? "border-t-indigo-600 dark:border-t-indigo-400" : ""} text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/90 dark:hover:bg-indigo-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <div className="flex items-center gap-1.5 truncate">
                <span className={`w-2 h-2 rounded-full shrink-0 animate-pulse ${isSelected ? "bg-white" : "bg-indigo-500"}`} />
                <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="قيد التوصيل">قيد التوصيل</span>
              </div>
              <Clock className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-indigo-600 dark:text-indigo-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-indigo-950 dark:text-indigo-100"}`}>{filteredDeliveryStats.pendingDeliveryCount}</p>
          </div>
        );

      case "done":
        return (
          <div
            key="done"
            onClick={() => handleFilterCardClick("done")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-emerald", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-emerald-600 to-emerald-700 text-white border-emerald-400 shadow-md shadow-emerald-500/30"
                : `${statusAccent} bg-emerald-50/90 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/80 ${isDistinct ? "border-t-emerald-600 dark:border-t-emerald-400" : ""} text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/90 dark:hover:bg-emerald-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="تم">تم</span>
              <CheckCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-emerald-600 dark:text-emerald-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-emerald-950 dark:text-emerald-100"}`}>{filteredDeliveryStats.doneCount}</p>
          </div>
        );

      case "adjusted":
        return (
          <div
            key="adjusted"
            onClick={() => handleFilterCardClick("adjusted")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-amber", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/30"
                : `${statusAccent} bg-amber-50/90 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/80 ${isDistinct ? "border-t-amber-500 dark:border-t-amber-400" : ""} text-amber-900 dark:text-amber-200 hover:bg-amber-100/90 dark:hover:bg-amber-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="تعديل سعر">تعديل سعر</span>
              <TrendingUp className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-amber-600 dark:text-amber-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-amber-950 dark:text-amber-100"}`}>{filteredDeliveryStats.adjustedCount}</p>
          </div>
        );

      case "shipping":
        return (
          <div
            key="shipping"
            onClick={() => handleFilterCardClick("shipping")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-cyan", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-cyan-600 to-cyan-700 text-white border-cyan-400 shadow-md shadow-cyan-500/30"
                : `${statusAccent} bg-cyan-50/90 dark:bg-cyan-950/45 border-cyan-200 dark:border-cyan-800/80 ${isDistinct ? "border-t-cyan-600 dark:border-t-cyan-400" : ""} text-cyan-900 dark:text-cyan-200 hover:bg-cyan-100/90 dark:hover:bg-cyan-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <div className="truncate pr-1">
                <span className="text-[10px] font-bold uppercase tracking-wider truncate block" title="شحن">شحن</span>
                {!isSelected && (
                  <span className="text-[8.5px] block truncate leading-none mt-0.5 font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {formatCurrency(filteredDeliveryStats.shippingTotalMoney)}
                  </span>
                )}
              </div>
              <Truck className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-cyan-600 dark:text-cyan-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-cyan-950 dark:text-cyan-100"}`}>{filteredDeliveryStats.shippingCount}</p>
          </div>
        );

      case "deferred":
        return (
          <div
            key="deferred"
            onClick={() => handleFilterCardClick("deferred")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-purple", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-purple-600 to-purple-700 text-white border-purple-400 shadow-md shadow-purple-500/30"
                : `${statusAccent} bg-purple-50/90 dark:bg-purple-950/45 border-purple-200 dark:border-purple-800/80 ${isDistinct ? "border-t-purple-600 dark:border-t-purple-400" : ""} text-purple-900 dark:text-purple-200 hover:bg-purple-100/90 dark:hover:bg-purple-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="مؤجل">مؤجل</span>
              <CalendarCheck2 className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-purple-600 dark:text-purple-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-purple-950 dark:text-purple-100"}`}>{filteredDeliveryStats.deferredCount}</p>
          </div>
        );

      case "cancel":
        return (
          <div
            key="cancel"
            onClick={() => handleFilterCardClick("cancel")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-rose", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-rose-600 to-rose-700 text-white border-rose-400 shadow-md shadow-rose-500/30"
                : `${statusAccent} bg-rose-50/90 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/80 ${isDistinct ? "border-t-rose-600 dark:border-t-rose-400" : ""} text-rose-900 dark:text-rose-200 hover:bg-rose-100/90 dark:hover:bg-rose-900/55`
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="الغاء">الغاء</span>
              <XCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-rose-600 dark:text-rose-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none ${isSelected ? "text-white" : "text-rose-950 dark:text-rose-100"}`}>{filteredDeliveryStats.cancelCount}</p>
          </div>
        );

      case "majash":
        return (
          <div
            key="majash"
            onClick={() => handleFilterCardClick("majash")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-orange", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-orange-500 to-orange-600 text-white border-orange-400 shadow-md shadow-orange-500/30"
                : `${statusAccent} bg-orange-50/90 dark:bg-orange-950/45 border-orange-200 dark:border-orange-800/80 ${isDistinct ? "border-t-orange-600 dark:border-t-orange-400" : ""} text-orange-900 dark:text-orange-200 hover:bg-orange-100/90 dark:hover:bg-orange-900/55`
            }`}
            title="عرض شحنات مجاش"
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="مجاش">مجاش</span>
              <UserX className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-orange-600 dark:text-orange-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-orange-950 dark:text-orange-100"}`}>{filteredDeliveryStats.majashCount}</p>
          </div>
        );

      case "pendingHold":
        return (
          <div
            key="pendingHold"
            onClick={() => handleFilterCardClick("pendingHold")}
            className={`${baseCardClass} ${pulseClass("stat-pulse-yellow", isSelected)} ${
              isSelected
                ? "bg-gradient-to-br from-yellow-500 to-yellow-600 text-white border-yellow-400 shadow-md shadow-yellow-500/30"
                : `${statusAccent} bg-yellow-50/95 dark:bg-yellow-950/45 border-yellow-200 dark:border-yellow-800/80 ${isDistinct ? "border-t-yellow-500 dark:border-t-yellow-400" : ""} text-yellow-900 dark:text-yellow-200 hover:bg-yellow-100/90 dark:hover:bg-yellow-900/55`
            }`}
            title="عرض الشحنات المعلقة"
          >
            <div className="flex justify-between items-start gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider truncate" title="معلق">معلق</span>
              <PauseCircle className={`w-4 h-4 shrink-0 opacity-90 ${isSelected ? "text-white" : "text-yellow-600 dark:text-yellow-400"}`} />
            </div>
            <p className={`text-[14.5px] font-black tracking-tight leading-none tabular-nums ${isSelected ? "text-white" : "text-yellow-950 dark:text-yellow-100"}`}>{filteredDeliveryStats.pendingHoldCount}</p>
          </div>
        );

      case "paid":
        return (
          <div
            key="paid"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-emerald-600 to-teal-700 border-emerald-500/70 text-white shadow-sm"
                : "bg-emerald-50/90 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-emerald-50" : ""}`} title="المدفوع">المدفوع</span>
              <DollarSign className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-emerald-100" : "text-emerald-600 dark:text-emerald-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-emerald-950 dark:text-emerald-100"}`} title={formatCurrency(visibleStats.paidTotal)}>
              {formatCurrency(visibleStats.paidTotal)}
            </p>
          </div>
        );

      case "repCommission":
        return (
          <div
            key="repCommission"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-violet-600 to-purple-700 border-violet-500/70 text-white shadow-sm"
                : "bg-violet-50/90 dark:bg-violet-950/45 border-violet-200 dark:border-violet-800/80 text-violet-900 dark:text-violet-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <div className="truncate">
                <span className={`text-[10px] font-bold uppercase tracking-wider truncate block ${isDistinct ? "text-violet-50" : ""}`} title="عمولة المندوب">عمولة المندوب</span>
                <span className={`text-[8.5px] block truncate leading-none ${isDistinct ? "text-violet-200" : "text-violet-600/80 dark:text-violet-300/80"}`}>المناديب: {visibleStats.visibleRepsCount}</span>
              </div>
              <HelpCircle className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-violet-100" : "text-violet-600 dark:text-violet-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-violet-950 dark:text-violet-100"}`} title={formatCurrency(visibleStats.repCommissionTotal)}>
              {formatCurrency(visibleStats.repCommissionTotal)}
            </p>
          </div>
        );

      case "afterCommission":
        return (
          <div
            key="afterCommission"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-sky-600 to-blue-700 border-sky-500/70 text-white shadow-sm"
                : "bg-sky-50/90 dark:bg-sky-950/45 border-sky-200 dark:border-sky-800/80 text-sky-900 dark:text-sky-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-sky-50" : ""}`} title="بعد خصم العمولة">بعد خصم العمولة</span>
              <Coins className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-sky-100" : "text-sky-600 dark:text-sky-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-sky-950 dark:text-sky-100"}`} title={formatCurrency(visibleStats.afterCommissionTotal)}>
              {formatCurrency(visibleStats.afterCommissionTotal)}
            </p>
          </div>
        );

      case "tawreed":
        return (
          <div
            key="tawreed"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-amber-600 to-orange-700 border-amber-500/70 text-white shadow-sm"
                : "bg-amber-50/90 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-amber-50" : ""}`} title="التوريد">التوريد</span>
              <ArrowDownToLine className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-amber-100" : "text-amber-600 dark:text-amber-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-amber-950 dark:text-amber-100"}`} title={formatCurrency(visibleStats.tawreedTotal)}>
              {formatCurrency(visibleStats.tawreedTotal)}
            </p>
          </div>
        );

      case "amountCol":
        return (
          <div
            key="amountCol"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-slate-700 to-slate-900 border-slate-600/80 text-white shadow-sm"
                : "bg-blue-50/90 dark:bg-blue-950/45 border-blue-200 dark:border-blue-800/80 text-blue-900 dark:text-blue-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-slate-100" : ""}`} title="المبلغ">المبلغ</span>
              <Banknote className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-slate-200" : "text-blue-600 dark:text-blue-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-blue-950 dark:text-blue-100"}`} title={formatCurrency(visibleStats.amountColTotal)}>
              {formatCurrency(visibleStats.amountColTotal)}
            </p>
          </div>
        );

      case "shippingTotal":
        return (
          <div
            key="shippingTotal"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-cyan-600 to-teal-700 border-cyan-500/70 text-white shadow-sm"
                : "bg-teal-50/90 dark:bg-teal-950/45 border-teal-200 dark:border-teal-800/80 text-teal-900 dark:text-teal-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-cyan-50" : ""}`} title="الشحن">الشحن</span>
              <Truck className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-cyan-100" : "text-teal-600 dark:text-teal-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-teal-950 dark:text-teal-100"}`} title={formatCurrency(visibleStats.shippingColTotal)}>
              {formatCurrency(visibleStats.shippingColTotal)}
            </p>
          </div>
        );

      case "net":
        return (
          <div
            key="net"
            className={`${staticCardClass} ${
              isDistinct
                ? "bg-gradient-to-br from-indigo-600 to-violet-800 border-indigo-500/70 text-white shadow-sm"
                : "bg-indigo-50/90 dark:bg-indigo-950/45 border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-200"
            }`}
          >
            <div className="flex justify-between items-start gap-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDistinct ? "text-indigo-50" : ""}`} title="الصافي">الصافي</span>
              <Scale className={`w-4 h-4 shrink-0 opacity-90 ${isDistinct ? "text-indigo-100" : "text-indigo-600 dark:text-indigo-400"}`} />
            </div>
            <p className={`text-[13px] font-black tracking-tight leading-none tabular-nums ${isDistinct ? "text-white" : "text-indigo-950 dark:text-indigo-100"}`} title={formatCurrency(visibleStats.netColTotal)}>
              {formatCurrency(visibleStats.netColTotal)}
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  if (isAuthChecking) {
    return (
      <div
        className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center gap-3"
        dir="rtl"
      >
        <LightShippingLogo />
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
          <span>جاري التحقق من الجلسة...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        onLoginSuccess={handleLoginSuccess}
        externalError={authError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col transition-colors duration-200">
      
      {/* Sticky Top Header + Daily Filter Bar */}
      <div className="sticky top-0 z-40">
        {!isOnline && (
          <div
            role="alert"
            className="bg-rose-600 text-white text-xs font-extrabold px-4 py-1.5 flex items-center justify-center gap-2 shadow-sm"
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>لا يوجد اتصال بالإنترنت — قد لا يتم حفظ التعديلات حتى يعود الاتصال</span>
          </div>
        )}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <LightShippingLogo />
          <nav
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shrink-0"
            aria-label="التنقل الرئيسي"
          >
            <button
              type="button"
              onClick={() => setActivePage("shipments")}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activePage === "shipments"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
              }`}
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>تسكين الشحنات</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePage("history")}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activePage === "history"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
              }`}
            >
              <History className="w-3.5 h-3.5 shrink-0" />
              <span>سجل التغييرات</span>
              {history.length > 0 && (
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center font-mono tabular-nums ${
                    activePage === "history"
                      ? "bg-white/25 text-white"
                      : "bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300"
                  }`}
                >
                  {history.length > 99 ? "99+" : history.length.toLocaleString("en-US")}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActivePage("accounts")}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activePage === "accounts"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>إدارة الحسابات</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePage("senders")}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activePage === "senders"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700"
              }`}
            >
              <Banknote className="w-3.5 h-3.5 shrink-0" />
              <span>الأسعار والعمولات</span>
            </button>
          </nav>
        </div>

        {/* Global Action Tools */}
        <div className="flex items-center gap-2 shrink-0">
          {/* AI Assistant Trigger Button */}
          <button
            type="button"
            onClick={() => setIsAiModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="المساعد الذكي — اسأل عن أي شيء"
            aria-label="فتح المساعد الذكي"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">المساعد الذكي</span>
          </button>

          {/* Internet Connection Status Indicator */}
          <div
            role="status"
            aria-live="polite"
            title={isOnline ? "الجهاز متصل بالإنترنت" : "الجهاز غير متصل بالإنترنت"}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-extrabold whitespace-nowrap select-none transition-colors ${
              isOnline
                ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300"
                : "bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 animate-pulse"
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">{isOnline ? "متصل" : "غير متصل"}</span>
          </div>

          {/* Authenticated Account Owner Name (shown across all pages, name only) */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs"
            title={authUser ? `${authUser.username} (${authUser.role})` : ""}
          >
            <User className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="font-extrabold text-slate-800 dark:text-slate-100 truncate max-w-[140px]">
              {employeeName}
            </span>
          </div>

          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="تبديل المظهر"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={handleLogout}
            className="p-2 rounded-lg border border-rose-200/60 dark:border-rose-900/40 bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
        </header>

        {/* Unified Single Header Row: active/archived, daily picker, search, clear filters, and tools */}
        {activePage === "shipments" && (
          <div className="px-4 py-1.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200/60 dark:border-slate-800/60">
            <DailyFilterBar
              mode={dailyMode}
              summaries={dailySummaries}
              selectedDailies={selectedDailies}
              isLoadingSummaries={isSummariesLoading}
              onModeChange={handleDailyModeChange}
              onApplyDailies={handleApplyDailies}
              middle={
                <>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={isDataLoading || isSummariesLoading}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                    title="تحديث الشحنات وقائمة اليوميات من قاعدة البيانات"
                    aria-label="تحديث"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        isDataLoading || isSummariesLoading ? "animate-spin text-blue-600" : ""
                      }`}
                    />
                  </button>

                  <div className="relative flex-1 min-w-[130px]">
                    <input
                      type="text"
                      placeholder="🔍 ابدأ البحث الفوري اللحظي..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full pr-8 pl-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-medium"
                    />
                    <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </>
              }
              actions={
                <>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className={`px-2.5 py-1.5 text-[11.5px] font-bold border rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${
                      isFilterActive
                        ? "border-rose-400 text-rose-700 bg-rose-100 hover:bg-rose-200 animate-flash-rose dark:bg-rose-950/55 dark:text-rose-250 dark:border-rose-800"
                        : "border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 dark:border-rose-950/30 dark:bg-rose-950/20 dark:text-rose-400"
                    }`}
                    title="مسح كافة شروط البحث والتصفية المطبقة"
                  >
                    مسح الفلاتر ({activeFiltersCount})
                  </button>

                  <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" />

                  <button
                    type="button"
                    onClick={() => setIsStatCardsModalOpen(true)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    title="خيارات ترتيب وعرض كروت الإحصائيات"
                    aria-label="خيارات ترتيب وعرض كروت الإحصائيات"
                  >
                    <BarChart3 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsChartsModalOpen(true)}
                    disabled={invoices.length === 0}
                    className="p-1.5 rounded-lg border border-blue-200/60 dark:border-blue-900/40 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 hover:bg-blue-100 disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
                    title="لوحة التحليلات"
                    aria-label="لوحة التحليلات"
                  >
                    <BarChart3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleStatsExpanded}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    title={isStatsExpanded ? "طي إحصائيات الحالات والماليات" : "عرض إحصائيات الحالات والماليات"}
                    aria-label={isStatsExpanded ? "طي إحصائيات الحالات والماليات" : "عرض إحصائيات الحالات والماليات"}
                  >
                    {isStatsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </>
              }
            />
          </div>
        )}
      </div>

      {activePage === "accounts" && authUser ? (
        <Suspense fallback={<div className="flex-1 flex items-center justify-center p-10 text-xs font-bold text-slate-500">جاري تحميل الحسابات...</div>}>
          <AccountsPage currentUser={authUser} onShowToast={showToast} />
        </Suspense>
      ) : activePage === "senders" ? (
        <Suspense fallback={<div className="flex-1 flex items-center justify-center p-10 text-xs font-bold text-slate-500">جاري تحميل الأسعار والعمولات...</div>}>
          <SenderShippingPage
            invoices={invoices}
            rates={senderShippingRates}
            options={senderShippingOptions}
            onUpdateRates={handleUpdateSenderShippingRates}
            onUpdateOptions={handleUpdateSenderShippingOptions}
            repRates={repCommissionRates}
            repOptions={repCommissionOptions}
            onUpdateRepRates={handleUpdateRepCommissionRates}
            onUpdateRepOptions={handleUpdateRepCommissionOptions}
            onApplyRateUpdatesToActive={handleApplyRateUpdatesToLoadedInvoices}
            onShowToast={showToast}
          />
        </Suspense>
      ) : activePage === "history" ? (
        <Suspense fallback={<div className="flex-1 flex items-center justify-center p-10 text-xs font-bold text-slate-500">جاري تحميل سجل التغييرات...</div>}>
          <HistoryPage
            history={history}
            availableDailies={historyAvailableDailies}
            invoiceMetaById={historyInvoiceMetaById}
            canDelete={canDeleteShipments}
            onRevertEntry={revertHistoryEntry}
            onRevertEntries={revertHistoryEntries}
            onDeleteEntries={(entryIds) => {
              if (!canDeleteShipments) {
                showToast("المدير فقط يمكنه حذف سجل التغييرات.");
                return;
              }
              const idSet = new Set(entryIds);
              setHistory((prev) => prev.filter((item) => !idSet.has(item.entryId)));
              showToast(
                `تم حذف ${entryIds.length.toLocaleString("en-US")} سجل من سجل التغييرات`
              );
            }}
          />
        </Suspense>
      ) : (
      <>
      {/* Main Stats KPIs Panel (Core 8 cards always pinned; delivery & financial frame collapsible) */}
      {(() => {
        const generalCards = statCardsConfig.filter(
          (c) => c.visible && !FRAME_STAT_KEYS.includes(c.key)
        );
        const visibleKeySet = new Set(
          statCardsConfig.filter((c) => c.visible).map((c) => c.key)
        );
        const statusCards = DELIVERY_STATUS_KEYS
          .filter((key) => visibleKeySet.has(key))
          .map((key) => INITIAL_STAT_CARDS.find((c) => c.key === key)!)
          .filter(Boolean);
        const financialCards = FINANCIAL_CARD_KEYS
          .filter((key) => visibleKeySet.has(key))
          .map((key) => INITIAL_STAT_CARDS.find((c) => c.key === key)!)
          .filter(Boolean);

        if (generalCards.length === 0 && (!isStatsExpanded || (statusCards.length === 0 && financialCards.length === 0))) {
          return null;
        }

        return (
          <section className="px-4 pt-1.5 flex flex-col gap-1.5 text-slate-900 dark:text-slate-100">
            {/* Pinned Core Stats Group */}
            {generalCards.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                {generalCards.map((card) => renderCardByConfig(card))}
              </div>
            )}

            {/* Collapsible Delivery & Financial Stats Group */}
            {isStatsExpanded && (statusCards.length > 0 || financialCards.length > 0) && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-2 bg-white/50 dark:bg-slate-900/30 shadow-sm flex flex-col gap-1.5 animate-fade-in">
                {statusCards.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                    {statusCards.map((card) => renderCardByConfig(card))}
                  </div>
                )}
                {financialCards.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
                    {financialCards.map((card) => renderCardByConfig(card))}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })()}

      {/* Top Mouse Drag-Resize Handle (drag up to expand table upward, double-click to reset) */}
      <div className="px-4 pt-1 shrink-0">
        <div
          role="separator"
          aria-orientation="horizontal"
          onMouseDown={startWorkspaceResize("top")}
          onDoubleClick={resetWorkspaceHeight}
          title="اسحب لأعلى لتوسيع جدول الشحنات والفلاتر للأعلى أو لأسفل للتصغير • نقرتين لإعادة الضبط"
          className={`group h-2.5 w-full rounded-full flex items-center justify-center cursor-ns-resize select-none transition-colors ${
            isResizingWorkspace
              ? "bg-blue-500/20"
              : "hover:bg-blue-500/15"
          }`}
        >
          <span
            className={`w-16 h-1 rounded-full transition-colors ${
              isResizingWorkspace
                ? "bg-blue-600 dark:bg-blue-400"
                : "bg-slate-300 dark:bg-slate-700 group-hover:bg-blue-500 dark:group-hover:bg-blue-400"
            }`}
          />
        </div>
      </div>

      {/* Main Core Operations Area */}
      <main
        ref={mainWorkspaceRef}
        className="px-4 py-1 flex items-stretch gap-3 overflow-hidden shrink-0"
        style={{
          height: workspaceHeight !== null ? `${workspaceHeight}px` : "calc(100vh - 220px)",
          minHeight: "320px",
        }}
      >
        
        {/* Dynamic Filter Sidebar (parallel height to shipments table with internal scrollbar) */}
        <aside 
          className={`relative z-30 h-full min-h-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden transition-all duration-100 ${
            sidebarCollapsed ? "w-0 p-0 overflow-hidden opacity-0 border-none" : "w-80 shrink-0"
          }`}
        >
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between relative shrink-0">
            <h3 className="text-sm font-extrabold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-1.5 min-w-0">
              <Activity className="w-4 h-4 text-blue-500 shrink-0" />
              <span className="truncate">تصفية سريعة</span>
              
              {/* Gear Settings Button */}
              <div className="relative flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSidebarConfigOpen(!isSidebarConfigOpen)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 transition-all cursor-pointer flex items-center justify-center"
                  title="تخصيص الفلاتر الجانبية"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>

                {invoices.length > 0 && (
                  <span 
                    className="px-2 py-0.5 text-xs font-extrabold bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/65 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 rounded-lg shadow-sm select-none inline-flex items-center justify-center min-w-[32px] h-6 font-mono"
                    title={`عدد القيم المتاحة في تصفية (${sidebarTabsConfig.find(t => t.key === sidebarTab)?.label || "الفلاتر الجانبية"}): ${sidebarTabItemsCount}`}
                  >
                    <span>{sidebarTabItemsCount}</span>
                  </span>
                )}

                {sidebarSelectedFiltersCount > 0 && (
                  <span 
                    className="px-1.5 py-0.5 text-[9px] font-black bg-blue-500 text-white rounded-md shadow-sm select-none inline-flex items-center justify-center min-w-[18px] h-4.5"
                    title={`عدد الفلاتر الجانبية المفعلة: ${sidebarSelectedFiltersCount}`}
                  >
                    {sidebarSelectedFiltersCount}
                  </span>
                )}

              </div>
            </h3>
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Action buttons moved to the fixed bar above the invoice count to free vertical space for sidebar filters */}

          {/* Sidebar Tab Selectors */}
          {sidebarTabsConfig.filter(t => t.visible).length === 0 ? (
            <div className="p-3 text-center text-slate-400 text-[11px] border-b border-slate-200 dark:border-slate-805 font-bold bg-slate-50/50 dark:bg-slate-950/20">
              يرجى تفعيل تصنيفات في قائمة الترس ⚙️
            </div>
          ) : (() => {
            const visibleTabs = sidebarTabsConfig.filter((t) => t.visible);
            return (
              <div className="p-2.5 bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0">
                <div className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 px-0.5 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>أسماء الفلاتر الجانبية:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {visibleTabs.map((tab) => {
                    const count = sidebarTabCounts[tab.key] || 0;
                    const isActive = sidebarTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        onClick={() => { setSidebarTab(tab.key); setSidebarSearch(""); }}
                        className={`py-1.5 px-2.5 text-[12.5px] font-extrabold rounded-xl border text-center cursor-pointer flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                          isActive
                            ? "bg-blue-600 dark:bg-blue-600 text-white border-blue-600 dark:border-blue-500 shadow-sm"
                            : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/60 dark:hover:bg-slate-800"
                        }`}
                        title={`${tab.label} (${count})`}
                      >
                        <span>{tab.label}</span>
                        {invoices.length > 0 && (
                          <span
                            className={`text-[10.5px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${
                              isActive
                                ? "bg-blue-700/80 text-blue-50"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Sidebar Search In-List */}
          <div className="p-3 border-b border-slate-100 dark:border-slate-850 shrink-0">
            <div className="relative">
              <input
                type="text"
                placeholder={`ابحث في قائمة ${sidebarTabsConfig.find(t => t.key === sidebarTab)?.label || "البنود"}...`}
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                className="w-full pl-3 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {/* Dynamic Sidebar Items (scrollable list parallel to shipments table) */}
          <div className="sidebar-filters-scroll flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
            {sidebarDataList.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">لا يوجد بنود مطابقة</div>
            ) : (
              sidebarDataList.map((item) => {
                const isAllButton = item.name === "الكل";
                const isTabFiltered = sidebarTab === "sender"
                  ? selectedSenderFilters.length > 0
                  : sidebarTab === "rep"
                    ? selectedRepFilters.length > 0
                    : sidebarTab === "status"
                      ? selectedStatusFilters.length > 0
                      : colFilters[sidebarTab] !== undefined;

                const isActive = isAllButton
                  ? !isTabFiltered
                  : sidebarTab === "sender" 
                    ? selectedSenderFilters.includes(item.name)
                    : sidebarTab === "rep" 
                      ? selectedRepFilters.includes(item.name)
                      : sidebarTab === "status"
                        ? selectedStatusFilters.includes(item.name)
                        : (colFilters[sidebarTab] || []).includes(item.name);

                const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
                  if (isAllButton) {
                    if (sidebarTab === "sender") {
                      setSelectedSenderFilters([]);
                    } else if (sidebarTab === "rep") {
                      setSelectedRepFilters([]);
                    } else if (sidebarTab === "status") {
                      setSelectedStatusFilters([]);
                    } else {
                      setColFilters((prev) => {
                        const copy = { ...prev };
                        delete copy[sidebarTab];
                        return copy;
                      });
                    }
                    setCurrentPage(1);
                    return;
                  }

                  const isCtrl = e.ctrlKey || e.metaKey;
                  if (sidebarTab === "sender") {
                    setSelectedSenderFilters((prev) => {
                      if (isCtrl) {
                        return prev.includes(item.name) ? prev.filter(x => x !== item.name) : [...prev, item.name];
                      } else {
                        if (prev.length === 1 && prev.includes(item.name)) {
                          return [];
                        }
                        return [item.name];
                      }
                    });
                  } else if (sidebarTab === "rep") {
                    setSelectedRepFilters((prev) => {
                      if (isCtrl) {
                        return prev.includes(item.name) ? prev.filter(x => x !== item.name) : [...prev, item.name];
                      } else {
                        if (prev.length === 1 && prev.includes(item.name)) {
                          return [];
                        }
                        return [item.name];
                      }
                    });
                  } else if (sidebarTab === "status") {
                    setSelectedStatusFilters((prev) => {
                      if (isCtrl) {
                        return prev.includes(item.name) ? prev.filter(x => x !== item.name) : [...prev, item.name];
                      } else {
                        if (prev.length === 1 && prev.includes(item.name)) {
                          return [];
                        }
                        return [item.name];
                      }
                    });
                  } else {
                    if (isCtrl) {
                      toggleColumnValueFilter(sidebarTab, item.name);
                    } else {
                      setColFilters((prev) => {
                        const prevCol = prev[sidebarTab] || [];
                        if (prevCol.length === 1 && prevCol.includes(item.name)) {
                          const copy = { ...prev };
                          delete copy[sidebarTab];
                          return copy;
                        }
                        return { ...prev, [sidebarTab]: [item.name] };
                      });
                    }
                  }
                  setCurrentPage(1);
                };

                return (
                  <button
                    key={item.name}
                    onClick={handleToggle}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-[12.5px] font-bold rounded-xl transition-all cursor-pointer ${
                      isActive 
                        ? "bg-blue-600 dark:bg-blue-700 text-white border-r-4 border-blue-900 dark:border-blue-300 shadow-md scale-[1.01]" 
                        : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-transparent"
                    }`}
                    title={item.name}
                  >
                    <span className="text-right leading-snug break-words min-w-0 flex-1">{item.name}</span>
                    <span className={`px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums rounded-md transition-all shrink-0 ${
                      isActive
                        ? "bg-blue-800/80 text-blue-50"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}>
                      {item.count}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Central Data Workspace Grid */}
        <div className="flex-1 h-full min-h-0 flex flex-col min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          
          {/* Hidden file input (always mounted) */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleExcelImport(file);
              e.target.value = "";
            }}
            className="hidden"
            accept={EXCEL_ACCEPT_ATTRIBUTE}
          />

          {/* Fixed Quick Actions Bar above invoice count (always visible whether sidebar is open or collapsed) */}
          <div className="relative z-30 shrink-0 px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 bg-slate-50/60 dark:bg-slate-900/60">
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white border border-blue-500 dark:border-blue-400 rounded-lg transition-all flex items-center gap-1.5 text-xs font-extrabold cursor-pointer shrink-0 animate-filter-blink"
                title="إظهار التصفية السريعة الجانبية"
              >
                <Filter className="w-3.5 h-3.5 shrink-0" />
                <span>التصفية</span>
                {sidebarSelectedFiltersCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-black bg-white text-blue-700 rounded-md leading-none font-mono">
                    {sidebarSelectedFiltersCount}
                  </span>
                )}
                <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsAddDataModalOpen(true)}
              className="px-2.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
              title="إضافة شحنات باللصق أو من ملف إكسل"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة</span>
            </button>

            {invoices.length > 0 && (
              <>
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
                    className="px-2.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm flex items-center gap-1 transition-all cursor-pointer"
                    title="تصدير الشحنات"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تصدير</span>
                    <ChevronDown className="w-3 h-3 opacity-80" />
                  </button>

                  {isExportDropdownOpen && (
                    <div className="absolute right-0 mt-2 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 flex flex-col gap-1 w-48 text-right">
                      <button
                        type="button"
                        onClick={saveWorkToDevice}
                        className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>تصدير الشحنات الظاهرة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportDividedFiles("rep")}
                        className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>تصدير للمناديب (الظاهر)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportDividedFiles("sender")}
                        className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer"
                      >
                        <Tag className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>تصدير للراسل (الظاهر)</span>
                      </button>
                      <div className="h-px bg-slate-100 dark:bg-slate-800 my-0.5" />
                      <button
                        type="button"
                        onClick={exportVisiblePdf}
                        className="w-full text-right px-3 py-2 text-xs font-semibold text-slate-705 dark:text-slate-205 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg flex items-center gap-2 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>تصدير PDF (الظاهر)</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={triggerLabelsPrint}
                  className="px-2.5 py-1.5 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-lg shadow-sm flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                  title="طباعة بوليصات الفواتير المحددة للتوصيل"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsBulkActionChooserOpen(true)}
                  className="px-2.5 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                  title="الاختيار بين مسح QR أو التحديث الجماعي للشحنات"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تحديث جماعي</span>
                </button>
              </>
            )}

            <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" />

            {/* أدوات تلوين الخلية والخط وتنسيق الأعمدة بجوار زر التحديث الجماعي */}
            <div ref={toolbarColorPickerRef} className="flex items-center gap-1.5 shrink-0">
              {/* لون تعبئة الخلية */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setOpenColorPicker(null);
                    setOpenToolbarColorPicker(openToolbarColorPicker === "bg" ? null : "bg");
                  }}
                  className={`relative px-2 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs ${
                    openToolbarColorPicker === "bg"
                      ? "bg-amber-500 border-amber-600 text-white ring-2 ring-amber-400/40 dark:bg-amber-500 dark:border-amber-400"
                      : "bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100 hover:border-amber-400 dark:bg-amber-950/50 dark:border-amber-700/80 dark:text-amber-300 dark:hover:bg-amber-900/60"
                  }`}
                  title="تغيير لون تعبئة الصف/الخلايا المحددة"
                  aria-label="تغيير لون الخلية"
                >
                  <PaintBucket className="w-4 h-4" />
                  <span
                    className={`hidden md:inline-block w-2.5 h-1 rounded-full ${
                      openToolbarColorPicker === "bg" ? "bg-white/90" : "bg-amber-500 dark:bg-amber-400"
                    }`}
                  />
                </button>
                {openToolbarColorPicker === "bg" && (
                  <div className="absolute top-full mt-2 right-0 p-2.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 rounded-xl shadow-xl z-50 w-48">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                        <PaintBucket className="w-3 h-3 text-amber-500" />
                        لون تعبئة الخلية
                      </span>
                      <button
                        type="button"
                        onClick={() => applyStyleToSelectedRows({ bg: null })}
                        className="text-[10px] text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                        title="إزالة اللون"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 mb-2">
                      {fillSwatches.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => applyStyleToSelectedRows({ bg: hex })}
                          className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform cursor-pointer"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                    <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer pt-1.5 border-t border-slate-100 dark:border-slate-800">
                      <span>لون مخصص</span>
                      <input
                        type="color"
                        defaultValue="#fef9c3"
                        onChange={(e) => applyStyleToSelectedRows({ bg: e.target.value })}
                        className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* لون الخط */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setOpenColorPicker(null);
                    setOpenToolbarColorPicker(openToolbarColorPicker === "text" ? null : "text");
                  }}
                  className={`relative px-2 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs ${
                    openToolbarColorPicker === "text"
                      ? "bg-sky-600 border-sky-700 text-white ring-2 ring-sky-400/40 dark:bg-sky-500 dark:border-sky-400"
                      : "bg-sky-50 border-sky-300 text-sky-700 hover:bg-sky-100 hover:border-sky-400 dark:bg-sky-950/50 dark:border-sky-700/80 dark:text-sky-300 dark:hover:bg-sky-900/60"
                  }`}
                  title="تغيير لون الخط للصفوف المحددة"
                  aria-label="تغيير لون الخط"
                >
                  <Type className="w-4 h-4" />
                  <span
                    className={`hidden md:inline-block w-2.5 h-1 rounded-full ${
                      openToolbarColorPicker === "text" ? "bg-white/90" : "bg-sky-500 dark:bg-sky-400"
                    }`}
                  />
                </button>
                {openToolbarColorPicker === "text" && (
                  <div className="absolute top-full mt-2 right-0 p-2.5 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800/70 rounded-xl shadow-xl z-50 w-48">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                        <Type className="w-3 h-3 text-sky-500" />
                        لون الخط
                      </span>
                      <button
                        type="button"
                        onClick={() => applyStyleToSelectedRows({ color: null })}
                        className="text-[10px] text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                        title="استعادة لون الخط"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {textSwatches.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => applyStyleToSelectedRows({ color: hex })}
                          className="w-5 h-5 rounded-md border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform cursor-pointer"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                    <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer pt-1.5 border-t border-slate-100 dark:border-slate-800">
                      <span>لون مخصص</span>
                      <input
                        type="color"
                        defaultValue="#dc2626"
                        onChange={(e) => applyStyleToSelectedRows({ color: e.target.value })}
                        className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* تنسيق الأعمدة */}
              <button
                type="button"
                onClick={() => setIsColumnsModalOpen(true)}
                className="px-2 py-1.5 rounded-lg border border-teal-300 dark:border-teal-700/80 bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 hover:border-teal-400 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 transition-all cursor-pointer flex items-center justify-center shadow-xs"
                title="تنسيق وترتيب الأعمدة"
                aria-label="تنسيق الأعمدة"
              >
                <Columns className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Custom Filtering Badges */}
          {(selectedSenderFilters.length > 0 || selectedRepFilters.length > 0 || selectedStatusFilters.length > 0 || Object.keys(colFilters).length > 0 || sortConfig !== null || bgColorFilter !== null || textColorFilter !== null || activeStatTab !== "all") && (
            <div className="px-4 py-1.5 border-b border-slate-100 dark:border-slate-850 flex flex-wrap gap-1.5 items-center bg-slate-50/20 text-xs">
              <span className="font-bold text-slate-500">الفلاتر المطبقة:</span>

              {sortConfig !== null && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 font-bold flex items-center gap-1">
                  ترتيب {colConfigs.find(c => c.key === sortConfig.colKey)?.label || sortConfig.colKey}: {sortConfig.direction === "asc" ? "تصاعدي" : "تنازلي"}
                  <button onClick={() => setSortConfig(null)} className="hover:text-red-500 cursor-pointer" aria-label="الغاء الترتيب">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {bgColorFilter !== null && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1.5">
                  لون الخلية:
                  {bgColorFilter === "__none__" ? (
                    <span>بدون لون</span>
                  ) : (
                    <span
                      className="w-3 h-3 rounded-sm border border-slate-400/70 inline-block"
                      style={{ backgroundColor: bgColorFilter }}
                    />
                  )}
                  <button onClick={() => setBgColorFilter(null)} className="hover:text-red-500 cursor-pointer" aria-label="مسح فلتر لون الخلية">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {textColorFilter !== null && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1.5">
                  لون الخط:
                  {textColorFilter === "__none__" ? (
                    <span>تلقائي</span>
                  ) : (
                    <span
                      className="w-4 h-4 rounded-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-[10px] font-black"
                      style={{ color: textColorFilter }}
                    >
                      أ
                    </span>
                  )}
                  <button onClick={() => setTextColorFilter(null)} className="hover:text-red-500 cursor-pointer" aria-label="مسح فلتر لون الخط">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              
              {activeStatTab !== "all" && (
                <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1">
                  الحالة: {INITIAL_STAT_CARDS.find(c => c.key === activeStatTab)?.label || activeStatTab}
                  <button onClick={() => setActiveStatTab("all")} className="hover:text-red-500">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedSenderFilters.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 font-bold flex items-center gap-1">
                  الراسل: {s}
                  <button onClick={() => setSelectedSenderFilters(prev => prev.filter(x => x !== s))} className="hover:text-red-500">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {selectedRepFilters.map((r) => (
                <span key={r} className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1">
                  المندوب: {r}
                  <button onClick={() => setSelectedRepFilters(prev => prev.filter(x => x !== r))} className="hover:text-red-500">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {selectedStatusFilters.map((st) => (
                <span key={st} className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1">
                  الحالة: {st}
                  <button onClick={() => setSelectedStatusFilters(prev => prev.filter(x => x !== st))} className="hover:text-red-500">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {(Object.entries(colFilters) as [string, string[]][]).map(([colKey, vals]) =>
                vals.length === 0 ? (
                  <span key={colKey + "_none"} className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1">
                    عمود {colConfigs.find(c => c.key === colKey)?.label}: لا شيء (0)
                    <button
                      onClick={() =>
                        setColFilters((prev) => {
                          const copy = { ...prev };
                          delete copy[colKey];
                          return copy;
                        })
                      }
                      className="hover:text-red-500 cursor-pointer"
                      aria-label="إظهار الكل"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ) : (
                  vals.map((v) => (
                    <span key={colKey + v} className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1">
                      عمود {colConfigs.find(c => c.key === colKey)?.label}: {v}
                      <button onClick={() => toggleColumnValueFilter(colKey, v)} className="hover:text-red-500 cursor-pointer">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )
              )}
            </div>
          )}

          {/* Loading / Error / Empty States from Supabase */}
          {isDataLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center gap-3">
              <RefreshCw className="w-9 h-9 text-blue-600 animate-spin" />
              <h3 className="text-base font-extrabold text-slate-800 dark:text-white">
                جاري تحميل الشحنات من قاعدة البيانات...
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedDailies.length === 1
                  ? `يومية: ${selectedDailies[0]} (${dailyMode === "archived" ? "مؤرشفة" : "نشطة"})`
                  : `${selectedDailies.length} يوميات مختارة (${dailyMode === "archived" ? "مؤرشفة" : "نشطة"})`}
              </p>
            </div>
          ) : dataError ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div className="space-y-1 max-w-md">
                <h3 className="text-base font-extrabold text-slate-800 dark:text-white">
                  تعذر تحميل البيانات
                </h3>
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400 leading-relaxed">
                  {dataError}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                className="px-5 py-2.5 text-xs font-extrabold bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          ) : invoices.length === 0 ? (
            <div 
              ref={dragRef}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex-1 flex flex-col items-center justify-center p-10 text-center transition-all ${
                isDragging ? "bg-blue-50/70 border-2 border-dashed border-blue-500 scale-[0.98]" : ""
              }`}
            >
              <div className="max-w-md space-y-6">
                <div className="mx-auto w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center ring-8 ring-blue-50/50">
                  <FileSpreadsheet className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-extrabold text-slate-800 dark:text-white">
                    {selectedDailies.length === 0
                      ? dailyMode === "archived"
                        ? "اختر اليومية المؤرشفة من الشريط بالأعلى"
                        : "اختر اليومية من الشريط بالأعلى لعرض الشحنات"
                      : selectedDailies.length === 1
                      ? `لا توجد شحنات ${dailyMode === "archived" ? "مؤرشفة" : "نشطة"} في يومية "${selectedDailies[0]}"`
                      : `لا توجد شحنات ${dailyMode === "archived" ? "مؤرشفة" : "نشطة"} في اليوميات المختارة`}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                    {selectedDailies.length === 0
                      ? "اضغط على زر «اختر اليومية» وحدد يومية أو أكثر ثم اضغط «تطبيق» للتحميل، أو ارفع ملف إكسل جديد."
                      : "يمكنك رفع ملف إكسل جديد مباشرة إلى قاعدة البيانات أو سحب الملف وإفلاته هنا، أو تحديث البيانات."}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    onClick={() => setIsAddDataModalOpen(true)}
                    className="px-6 py-3 text-sm font-bold bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة بيانات / رفع إكسل</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="px-5 py-3 text-sm font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSummariesLoading ? "animate-spin" : ""}`} />
                    <span>تحديث</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            
            /* Powerful Data Grid Table */
            <div className="flex-1 flex flex-col overflow-hidden relative">
              {/* Pagination Header (Moved to Top) */}
              {filteredInvoices.length > 0 && (
              <div className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 bg-slate-50/40 dark:bg-slate-900/40 z-20 shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  {`عرض الفواتير ${Math.min(filteredInvoices.length, (currentPage - 1) * rowsPerPage + 1).toLocaleString("en-US")} - ${Math.min(filteredInvoices.length, currentPage * rowsPerPage).toLocaleString("en-US")} من أصل ${filteredInvoices.length.toLocaleString("en-US")} مطابق`}
                </div>

                {/* Numeric Pagination (always includes first & last page numbers) */}
                {totalPages > 1 && (() => {
                    const windowSize = 5;
                    let startPage = 1;
                    let endPage = totalPages;

                    if (totalPages > windowSize) {
                      if (currentPage <= 3) {
                        startPage = 1;
                        endPage = windowSize;
                      } else if (currentPage >= totalPages - 2) {
                        startPage = totalPages - windowSize + 1;
                        endPage = totalPages;
                      } else {
                        startPage = currentPage - 2;
                        endPage = currentPage + 2;
                      }
                    }

                    const pageNumbers: number[] = [];
                    for (let p = startPage; p <= endPage; p++) {
                      pageNumbers.push(p);
                    }

                    return (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          title="الصفحة السابقة"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>

                        <div className="flex items-center gap-1">
                          {startPage > 1 && (
                            <>
                              <button
                                onClick={() => setCurrentPage(1)}
                                className="min-w-7 h-7 px-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer tabular-nums"
                                title="الصفحة الأولى"
                              >
                                1
                              </button>
                              {startPage > 2 && (
                                <span className="px-0.5 text-xs text-slate-400 select-none">…</span>
                              )}
                            </>
                          )}

                          {pageNumbers.map((pageNum) => (
                            <button
                              key={pageNum}
                              onClick={() => setCurrentPage(pageNum)}
                              className={`min-w-7 h-7 px-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer tabular-nums ${
                                currentPage === pageNum
                                  ? "bg-emerald-600 text-white shadow-sm"
                                  : "border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950"
                              }`}
                            >
                              {pageNum}
                            </button>
                          ))}

                          {endPage < totalPages && (
                            <>
                              {endPage < totalPages - 1 && (
                                <span className="px-0.5 text-xs text-slate-400 select-none">…</span>
                              )}
                              <button
                                onClick={() => setCurrentPage(totalPages)}
                                className="min-w-7 h-7 px-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer tabular-nums"
                                title={`الانتقال إلى آخر صفحة (${totalPages})`}
                              >
                                {totalPages}
                              </button>
                            </>
                          )}
                        </div>

                        <button
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          title="الصفحة التالية"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                })()}
              </div>
              )}
              {/* Top auxiliary scrollbar */}
              <div 
                ref={topScrollRef} 
                className="shipments-top-scroll w-full overflow-x-auto overflow-y-hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 shrink-0"
                style={{ height: "18px", minHeight: "18px" }}
                dir="rtl"
              >
                <div style={{ width: `${tableScrollWidth}px`, height: "1px" }} />
              </div>

              {/* Scrollable table container with enlarged visible internal vertical & horizontal scrollbars */}
              <div 
                ref={tableContainerRef}
                className="shipments-table-scroll flex-1 min-h-0 overflow-auto relative"
                style={{
                  "--col-quick-rep-width": `${quickRepColWidth}px`,
                  ...colConfigs.reduce((acc, col) => {
                    acc[`--col-${col.key}-width`] = `${col.width || 120}px`;
                    return acc;
                  }, {} as Record<string, string>)
                } as React.CSSProperties}
              >
                <table className="w-full text-right border-collapse table-fixed select-none">
                <thead className="sticky top-0 z-10 bg-emerald-600 dark:bg-emerald-700 text-white shadow-[0_2px_6px_rgba(5,150,105,0.22)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
                  <tr>
                    {/* Mass Select checkbox */}
                    <th
                      onClick={toggleSelectAllRows}
                      className="w-14 px-2 py-3 text-center bg-emerald-600 dark:bg-emerald-700 border-b border-emerald-500/60 dark:border-emerald-600/60 cursor-pointer"
                      title="تحديد / إلغاء تحديد جميع الشحنات"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRowIds.size === filteredInvoices.length && filteredInvoices.length > 0}
                        onChange={toggleSelectAllRows}
                        onClick={(e) => e.stopPropagation()}
                        className="w-5 h-5 rounded-md accent-white cursor-pointer align-middle"
                      />
                    </th>

                    {/* Sequential row number column */}
                    <th
                      className="w-12 px-2 py-3 text-center font-bold text-xs text-white bg-emerald-600 dark:bg-emerald-700 border-b border-emerald-500/60 dark:border-emerald-600/60 select-none"
                      title="ترقيم الصفوف"
                    >
                      #
                    </th>

                    {/* Standard mapped Excel Columns & Quick Rep action column */}
                    {colConfigs.map((col) => {
                      if (!col.visible) return null;
                      if (col.key === "quickRep") {
                        return (
                          <th
                            key="quickRep"
                            className="relative px-2 py-1 text-center bg-emerald-600 dark:bg-emerald-700 border-b border-emerald-500/60 dark:border-emerald-600/60"
                            style={{ width: "var(--col-quick-rep-width)" }}
                          >
                            <input
                              type="text"
                              placeholder="تعيين سريع"
                              value={quickRepName}
                              onChange={(e) => setQuickRepName(e.target.value)}
                              className="w-full text-center text-xs font-bold text-slate-800 bg-white/95 dark:bg-slate-900 border border-emerald-300/60 dark:border-emerald-500/40 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/60 placeholder-slate-400 dark:text-white"
                              title="اكتب اسم المندوب هنا لتعيينه سريعاً"
                            />
                            {/* Column resizer strip */}
                            <div
                              onMouseDown={(e) => {
                                e.preventDefault();
                                const startX = e.pageX;
                                const startWidth = quickRepColWidth;
                                let lastWidth = startWidth;
                                const handleMouseMove = (moveEvent: MouseEvent) => {
                                  const diff = startX - moveEvent.pageX;
                                  const newWidth = Math.max(80, startWidth + diff);
                                  lastWidth = newWidth;
                                  if (tableContainerRef.current) {
                                    tableContainerRef.current.style.setProperty("--col-quick-rep-width", `${newWidth}px`);
                                  }
                                };
                                const handleMouseUp = () => {
                                  setQuickRepColWidth(lastWidth);
                                  window.removeEventListener("mousemove", handleMouseMove);
                                  window.removeEventListener("mouseup", handleMouseUp);
                                };
                                window.addEventListener("mousemove", handleMouseMove);
                                window.addEventListener("mouseup", handleMouseUp);
                              }}
                              className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-400 select-none z-10"
                            />
                          </th>
                        );
                      }
                      const isSortedThisCol = sortConfig?.colKey === col.key;
                      const isColFiltered = filteredColumnKeys.has(col.key);
                      const hasFilterApplied =
                        isColFiltered ||
                        bgColorFilter !== null ||
                        textColorFilter !== null;
                      
                      return (
                        <th 
                          key={col.key} 
                          className={`relative px-3 py-3 font-bold text-xs border-b text-right group select-none overflow-visible align-middle transition-colors ${
                            isColFiltered
                              ? "animate-col-filter-flash text-yellow-100 border-yellow-300"
                              : "text-white border-emerald-500/60 dark:border-emerald-600/60"
                          }`}
                          style={{ width: `var(--col-${col.key}-width)` }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate flex items-center gap-1">
                              {col.label}
                              {isSortedThisCol && (
                                sortConfig?.direction === "asc"
                                  ? <ArrowUp className="w-3 h-3 text-yellow-200 shrink-0" />
                                  : <ArrowDown className="w-3 h-3 text-yellow-200 shrink-0" />
                              )}
                            </span>
                            
                            {/* Column checklist filter trigger */}
                            <div className="relative" data-col-filter-container="true">
                              <button
                                type="button"
                                onClick={(e) => {
                                  const isClosing = activeColFilterDropdown === col.key;
                                  setColFilterSearch("");
                                  if (isClosing) {
                                    activeColFilterBtnRef.current = null;
                                    setColFilterPopoverStyle(null);
                                    setActiveColFilterDropdown(null);
                                  } else {
                                    activeColFilterBtnRef.current = e.currentTarget;
                                    setColFilterPopoverStyle(
                                      computeColFilterPopoverPos(e.currentTarget)
                                    );
                                    setActiveColFilterDropdown(col.key);
                                  }
                                }}
                                className={`p-1 rounded hover:bg-emerald-500/60 dark:hover:bg-emerald-600/70 transition-colors cursor-pointer ${
                                  hasFilterApplied ? "text-yellow-300" : "text-white/80 hover:text-white"
                                }`}
                                title="تصفية بقيم محددة والترتيب والألوان"
                              >
                                <Columns className="w-3.5 h-3.5" />
                              </button>

                              {/* Column filter popup rendered in a portal clamped inside the visible table area */}
                              {activeColFilterDropdown === col.key && colFilterPopoverStyle && (() => {
                                const allVals = activeColumnFilterMeta.values;
                                const valCounts = activeColumnFilterMeta.counts;
                                const currentSelection = colFilters[col.key];
                                const isAllSelected =
                                  currentSelection === undefined ||
                                  (allVals.length > 0 &&
                                    allVals.every((v) => currentSelection.includes(v)));
                                const selectedCount =
                                  currentSelection === undefined
                                    ? allVals.length
                                    : allVals.filter((v) => currentSelection.includes(v)).length;
                                const isNoneSelected = selectedCount === 0 && allVals.length > 0;
                                const filteredVals = allVals
                                  .filter((val) =>
                                    val.toLowerCase().includes(colFilterSearch.toLowerCase())
                                  )
                                  .slice(0, 60);
                                const isAscActive =
                                  sortConfig?.colKey === col.key && sortConfig.direction === "asc";
                                const isDescActive =
                                  sortConfig?.colKey === col.key && sortConfig.direction === "desc";

                                return createPortal(
                                  <div
                                    data-col-filter-container="true"
                                    dir="rtl"
                                    style={{
                                      top: `${colFilterPopoverStyle.top}px`,
                                      left: `${colFilterPopoverStyle.left}px`,
                                      width: `${colFilterPopoverStyle.width}px`,
                                      maxHeight: `${colFilterPopoverStyle.maxHeight}px`,
                                    }}
                                    className="fixed overflow-y-auto bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-[95] p-2.5 text-right text-slate-800 dark:text-slate-100 font-sans space-y-2.5"
                                  >
                                    {/* Section 1: Excel-style Sort */}
                                    <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                          تصفية حسب الترتيب
                                        </span>
                                        {isSortedThisCol && (
                                          <button
                                            type="button"
                                            onClick={() => setSortConfig(null)}
                                            className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                                          >
                                            الغاء الترتيب
                                          </button>
                                        )}
                                      </div>
                                      <div className="grid grid-cols-1 gap-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSortConfig(
                                              isAscActive ? null : { colKey: col.key, direction: "asc" }
                                            );
                                            setCurrentPage(1);
                                          }}
                                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                                            isAscActive
                                              ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                                              : "bg-slate-50/70 dark:bg-slate-900 border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200"
                                          }`}
                                        >
                                          <span className="flex items-center gap-1.5">
                                            <ArrowUp className="w-3.5 h-3.5 text-indigo-500" />
                                            <span>تصاعدي (أ → ي / 1 → 9)</span>
                                          </span>
                                          {isAscActive && <Check className="w-3.5 h-3.5" />}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSortConfig(
                                              isDescActive ? null : { colKey: col.key, direction: "desc" }
                                            );
                                            setCurrentPage(1);
                                          }}
                                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                                            isDescActive
                                              ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                                              : "bg-slate-50/70 dark:bg-slate-900 border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200"
                                          }`}
                                        >
                                          <span className="flex items-center gap-1.5">
                                            <ArrowDown className="w-3.5 h-3.5 text-indigo-500" />
                                            <span>تنازلي (ي → أ / 9 → 1)</span>
                                          </span>
                                          {isDescActive && <Check className="w-3.5 h-3.5" />}
                                        </button>
                                      </div>
                                    </div>

                                    {/* Section 2: Filter by Cell Fill & Text Colors (strictly table-used colors) */}
                                    <div className="space-y-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                                      {/* Cell Fill Colors */}
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                            <PaintBucket className="w-3 h-3" />
                                            <span>حسب لون الخلية</span>
                                          </span>
                                          {bgColorFilter !== null && (
                                            <button
                                              type="button"
                                              onClick={() => setBgColorFilter(null)}
                                              className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                                            >
                                              الكل
                                            </button>
                                          )}
                                        </div>
                                        {usedTableColors.bgColors.length === 0 ? (
                                          <p className="text-[10.5px] text-slate-400 dark:text-slate-500 px-1">
                                            لا توجد ألوان تعبئة في الجدول
                                          </p>
                                        ) : (
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            {usedTableColors.bgColors.map((hex) => {
                                              const isSelected = bgColorFilter === hex;
                                              return (
                                                <button
                                                  key={hex}
                                                  type="button"
                                                  onClick={() => {
                                                    setBgColorFilter(isSelected ? null : hex);
                                                    setCurrentPage(1);
                                                  }}
                                                  title={`تصفية بلون التعبئة ${hex}`}
                                                  className={`w-6 h-6 rounded-md border flex items-center justify-center transition-transform cursor-pointer hover:scale-110 ${
                                                    isSelected
                                                      ? "ring-2 ring-blue-500 border-blue-600 scale-105"
                                                      : "border-slate-300 dark:border-slate-600"
                                                  }`}
                                                  style={{ backgroundColor: hex }}
                                                >
                                                  {isSelected && (
                                                    <Check className="w-3 h-3 text-slate-900 drop-shadow-[0_0_2px_rgba(255,255,255,0.9)]" />
                                                  )}
                                                </button>
                                              );
                                            })}
                                            {usedTableColors.hasUncoloredBg && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setBgColorFilter(
                                                    bgColorFilter === "__none__" ? null : "__none__"
                                                  );
                                                  setCurrentPage(1);
                                                }}
                                                className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                                                  bgColorFilter === "__none__"
                                                    ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300"
                                                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                                                }`}
                                              >
                                                بدون لون
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>

                                      {/* Font / Text Colors */}
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                            <Type className="w-3 h-3" />
                                            <span>حسب لون الخط</span>
                                          </span>
                                          {textColorFilter !== null && (
                                            <button
                                              type="button"
                                              onClick={() => setTextColorFilter(null)}
                                              className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                                            >
                                              الكل
                                            </button>
                                          )}
                                        </div>
                                        {usedTableColors.textColors.length === 0 ? (
                                          <p className="text-[10.5px] text-slate-400 dark:text-slate-500 px-1">
                                            لا توجد ألوان خط مخصصة في الجدول
                                          </p>
                                        ) : (
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            {usedTableColors.textColors.map((hex) => {
                                              const isSelected = textColorFilter === hex;
                                              return (
                                                <button
                                                  key={hex}
                                                  type="button"
                                                  onClick={() => {
                                                    setTextColorFilter(isSelected ? null : hex);
                                                    setCurrentPage(1);
                                                  }}
                                                  title={`تصفية بلون الخط ${hex}`}
                                                  className={`w-6 h-6 rounded-md border bg-white dark:bg-slate-900 flex items-center justify-center text-xs font-black transition-transform cursor-pointer hover:scale-110 ${
                                                    isSelected
                                                      ? "ring-2 ring-blue-500 border-blue-600 scale-105"
                                                      : "border-slate-300 dark:border-slate-600"
                                                  }`}
                                                  style={{ color: hex }}
                                                >
                                                  أ
                                                </button>
                                              );
                                            })}
                                            {usedTableColors.hasUncoloredText && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setTextColorFilter(
                                                    textColorFilter === "__none__" ? null : "__none__"
                                                  );
                                                  setCurrentPage(1);
                                                }}
                                                className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                                                  textColorFilter === "__none__"
                                                    ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300"
                                                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                                                }`}
                                              >
                                                تلقائي
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* Section 3: Filter by Values */}
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                          تصفية سريعة بالقيم
                                        </span>
                                        <span className="text-[10.5px] font-mono font-bold text-slate-400 tabular-nums">
                                          {selectedCount}/{allVals.length}
                                        </span>
                                      </div>

                                      <input
                                        type="text"
                                        placeholder="بحث في القيم المتاحة..."
                                        value={colFilterSearch}
                                        onChange={(e) => setColFilterSearch(e.target.value)}
                                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 text-slate-900 dark:text-slate-100"
                                      />

                                    {/* Single toggle button: Select All / Deselect All */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleColumnSelectAllFilter(col.key, allVals)
                                      }
                                      className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 mb-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                                        isAllSelected
                                          ? "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/70 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/60"
                                          : isNoneSelected
                                          ? "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                          : "bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/60"
                                      }`}
                                    >
                                      <span className="flex items-center gap-2">
                                        <span
                                          className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                            isAllSelected
                                              ? "bg-blue-600 border-blue-600 text-white"
                                              : !isNoneSelected
                                              ? "bg-indigo-500 border-indigo-500 text-white"
                                              : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950"
                                          }`}
                                        >
                                          {isAllSelected ? (
                                            <Check className="w-3 h-3" />
                                          ) : !isNoneSelected ? (
                                            <span className="w-2 h-0.5 bg-white rounded-full" />
                                          ) : null}
                                        </span>
                                        <span>تحديد الكل</span>
                                      </span>
                                      <span className="text-[10px] font-semibold opacity-80">
                                        {isAllSelected ? "الغاء الكل" : "تحديد"}
                                      </span>
                                    </button>

                                    <div className="max-h-44 overflow-y-auto space-y-0.5 text-xs">
                                      {filteredVals.length === 0 ? (
                                        <div className="py-4 text-center text-[11px] text-slate-400">
                                          لا توجد قيم مطابقة
                                        </div>
                                      ) : (
                                        filteredVals.map((val) => {
                                          const isChecked =
                                            currentSelection === undefined
                                              ? true
                                              : currentSelection.includes(val);
                                          const itemCount = valCounts[val] ?? 0;
                                          return (
                                            <label
                                              key={val}
                                              className="flex items-center justify-between gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-lg cursor-pointer transition-colors"
                                            >
                                              <span className="flex items-center gap-2 min-w-0">
                                                <input
                                                  type="checkbox"
                                                  checked={isChecked}
                                                  onChange={() =>
                                                    toggleColumnHeaderValueFilter(
                                                      col.key,
                                                      val,
                                                      allVals
                                                    )
                                                  }
                                                  className="rounded accent-blue-600 cursor-pointer shrink-0"
                                                />
                                                <span
                                                  className={`truncate font-medium ${
                                                    itemCount === 0
                                                      ? "text-slate-400 dark:text-slate-500"
                                                      : "text-slate-700 dark:text-slate-200"
                                                  }`}
                                                >
                                                  {val}
                                                </span>
                                              </span>
                                              <span className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                                {itemCount}
                                              </span>
                                            </label>
                                          );
                                        })
                                      )}
                                    </div>
                                    </div>
                                  </div>,
                                  document.body
                                );
                              })()}
                            </div>
                          </div>

                          {/* Column resizer strip */}
                          <div
                            onMouseDown={(e) => {
                              e.preventDefault();
                              const startX = e.pageX;
                              const startWidth = col.width || 120;
                              
                              let lastWidth = startWidth;
                              
                              const handleMouseMove = (moveEvent: MouseEvent) => {
                                const diff = startX - moveEvent.pageX;
                                const newWidth = Math.max(60, startWidth + diff);
                                lastWidth = newWidth;
                                if (tableContainerRef.current) {
                                  tableContainerRef.current.style.setProperty(`--col-${col.key}-width`, `${newWidth}px`);
                                }
                              };
                              
                              const handleMouseUp = () => {
                                setColConfigs((prev) =>
                                  prev.map((c) =>
                                    c.key === col.key
                                      ? { ...c, width: lastWidth }
                                      : c
                                  )
                                );
                                window.removeEventListener("mousemove", handleMouseMove);
                                window.removeEventListener("mouseup", handleMouseUp);
                              };
                              
                              window.addEventListener("mousemove", handleMouseMove);
                              window.addEventListener("mouseup", handleMouseUp);
                            }}
                            className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/40 transition-colors"
                          />
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {paginatedData.map((row, pageRowIdx) => {
                    const rStyle = rowStyles[row._id];
                    return (
                    <tr
                      key={row._id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-900/40 select-none transition-colors duration-100 ${
                        selectedRowIds.has(row._id) ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                      }`}
                    >
                      {/* Checkbox select */}
                      <td
                        onClick={() => toggleSelectRow(row._id)}
                        className="p-2 text-center align-middle w-14 bg-white dark:bg-slate-950 cursor-pointer"
                        style={rStyle?.bg ? { backgroundColor: rStyle.bg } : undefined}
                      >
                        <input
                          type="checkbox"
                          checked={selectedRowIds.has(row._id)}
                          onChange={() => toggleSelectRow(row._id)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-5 h-5 rounded-md accent-blue-600 focus:ring-2 focus:ring-blue-500/40 cursor-pointer align-middle"
                        />
                      </td>

                      {/* Sequential row number */}
                      <td
                        className="px-2 py-2 text-center align-middle w-12 font-mono text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50 tabular-nums"
                        style={rStyle?.bg ? { backgroundColor: rStyle.bg } : undefined}
                      >
                        {(currentPage - 1) * rowsPerPage + pageRowIdx + 1}
                      </td>

                      {/* Values & Quick Rep action column */}
                      {colConfigs.map((col) => {
                        if (!col.visible) return null;
                        if (col.key === "quickRep") {
                          return (
                            <td
                              key="quickRep"
                              className="p-2 text-center align-middle bg-white dark:bg-slate-950"
                              style={{
                                width: "var(--col-quick-rep-width)",
                                ...(rStyle?.bg ? { backgroundColor: rStyle.bg } : {}),
                              }}
                            >
                              <button
                                onClick={() => fastAssignRepToRow(row._id)}
                                className={`px-2.5 py-1 text-[10px] font-bold rounded-lg cursor-pointer truncate inline-block text-center align-middle transition-all ${
                                  quickRepName.trim()
                                    ? "bg-orange-600 hover:bg-orange-500 text-white shadow shadow-orange-500/10 hover:scale-105 active:scale-95"
                                    : "text-slate-450 dark:text-slate-600 bg-transparent cursor-default"
                                }`}
                                style={{ maxWidth: "calc(var(--col-quick-rep-width) - 15px)" }}
                                title={quickRepName.trim() ? `توزيع هذه الفاتورة سريعاً على المندوب: ${quickRepName}` : "برجاء كتابة اسم المندوب في شريط التوزيع السريع أولاً"}
                              >
                                {quickRepName.trim() ? quickRepName : ""}
                              </button>
                            </td>
                          );
                        }
                        const isActiveCell =
                          activeCell?.rowId === row._id && activeCell?.colKey === col.key;
                        const isInFillPreview =
                          fillDrag !== null &&
                          fillDrag.colKey === col.key &&
                          pageRowIdx >= Math.min(fillDrag.sourceRowIndex, fillDrag.currentRowIndex) &&
                          pageRowIdx <= Math.max(fillDrag.sourceRowIndex, fillDrag.currentRowIndex) &&
                          pageRowIdx !== fillDrag.sourceRowIndex;
                        const dupKind = isDuplicateCell(row, col.key);
                        const preserveDupStyle = dupKind !== null;
                        const cStyle = cellStyles[row._id]?.[col.key];
                        const effectiveBg = cStyle?.bg || rStyle?.bg;
                        const effectiveColor = cStyle?.color || rStyle?.color;
                        return (
                          <td
                            key={col.key}
                            data-row-id={row._id}
                            data-col-key={col.key}
                            data-page-row-index={pageRowIdx}
                            onClick={() => setActiveCell({ rowId: row._id, colKey: col.key })}
                            onFocus={() => setActiveCell({ rowId: row._id, colKey: col.key })}
                            onBlur={(e) => {
                              const tdEl = e.currentTarget;
                              const text = Array.from(tdEl.childNodes)
                                .map((n) => n as ChildNode)
                                .filter((n) => !(n instanceof HTMLElement && n.hasAttribute("data-fill-handle")))
                                .map((n) => n.textContent || "")
                                .join("");
                              handleCellBlur(row._id, col.key, text, tdEl);
                            }}
                            contentEditable={true}
                            suppressContentEditableWarning={true}
                            className={`${getCellClassName(row, col.key)} relative ${
                              isActiveCell ? "ring-2 ring-inset ring-blue-500 z-[2]" : ""
                            } ${
                              isInFillPreview
                                ? "outline-2 outline-dashed -outline-offset-2 outline-blue-500 bg-blue-50/70 dark:bg-blue-950/50"
                                : ""
                            }`}
                            style={{
                              width: `var(--col-${col.key}-width)`,
                              ...(!preserveDupStyle && effectiveBg ? { backgroundColor: effectiveBg } : {}),
                              ...(!preserveDupStyle && effectiveColor ? { color: effectiveColor } : {}),
                              ...(preserveDupStyle && effectiveBg
                                ? {
                                    borderRight: `3px solid ${effectiveBg}`,
                                  }
                                : {}),
                            }}
                          >
                            {(row as any)[col.key] || ""}
                            {isActiveCell && (
                              <span
                                data-fill-handle="true"
                                contentEditable={false}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const parentTd = e.currentTarget.parentElement;
                                  const liveText = parentTd
                                    ? Array.from(parentTd.childNodes)
                                        .map((n) => n as ChildNode)
                                        .filter(
                                          (n) =>
                                            !(
                                              n instanceof HTMLElement &&
                                              n.hasAttribute("data-fill-handle")
                                            )
                                        )
                                        .map((n) => n.textContent || "")
                                        .join("")
                                        .trim()
                                    : String((row as any)[col.key] || "");
                                  const nextDrag = {
                                    colKey: col.key,
                                    sourceRowIndex: pageRowIdx,
                                    currentRowIndex: pageRowIdx,
                                    value: liveText,
                                  };
                                  fillDragRef.current = nextDrag;
                                  setFillDrag(nextDrag);
                                }}
                                title="اسحب لأسفل لتكرار نسخ هذه الخلية (أو Ctrl+D)"
                                className={`absolute bottom-0 left-0 w-3.5 h-3.5 bg-blue-600 border-2 border-white dark:border-slate-900 rounded-[3px] cursor-crosshair z-20 hover:scale-125 transition-transform shadow-sm after:content-[''] after:absolute after:-inset-2 ${
                                  fillDrag !== null ? "pointer-events-none" : ""
                                }`}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                  })}
                </tbody>
              </table>

              {/* No data overlay */}
              {filteredInvoices.length === 0 && (
                <div className="text-center py-24 text-slate-400 font-medium">
                  لا توجد نتائج مطابقة لشروط البحث والفلاتر المدخلة.
                </div>
              )}
            </div>
          </div>
          )}

        </div>
      </main>

      {/* Bottom Mouse Drag-Resize Handle (drag down to expand table & sidebar, up to shrink, double-click to reset) */}
      <div className="px-4 pb-3 pt-1 shrink-0">
        <div
          role="separator"
          aria-orientation="horizontal"
          onMouseDown={startWorkspaceResize("bottom")}
          onDoubleClick={resetWorkspaceHeight}
          title="اسحب لأسفل لتوسيع جدول الشحنات والفلاتر أو لأعلى للتصغير • نقرتين لإعادة الضبط"
          className={`group h-4 w-full rounded-xl border flex items-center justify-center gap-2 cursor-ns-resize select-none transition-all ${
            isResizingWorkspace
              ? "bg-blue-500/15 border-blue-400 dark:border-blue-500 shadow-sm"
              : "bg-slate-100/80 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:bg-blue-50 hover:border-blue-300 dark:hover:bg-blue-950/40 dark:hover:border-blue-700"
          }`}
        >
          <GripHorizontal
            className={`w-4 h-4 transition-colors ${
              isResizingWorkspace
                ? "text-blue-600 dark:text-blue-400"
                : "text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400"
            }`}
          />
          <span
            className={`text-[10px] font-bold transition-colors ${
              isResizingWorkspace
                ? "text-blue-700 dark:text-blue-300"
                : "text-slate-500 dark:text-slate-400 group-hover:text-blue-700 dark:group-hover:text-blue-300"
            }`}
          >
            اسحب بالماوس لتوسيع أو تصغير ارتفاع الجدول
            {workspaceHeight !== null ? ` (${Math.round(workspaceHeight)}px)` : ""}
          </span>
        </div>
      </div>
      </>
      )}

      {/* Floating Bottom Action Bar for collective selected items (properly centered) */}
      <AnimatePresence>
        {selectedRowIds.size > 0 && (() => {
          const hasPendingChange =
            bulkRepName.trim() !== "" ||
            bulkStatusName !== "" ||
            (bulkCustomCol !== "" && bulkCustomVal.trim() !== "");
          return (
            <div className="fixed bottom-5 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
              <motion.div
                initial={{ y: 80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 80, opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="pointer-events-auto w-full max-w-6xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-[0_12px_36px_rgba(15,23,42,0.16)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.55)] px-4 py-3 flex flex-col lg:flex-row items-center justify-between gap-3 text-slate-800 dark:text-slate-100"
                dir="rtl"
              >
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="min-w-8 h-8 px-2 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-sm tabular-nums shadow-sm">
                    {selectedRowIds.size}
                  </div>
                  <div className="leading-tight">
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">شحنة محددة</h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      اختر مندوب أو حالة أو عمود وقيمة ثم اضغط تنفيذ
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {/* تعديل المندوب الجماعي (حسابات المندوبين المسجلين في قاعدة البيانات فقط) */}
                  <div className="flex items-center gap-1.5 font-sans">
                    <span className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">المندوب:</span>
                    <RepAccountDropdown
                      value={bulkRepName}
                      onChange={setBulkRepName}
                      repAccounts={dbRepAccounts}
                      isLoading={isLoadingDbRepAccounts}
                      error={dbRepAccountsError}
                      onRefresh={loadDbRepAccounts}
                      canCreateRep={canCreateRepAccount}
                      onOpenCreate={(initialName) =>
                        setCreateRepModalTarget({ target: "main", initialName })
                      }
                      accent="blue"
                    />
                  </div>

                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                  {/* تعديل الحالة الجماعي */}
                  <div className="flex items-center gap-1.5 font-sans">
                    <span className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">الحالة:</span>
                    <StatusDropdown
                      value={bulkStatusName}
                      onChange={setBulkStatusName}
                      accent="blue"
                    />
                  </div>

                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                  {/* اختيار رأس عمود وكتابة قيمة للتحديث الجماعي */}
                  <ColumnValueControl
                    columns={editableColumnOptions}
                    selectedColumn={bulkCustomCol}
                    onColumnChange={setBulkCustomCol}
                    value={bulkCustomVal}
                    onValueChange={setBulkCustomVal}
                    accent="blue"
                  />

                  {/* زر التنفيذ يظهر عند اختيار مندوب أو حالة أو كتابة قيمة لعمود */}
                  <AnimatePresence>
                    {hasPendingChange && (
                      <motion.button
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        transition={{ duration: 0.1 }}
                        type="button"
                        onClick={() =>
                          openBulkConfirmPreview(
                            "main",
                            bulkRepName,
                            bulkStatusName,
                            bulkCustomCol,
                            bulkCustomVal
                          )
                        }
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-lg shadow-sm shadow-emerald-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
                        title="معاينة التعديلات قبل وبعد وتنفيذها"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>تنفيذ</span>
                      </motion.button>
                    )}
                  </AnimatePresence>

                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                  {/* لون تعبئة الخلية */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenColorPicker(openColorPicker === "bg" ? null : "bg")}
                      className={`p-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                        openColorPicker === "bg"
                          ? "bg-amber-50 border-amber-400 text-amber-700 dark:bg-amber-950/50 dark:border-amber-600 dark:text-amber-300"
                          : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                      }`}
                      title="تغيير لون تعبئة الصف/الخلايا المحددة"
                      aria-label="تغيير لون الخلية"
                    >
                      <PaintBucket className="w-3.5 h-3.5" />
                    </button>
                    {openColorPicker === "bg" && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 w-48">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">لون تعبئة الخلية</span>
                          <button
                            type="button"
                            onClick={() => applyStyleToSelectedRows({ bg: null })}
                            className="text-[10px] text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                            title="إزالة اللون"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="grid grid-cols-6 gap-1.5 mb-2">
                          {fillSwatches.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => applyStyleToSelectedRows({ bg: hex })}
                              className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform cursor-pointer"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                        </div>
                        <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer pt-1.5 border-t border-slate-100 dark:border-slate-800">
                          <span>لون مخصص</span>
                          <input
                            type="color"
                            defaultValue="#fef9c3"
                            onChange={(e) => applyStyleToSelectedRows({ bg: e.target.value })}
                            className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* لون الخط */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenColorPicker(openColorPicker === "text" ? null : "text")}
                      className={`p-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                        openColorPicker === "text"
                          ? "bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-950/50 dark:border-blue-600 dark:text-blue-300"
                          : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                      }`}
                      title="تغيير لون الخط للصفوف المحددة"
                      aria-label="تغيير لون الخط"
                    >
                      <Type className="w-3.5 h-3.5" />
                    </button>
                    {openColorPicker === "text" && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 w-48">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">لون الخط</span>
                          <button
                            type="button"
                            onClick={() => applyStyleToSelectedRows({ color: null })}
                            className="text-[10px] text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                            title="استعادة لون الخط"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="grid grid-cols-7 gap-1 mb-2">
                          {textSwatches.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => applyStyleToSelectedRows({ color: hex })}
                              className="w-5 h-5 rounded-md border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform cursor-pointer"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                        </div>
                        <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer pt-1.5 border-t border-slate-100 dark:border-slate-800">
                          <span>لون مخصص</span>
                          <input
                            type="color"
                            defaultValue="#dc2626"
                            onChange={(e) => applyStyleToSelectedRows({ color: e.target.value })}
                            className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                  <button
                    type="button"
                    onClick={triggerLabelsPrint}
                    className="px-2.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold rounded-lg shadow-sm transition-all flex items-center gap-1 font-sans cursor-pointer"
                    title={`طباعة الشحنات المحددة (${selectedRowIds.size})`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة</span>
                  </button>

                  {canDeleteShipments ? (
                    <button
                      type="button"
                      onClick={handleBulkDelete}
                      className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-300 dark:border-rose-800/70 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 font-sans cursor-pointer"
                      title="حذف الشحنات المحددة (يتطلب كلمة المرور)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleBulkHold}
                      className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 dark:text-amber-300 dark:border-amber-800/70 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 font-sans cursor-pointer"
                      title="تحويل الشحنات المحددة إلى حالة معلق مع كتابة السبب"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>معلق</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedRowIds(new Set())}
                    aria-label="الغاء التحديد"
                    title="الغاء التحديد"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Bulk Update / QR Chooser Modal */}
      {isBulkActionChooserOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setIsBulkActionChooserOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="اختيار إجراء التحديث الجماعي أو QR"
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>اختر طريقة التحديث</span>
              </h3>
              <button
                type="button"
                aria-label="إغلاق"
                title="إغلاق"
                onClick={() => setIsBulkActionChooserOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsBulkActionChooserOpen(false);
                  setIsQrModalOpen(true);
                }}
                className="group p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 disabled:opacity-50 disabled:pointer-events-none transition-all flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <QrCode className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-black text-emerald-800 dark:text-emerald-200">QR</div>
                  <div className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-300/80 mt-0.5">
                    مسح الشحنات بالموبايل
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsBulkActionChooserOpen(false);
                  setIsBulkUpdateModalOpen(true);
                }}
                className="group p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/40 transition-all flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <RefreshCw className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-black text-indigo-800 dark:text-indigo-200">تحديث جماعي</div>
                  <div className="text-[11px] font-medium text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                    لصق القيم وتحديث الشحنات
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Bulk Update Modal */}
      {isBulkUpdateModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col h-[85vh]">
            {/* Header */}
            <div
              data-drag-handle="true"
              className="p-4 bg-slate-50 dark:bg-slate-950/40 border-b border-zinc-100 dark:border-slate-800 flex items-center justify-between"
            >
              <div>
                <h3 className="font-extrabold text-sm text-slate-800 dark:text-white flex items-center gap-1.5 font-sans">
                  <RefreshCw className="w-4 h-4 text-indigo-500 shrink-0 animate-spin-slow" />
                  شاشة التحديث الجماعي للشحنات
                </h3>
              </div>
              <button 
                type="button"
                aria-label="إغلاق"
                title="إغلاق"
                onClick={() => {
                  setIsBulkUpdateModalOpen(false);
                  clearBulkUpdateSearch();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Container (Top Controls, Bottom Full-Width Table) */}
            <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-4 h-full">
              {/* Daily Scope Bar (Active/Archived + Multi-Daily Picker + Rep Filter) using existing DailyFilterBar design */}
              <div className="relative z-30 shrink-0 max-w-4xl mx-auto w-full space-y-2">
                <DailyFilterBar
                  mode={bulkDailyMode}
                  summaries={dailySummaries}
                  selectedDailies={bulkSelectedDailies}
                  isLoadingSummaries={isSummariesLoading}
                  onModeChange={(nextMode) => {
                    setBulkDailyMode(nextMode);
                    setBulkRepFilter("");
                    setBulkDailiesError("");
                    if (nextMode === "active" && dailySummaries.active.length > 0) {
                      setBulkSelectedDailies([dailySummaries.active[0].daily]);
                    } else {
                      setBulkSelectedDailies([]);
                    }
                  }}
                  onApplyDailies={(nextDailies) => {
                    const cleaned = Array.from(
                      new Set(nextDailies.map((d) => d.trim()).filter(Boolean))
                    );
                    setBulkSelectedDailies(cleaned);
                  }}
                  middle={
                    <div className="flex items-center gap-2 w-full min-w-[180px]">
                      <div className="relative flex-1 min-w-[170px]">
                        <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                        <select
                          aria-label="تصفية حسب المندوب"
                          value={bulkRepFilter}
                          onChange={(e) => setBulkRepFilter(e.target.value)}
                          disabled={bulkSelectedDailies.length === 0 || isBulkDailiesLoading}
                          className={`w-full appearance-none pr-8 pl-7 py-1.5 text-xs font-extrabold rounded-lg border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/25 disabled:opacity-50 ${
                            bulkRepFilter
                              ? "bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200"
                              : "bg-slate-50 dark:bg-slate-950/60 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                          }`}
                          dir="rtl"
                        >
                          <option value="">
                            كل المناديب ({bulkSourceInvoices.length.toLocaleString("en-US")})
                          </option>
                          {bulkAvailableReps.withoutRepCount > 0 && (
                            <option value="__EMPTY__">
                              بدون مندوب ({bulkAvailableReps.withoutRepCount.toLocaleString("en-US")})
                            </option>
                          )}
                          {bulkAvailableReps.items.map((item) => (
                            <option key={item.name} value={item.name}>
                              {item.name} ({item.count.toLocaleString("en-US")})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute left-2 top-1/2 -translate-y-1/2" />
                      </div>
                      {bulkRepFilter && (
                        <button
                          type="button"
                          onClick={() => setBulkRepFilter("")}
                          className="p-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer shrink-0"
                          title="إعادة إلى كل المناديب"
                          aria-label="إعادة إلى كل المناديب"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  }
                  actions={
                    isBulkDailiesLoading ? (
                      <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>جاري التحميل...</span>
                      </div>
                    ) : undefined
                  }
                />

                {bulkDailiesError && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{bulkDailiesError}</span>
                  </div>
                )}
              </div>

              {/* Top Row: Mode Switcher + Search Area */}
              <div className="bg-slate-50/55 dark:bg-slate-950/20 p-4 border border-slate-150 dark:border-slate-805 rounded-xl shrink-0 max-w-4xl mx-auto w-full">
                {/* Mode Tabs: Shipment Code vs Phone / Alt Phone vs Other Column */}
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setBulkUpdateMode("code");
                      setBulkUpdateSearchField("code");
                    }}
                    className={`flex-1 min-w-[140px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      bulkUpdateMode === "code"
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30"
                    }`}
                  >
                    <Hash className="w-3.5 h-3.5 shrink-0" />
                    <span>حسب كود الشحنة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBulkUpdateMode("phone_any");
                      setTimeout(() => bulkPhoneInputRef.current?.focus(), 20);
                    }}
                    className={`flex-1 min-w-[165px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      bulkUpdateMode === "phone_any"
                        ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-300 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30"
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>حسب الهاتف / هاتف بديل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBulkUpdateMode("other");
                      if (bulkUpdateSearchField === "code") {
                        setBulkUpdateSearchField("customerName");
                      }
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      bulkUpdateMode === "other"
                        ? "bg-slate-800 dark:bg-slate-200 border-slate-800 dark:border-slate-200 text-white dark:text-slate-900 shadow-sm"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400"
                    }`}
                  >
                    <Columns className="w-3.5 h-3.5 shrink-0" />
                    <span>عمود آخر</span>
                  </button>
                </div>

                {/* Mode Content */}
                {bulkUpdateMode === "phone_any" ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Phone className="w-4 h-4 text-emerald-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          ref={bulkPhoneInputRef}
                          type="text"
                          value={bulkPhoneCurrentInput}
                          onChange={(e) => {
                            setBulkPhoneCurrentInput(e.target.value);
                            if (bulkPhoneInputHint) setBulkPhoneInputHint("");
                          }}
                          onPaste={(e) => {
                            const pasted = e.clipboardData.getData("text");
                            if (/[\n,\s\t]/.test(pasted)) {
                              e.preventDefault();
                              if (addBulkPhoneSearchTerms(pasted)) {
                                setBulkPhoneCurrentInput("");
                              }
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              if (bulkPhoneCurrentInput.trim()) {
                                if (addBulkPhoneSearchTerms(bulkPhoneCurrentInput)) {
                                  setBulkPhoneCurrentInput("");
                                }
                              }
                            } else if (
                              e.key === "Backspace" &&
                              !bulkPhoneCurrentInput &&
                              bulkPhoneSearchTerms.length > 0
                            ) {
                              setBulkPhoneSearchTerms((prev) => prev.slice(0, -1));
                            }
                          }}
                          placeholder="اكتب 4 أرقام على الأقل من الهاتف أو البديل ثم Enter..."
                          dir="ltr"
                          className="w-full pr-9 pl-3 py-2.5 text-xs font-mono font-bold bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 border border-emerald-300 dark:border-emerald-700/80 rounded-xl placeholder:text-right placeholder:font-sans placeholder:font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (bulkPhoneCurrentInput.trim()) {
                            if (addBulkPhoneSearchTerms(bulkPhoneCurrentInput)) {
                              setBulkPhoneCurrentInput("");
                            }
                          }
                          bulkPhoneInputRef.current?.focus();
                        }}
                        disabled={bulkPhoneCurrentDigitsCount < MIN_BULK_PHONE_DIGITS}
                        className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-black flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                        title="إضافة الرقم للبحث عن رقم آخر"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة</span>
                      </button>
                    </div>

                    {bulkPhoneInputHint ? (
                      <p className="text-[10.5px] font-bold text-amber-700 dark:text-amber-400">
                        {bulkPhoneInputHint}
                      </p>
                    ) : bulkPhoneCurrentDigitsCount > 0 &&
                      bulkPhoneCurrentDigitsCount < MIN_BULK_PHONE_DIGITS ? (
                      <p className="text-[10.5px] font-bold text-amber-600 dark:text-amber-400">
                        اكتب {MIN_BULK_PHONE_DIGITS - bulkPhoneCurrentDigitsCount} أرقام أخرى لتظهر النتائج فوراً (الحد الأدنى {MIN_BULK_PHONE_DIGITS} أرقام لتسريع البحث).
                      </p>
                    ) : (
                      <p className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                        تظهر النتائج تلقائياً بعد كتابة {MIN_BULK_PHONE_DIGITS} أرقام من الهاتف أو الهاتف البديل. اضغط Enter لإضافة الرقم والبحث عن رقم آخر.
                      </p>
                    )}

                    {bulkPhoneSearchTerms.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                        {bulkPhoneSearchTerms.map((term, idx) => (
                          <span
                            key={`${term}-${idx}`}
                            dir="ltr"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-mono font-bold"
                          >
                            <span>{term}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setBulkPhoneSearchTerms((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              aria-label={`إزالة ${term}`}
                              className="text-emerald-600 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setBulkPhoneSearchTerms([]);
                            setBulkPhoneCurrentInput("");
                            bulkPhoneInputRef.current?.focus();
                          }}
                          className="mr-auto text-[10px] font-black text-rose-600 dark:text-rose-400 hover:underline px-1.5 cursor-pointer"
                        >
                          مسح الكل
                        </button>
                      </div>
                    )}

                    <div className="mt-0.5 flex justify-between text-[10px] text-slate-450 dark:text-slate-500 font-bold font-sans">
                      <span>الأرقام المبحوث عنها: {bulkUpdateParsedValues.length}</span>
                      <span>الشحنات المتطابقة: {bulkUpdateMatchedInvoices.length}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {bulkUpdateMode === "other" && (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                        <label
                          htmlFor="bulk-update-column-select"
                          className="text-xs font-extrabold text-slate-700 dark:text-slate-200 shrink-0"
                        >
                          المطابقة حسب العمود:
                        </label>
                        <div className="relative flex-1">
                          <select
                            id="bulk-update-column-select"
                            value={bulkUpdateSearchField}
                            onChange={(e) => setBulkUpdateSearchField(e.target.value)}
                            className="w-full appearance-none pl-8 pr-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition cursor-pointer"
                            dir="rtl"
                          >
                            {colConfigs
                              .filter((col) => col.key !== "quickRep")
                              .map((col) => (
                                <option key={col.key} value={col.key}>
                                  {col.key === "m" ? "مُعرّف الشحنة (m)" : col.label}
                                </option>
                              ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>
                    )}

                    <div className="flex-1 flex flex-col min-h-[90px]">
                      <textarea
                        rows={3}
                        value={bulkUpdateInputText}
                        onChange={(e) => setBulkUpdateInputText(e.target.value)}
                        placeholder={
                          bulkUpdateActiveField === "code"
                            ? "أمثلة الأكواد:\nTR-2342-99\nTR-1192-23\nTR-4475-10"
                            : bulkUpdateActiveField === "m"
                            ? "أمثلة الأرقام:\n1\n2\n3"
                            : `الصق قيم "${
                                colConfigs.find((c) => c.key === bulkUpdateActiveField)?.label ||
                                bulkUpdateActiveField
                              }" (كل قيمة في سطر أو مفصولة بفاصلة)`
                        }
                        className="w-full h-24 p-2.5 text-xs font-mono bg-white border border-slate-200 dark:bg-slate-950 dark:border-slate-800 rounded-xl leading-relaxed text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-505 font-semibold"
                        dir={
                          bulkUpdateActiveField === "code" ||
                          bulkUpdateActiveField === "m" ||
                          bulkUpdateActiveField === "phone" ||
                          bulkUpdateActiveField === "altPhone"
                            ? "ltr"
                            : "rtl"
                        }
                      />
                      <div className="mt-1 flex justify-between text-[10px] text-slate-450 dark:text-slate-500 font-bold font-sans">
                        <span>المدخلات الفريدة المقروءة: {bulkUpdateParsedValues.length}</span>
                        <span>الشحنات المتطابقة: {bulkUpdateMatchedInvoices.length}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Statistics Cards Row */}
              <div className="grid grid-cols-1 gap-4 max-w-3xl mx-auto w-full shrink-0">
                {/* Shipment Counter Card */}
                <div className="p-4 bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-100 dark:bg-indigo-900/40 rounded-xl text-indigo-600 dark:text-indigo-400">
                    <Hash className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold block">عداد الشحنات المتطابقة</h4>
                    <span className="text-lg font-black text-slate-800 dark:text-white font-mono tabular-nums">
                      {bulkUpdateMatchedInvoices.length.toLocaleString("en-US")}
                    </span>
                  </div>
                </div>
              </div>
              {/* Bottom Section: Matched Invoices Table (Full-Width) */}
              <div className="flex-1 min-h-[250px] flex flex-col border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950/20 overflow-hidden relative">
                <div className="p-3 bg-slate-100 dark:bg-slate-900 border-b border-slate-150 dark:border-slate-800 flex justify-between items-center shrink-0">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    جدول الشحنات المتطابقة: ({bulkUpdateMatchedInvoices.length})
                  </span>
                  {(bulkUpdateMatchedInvoices.length > 0 || bulkPhoneSearchTerms.length > 0 || bulkUpdateInputText.length > 0) && (
                    <button
                      type="button"
                      onClick={clearBulkUpdateSearch}
                      className="text-[10px] font-black text-red-650 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      مسح الجدول والبيانات
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-auto p-2 pb-16">
                  {isBulkDailiesLoading ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-indigo-600 dark:text-indigo-400">
                      <Loader2 className="w-7 h-7 animate-spin mb-2" />
                      <p className="text-xs font-black">جاري تحميل شحنات اليوميات المحددة...</p>
                    </div>
                  ) : bulkSelectedDailies.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
                      <AlertCircle className="w-8 h-8 opacity-40 mb-2" />
                      <p className="text-xs font-black">لم يتم اختيار أي يومية.</p>
                      <p className="text-[10px] mt-1 text-slate-400">
                        اختر يومية واحدة أو أكثر من قائمة اليوميات في الأعلى ({bulkDailyMode === "archived" ? "مؤرشفة" : "نشطة"}).
                      </p>
                    </div>
                  ) : bulkUpdateMatchedInvoices.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
                      <RefreshCw className="w-8 h-8 opacity-20 mb-2 animate-pulse" />
                      <p className="text-xs font-black">الجدول فارغ حالياً.</p>
                      <p className="text-[10px] mt-1 text-slate-400">
                        {bulkUpdateMode === "phone_any"
                          ? bulkPhoneCurrentDigitsCount > 0 &&
                            bulkPhoneCurrentDigitsCount < MIN_BULK_PHONE_DIGITS
                            ? `تم إدخال ${bulkPhoneCurrentDigitsCount} أرقام — اكتب ${MIN_BULK_PHONE_DIGITS - bulkPhoneCurrentDigitsCount} أرقام إضافية لإظهار النتائج بسرعة.`
                            : `اكتب ${MIN_BULK_PHONE_DIGITS} أرقام على الأقل من الهاتف أو الهاتف البديل واضغط Enter لإضافة رقم آخر، أو اختر مندوباً محدداً.`
                          : "قم بلصق قيم العمود المحدد في الأعلى أو اختر مندوباً محدداً لعرض الشحنات هنا."}
                      </p>
                    </div>
                  ) : (
                    <table className="w-full text-right border-collapse text-xs">
                      <thead className="bg-emerald-600 dark:bg-emerald-700 text-white font-bold sticky top-0 border-b border-emerald-500/60 dark:border-emerald-600/60 z-10">
                        <tr>
                          <th
                            onClick={() => {
                              const allSelected = bulkUpdateMatchedInvoices.length > 0 && bulkUpdateMatchedInvoices.every(inv => bulkModalSelectedIds.has(inv._id));
                              if (allSelected) {
                                setBulkModalSelectedIds(new Set());
                              } else {
                                setBulkModalSelectedIds(new Set(bulkUpdateMatchedInvoices.map((inv) => inv._id)));
                              }
                            }}
                            className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-14 cursor-pointer"
                            title="تحديد / إلغاء تحديد الكل"
                          >
                            <input
                              type="checkbox"
                              checked={bulkUpdateMatchedInvoices.length > 0 && bulkUpdateMatchedInvoices.every(inv => bulkModalSelectedIds.has(inv._id))}
                              onChange={() => {
                                const allSelected = bulkUpdateMatchedInvoices.length > 0 && bulkUpdateMatchedInvoices.every(inv => bulkModalSelectedIds.has(inv._id));
                                if (allSelected) {
                                  setBulkModalSelectedIds(new Set());
                                } else {
                                  setBulkModalSelectedIds(new Set(bulkUpdateMatchedInvoices.map((inv) => inv._id)));
                                }
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="w-5 h-5 rounded-md accent-white cursor-pointer align-middle"
                            />
                          </th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-10">#</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 text-center w-12">m</th>
                          {bulkSelectedDailies.length > 1 && (
                            <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">اليومية</th>
                          )}
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">اسم العميل</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الزون</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المنتج</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الهاتف</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">هاتف بديل</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المبلغ</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الراسل</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">كود الشحنة</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المندوب</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">الحالة</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">سبب الحالة</th>
                          <th className="p-2 border-b border-emerald-500/60 dark:border-emerald-600/60 whitespace-nowrap">المدفوع</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40">
                        {bulkUpdateVisibleInvoices.map((inv, rowIdx) => {
                          const paidRaw = String(inv.adjustedPrice ?? "").trim();
                          const unified = getUnifiedStatus(inv.status);
                          const effectivePaid =
                            paidRaw !== ""
                              ? paidRaw
                              : unified === "تم"
                              ? String(getEffectivePaidAmount(inv) || "")
                              : "";
                          return (
                          <tr
                            key={inv._id}
                            className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 font-medium ${
                              bulkModalSelectedIds.has(inv._id) ? "bg-indigo-50/25 dark:bg-indigo-950/20" : ""
                            }`}
                          >
                            <td
                              onClick={() => {
                                setBulkModalSelectedIds((prev) => {
                                  const copy = new Set(prev);
                                  if (copy.has(inv._id)) {
                                    copy.delete(inv._id);
                                  } else {
                                    copy.add(inv._id);
                                  }
                                  return copy;
                                });
                              }}
                              className="p-2 text-center w-14 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={bulkModalSelectedIds.has(inv._id)}
                                onChange={() => {
                                  setBulkModalSelectedIds((prev) => {
                                    const copy = new Set(prev);
                                    if (copy.has(inv._id)) {
                                      copy.delete(inv._id);
                                    } else {
                                      copy.add(inv._id);
                                    }
                                    return copy;
                                  });
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="w-5 h-5 rounded-md accent-indigo-600 focus:ring-2 focus:ring-indigo-500/40 cursor-pointer align-middle"
                              />
                            </td>
                            <td className="p-2 text-center text-slate-400 dark:text-slate-500 font-mono font-bold tabular-nums">
                              {rowIdx + 1}
                            </td>
                            <td className="p-2 text-center text-slate-500 font-mono font-bold tabular-nums">{inv.m}</td>
                            {bulkSelectedDailies.length > 1 && (
                              <td className="p-2 whitespace-nowrap">
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                                    bulkDailyMode === "archived"
                                      ? "bg-red-50 dark:bg-red-950/35 text-red-700 dark:text-red-300"
                                      : "bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300"
                                  }`}
                                >
                                  {inv.daily || "-"}
                                </span>
                              </td>
                            )}
                            <td className="p-2 font-bold max-w-[140px] truncate" title={inv.customerName}>
                              {inv.customerName || "-"}
                            </td>
                            <td className="p-2 max-w-[120px] truncate text-slate-700 dark:text-slate-200" title={inv.zone}>
                              {inv.zone || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-2 max-w-[140px] truncate text-slate-700 dark:text-slate-200" title={inv.product}>
                              {inv.product || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-2 font-mono font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                              {bulkUpdateMode === "phone_any"
                                ? renderHighlightedPhoneFast(inv.phone, bulkPhoneHighlightTerms)
                                : inv.phone || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-2 font-mono font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                              {bulkUpdateMode === "phone_any"
                                ? renderHighlightedPhoneFast(inv.altPhone, bulkPhoneHighlightTerms)
                                : inv.altPhone || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-2 font-mono font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap tabular-nums">
                              {inv.amount ? formatCurrency(inv.amount) : <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-2 max-w-[120px] truncate font-semibold text-blue-700 dark:text-blue-300" title={inv.sender}>
                              {inv.sender || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-2 font-mono font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {inv.code || "-"}
                            </td>
                            <td className="p-2 whitespace-nowrap">
                              {inv.rep ? (
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                                  {inv.rep}
                                </span>
                              ) : (
                                <span className="text-slate-400 text-[10px]">-</span>
                              )}
                            </td>
                            <td className="p-2 whitespace-nowrap">
                              {(() => {
                                const badgeClass =
                                  unified === "تم" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-450" :
                                  unified === "تعديل سعر" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-450" :
                                  unified === "شحن" ? "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/30 dark:text-cyan-455" :
                                  unified === "الغاء" ? "bg-rose-100 text-rose-800 dark:bg-rose-950/30 dark:text-rose-455" :
                                  unified === "مؤجل" ? "bg-purple-100 text-purple-800 dark:bg-purple-950/30 dark:text-purple-450" :
                                  unified === "قيد التوصيل" ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-455" :
                                  "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
                                return (
                                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${badgeClass}`}>
                                    {unified || inv.status || "غير محدد"}
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="p-2 max-w-[140px] truncate text-slate-600 dark:text-slate-300" title={inv.statusReason}>
                              {inv.statusReason || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                              {effectivePaid ? formatCurrency(effectivePaid) : <span className="text-slate-400">-</span>}
                            </td>
                          </tr>
                          );
                        })}
                        {bulkUpdateMatchedInvoices.length > bulkUpdateVisibleInvoices.length && (
                          <tr>
                            <td colSpan={bulkSelectedDailies.length > 1 ? 16 : 15} className="p-3 text-center bg-slate-50/80 dark:bg-slate-900/60">
                              <button
                                type="button"
                                onClick={() =>
                                  setBulkModalVisibleLimit((prev) => prev + BULK_MODAL_INITIAL_VISIBLE_ROWS)
                                }
                                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer transition-colors"
                              >
                                عرض المزيد ({(bulkUpdateMatchedInvoices.length - bulkUpdateVisibleInvoices.length).toLocaleString("en-US")} شحنة متبقية)
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Floating Selection Bar inside the Bulk Update Modal */}
                <AnimatePresence>
                  {bulkModalSelectedIds.size > 0 && (() => {
                    const hasModalPendingChange =
                      bulkModalSelectedRepInput.trim() !== "" ||
                      bulkModalSelectedStatusInput !== "" ||
                      (bulkModalCustomCol !== "" && bulkModalCustomVal.trim() !== "");
                    return (
                      <div className="absolute bottom-3 inset-x-0 z-30 flex justify-center px-3 pointer-events-none">
                        <motion.div
                          initial={{ y: 50, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: 50, opacity: 0 }}
                          transition={{ duration: 0.12 }}
                          className="pointer-events-auto w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.16)] dark:shadow-[0_10px_34px_rgba(0,0,0,0.55)] px-3.5 py-2.5 flex flex-col lg:flex-row items-center justify-between gap-2.5 text-slate-800 dark:text-slate-100 font-sans"
                          dir="rtl"
                        >
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="min-w-7 h-7 px-2 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs tabular-nums">
                            {bulkModalSelectedIds.size}
                          </div>
                          <div className="leading-tight">
                            <h4 className="text-xs font-black text-slate-900 dark:text-white">شحنات محددة للتحديث</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">اختر مندوب أو حالة أو عمود وقيمة ثم اضغط تنفيذ</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {/* تعديل المندوب الجماعي للشحنات المحددة (حسابات قاعدة البيانات فقط) */}
                          <div className="flex items-center gap-1 font-sans">
                            <span className="text-[10px] text-slate-600 dark:text-slate-300 font-bold">المندوب:</span>
                            <RepAccountDropdown
                              value={bulkModalSelectedRepInput}
                              onChange={setBulkModalSelectedRepInput}
                              repAccounts={dbRepAccounts}
                              isLoading={isLoadingDbRepAccounts}
                              error={dbRepAccountsError}
                              onRefresh={loadDbRepAccounts}
                              canCreateRep={canCreateRepAccount}
                              onOpenCreate={(initialName) =>
                                setCreateRepModalTarget({ target: "modal", initialName })
                              }
                              accent="indigo"
                              compact
                            />
                          </div>

                          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                          {/* تعديل الحالة الجماعي للشحنات المحددة */}
                          <div className="flex items-center gap-1 font-sans">
                            <span className="text-[10.5px] text-slate-600 dark:text-slate-300 font-bold">الحالة:</span>
                            <StatusDropdown
                              value={bulkModalSelectedStatusInput}
                              onChange={setBulkModalSelectedStatusInput}
                              accent="indigo"
                              compact
                            />
                          </div>

                          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                          {/* اختيار رأس عمود وكتابة قيمة للتحديث الجماعي */}
                          <ColumnValueControl
                            columns={editableColumnOptions}
                            selectedColumn={bulkModalCustomCol}
                            onColumnChange={setBulkModalCustomCol}
                            value={bulkModalCustomVal}
                            onValueChange={setBulkModalCustomVal}
                            accent="indigo"
                            compact
                          />

                          {/* زر التنفيذ يظهر عند اختيار مندوب أو حالة أو كتابة قيمة لعمود */}
                          <AnimatePresence>
                            {hasModalPendingChange && (
                              <motion.button
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                transition={{ duration: 0.1 }}
                                type="button"
                                onClick={() =>
                                  openBulkConfirmPreview(
                                    "modal",
                                    bulkModalSelectedRepInput,
                                    bulkModalSelectedStatusInput,
                                    bulkModalCustomCol,
                                    bulkModalCustomVal
                                  )
                                }
                                className="px-3.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black rounded-lg shadow-sm shadow-emerald-600/20 transition-all flex items-center gap-1 cursor-pointer"
                                title="معاينة التعديلات قبل وبعد وتنفيذها"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>تنفيذ</span>
                              </motion.button>
                            )}
                          </AnimatePresence>

                          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden md:block" />

                          <button
                            type="button"
                            onClick={() => setBulkModalSelectedIds(new Set())}
                            aria-label="الغاء التحديد"
                            title="الغاء التحديد"
                            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                      </div>
                    );
                  })()}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Quick Filters Config Modal (rendered at root level above all toolbars) */}
      {isSidebarConfigOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-[120] flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => setIsSidebarConfigOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-4 text-right transform scale-100 transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-900 pb-3 mb-3">
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Settings className="w-4 h-4 text-blue-500 shrink-0" />
                تخصيص الفلاتر الجانبية
              </span>
              <button
                type="button"
                onClick={() => setIsSidebarConfigOpen(false)}
                aria-label="إغلاق"
                title="إغلاق"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-[350px] overflow-y-auto pr-1">
              {sidebarTabsConfig.map((tab, idx) => (
                <div
                  key={tab.key}
                  className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-900 text-xs hover:border-slate-250 dark:hover:border-slate-800 transition-all"
                >
                  <label className="flex items-center gap-2 cursor-pointer select-none font-bold text-slate-800 dark:text-slate-100 text-[13px]">
                    <input
                      type="checkbox"
                      checked={tab.visible}
                      onChange={(e) => {
                        const copy = [...sidebarTabsConfig];
                        copy[idx].visible = e.target.checked;
                        setSidebarTabsConfig(copy);
                      }}
                      className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>{tab.label}</span>
                  </label>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const copy = [...sidebarTabsConfig];
                        const temp = copy[idx];
                        copy[idx] = copy[idx - 1];
                        copy[idx - 1] = temp;
                        setSidebarTabsConfig(copy);
                      }}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-550 disabled:opacity-30 cursor-pointer transition-all hover:scale-105 active:scale-95"
                      title="ترتيب لأعلى"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sidebarTabsConfig.length - 1}
                      onClick={() => {
                        const copy = [...sidebarTabsConfig];
                        const temp = copy[idx];
                        copy[idx] = copy[idx + 1];
                        copy[idx + 1] = temp;
                        setSidebarTabsConfig(copy);
                      }}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-550 disabled:opacity-30 cursor-pointer transition-all hover:scale-105 active:scale-95"
                      title="ترتيب لأسفل"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Columns Config Modal */}
      {isColumnsModalOpen && (
        <Suspense fallback={null}>
          <ColumnsModal
            isOpen={isColumnsModalOpen}
            onClose={() => setIsColumnsModalOpen(false)}
            colConfigs={colConfigs}
            toggleColumnVisible={toggleColumnVisible}
            moveColumnOrder={moveColumnOrder}
            setColConfigs={setColConfigs}
          />
        </Suspense>
      )}

      {/* Stat Cards Config Modal */}
      {isStatCardsModalOpen && (
        <Suspense fallback={null}>
          <StatCardsModal
            isOpen={isStatCardsModalOpen}
            onClose={() => setIsStatCardsModalOpen(false)}
            statCardsConfig={statCardsConfig}
            setStatCardsConfig={setStatCardsConfig}
            initialStatCards={INITIAL_STAT_CARDS}
          />
        </Suspense>
      )}

      {/* Analytics Dashboard modal */}
      {isChartsModalOpen && (
        <Suspense fallback={null}>
          <AnalyticsModal
            isOpen={isChartsModalOpen}
            onClose={() => setIsChartsModalOpen(false)}
            invoices={invoices}
            invoiceStatistics={invoiceStatistics}
            chartStatusData={chartStatusData}
            chartRepPerformance={chartRepPerformance}
            chartCashByStatus={chartCashByStatus}
            formatCurrency={formatCurrency}
          />
        </Suspense>
      )}

      {/* Barcode / QR Scanner Modal */}
      {isQrModalOpen && (
        <Suspense fallback={null}>
          <QrModal
            isOpen={isQrModalOpen}
            onClose={() => setIsQrModalOpen(false)}
            dailyMode={qrDailyMode}
            dailySummaries={dailySummaries}
            selectedDailies={qrSelectedDailies}
            isLoadingSummaries={isSummariesLoading}
            isLoadingDailies={isQrDailiesLoading}
            dailiesError={qrDailiesError}
            loadedInvoicesCount={qrSourceInvoices.length}
            onDailyModeChange={(nextMode) => {
              setQrDailyMode(nextMode);
              setQrDailiesError("");
              setQrError("");
              setQrSuccess("");
              setQrScannedRows([]);
              setQrModalSelectedIds(new Set());
              if (nextMode === "active" && dailySummaries.active.length > 0) {
                setQrSelectedDailies([dailySummaries.active[0].daily]);
              } else {
                setQrSelectedDailies([]);
              }
            }}
            onApplyDailies={(nextDailies) => {
              const cleaned = Array.from(
                new Set(nextDailies.map((d) => d.trim()).filter(Boolean))
              );
              setQrSelectedDailies(cleaned);
              if (cleaned.length === 0) {
                setQrModalSelectedIds(new Set());
              }
            }}
            onScanCode={handleQrScanCode}
            qrError={qrError}
            setQrError={setQrError}
            qrSuccess={qrSuccess}
            setQrSuccess={setQrSuccess}
            qrScannedRows={qrScannedRows}
            onRemoveScannedRow={(id) => {
              setQrScannedRows((prev) => prev.filter((r) => r._id !== id));
              setQrModalSelectedIds((prev) => {
                if (!prev.has(id)) return prev;
                const copy = new Set(prev);
                copy.delete(id);
                return copy;
              });
            }}
            onClearScannedRows={() => {
              setQrScannedRows([]);
              setQrModalSelectedIds(new Set());
              setQrError("");
              setQrSuccess("");
            }}
            selectedIds={qrModalSelectedIds}
            setSelectedIds={setQrModalSelectedIds}
            selectedRepInput={qrModalSelectedRepInput}
            setSelectedRepInput={setQrModalSelectedRepInput}
            selectedStatusInput={qrModalSelectedStatusInput}
            setSelectedStatusInput={setQrModalSelectedStatusInput}
            columnOptions={editableColumnOptions}
            selectedCustomCol={qrModalCustomCol}
            setSelectedCustomCol={setQrModalCustomCol}
            selectedCustomVal={qrModalCustomVal}
            setSelectedCustomVal={setQrModalCustomVal}
            onExecuteSelection={() =>
              openBulkConfirmPreview(
                "qr",
                qrModalSelectedRepInput,
                qrModalSelectedStatusInput,
                qrModalCustomCol,
                qrModalCustomVal
              )
            }
            repAccounts={dbRepAccounts}
            isLoadingRepAccounts={isLoadingDbRepAccounts}
            repAccountsError={dbRepAccountsError}
            onRefreshRepAccounts={loadDbRepAccounts}
            canCreateRepAccount={canCreateRepAccount}
            onOpenCreateRep={(initialName) =>
              setCreateRepModalTarget({ target: "qr", initialName })
            }
            pauseScannerKeys={
              pendingBulkConfirm !== null ||
              pendingPriceInput !== null ||
              createRepModalTarget !== null ||
              bulkUpdateProgress.isOpen
            }
          />
        </Suspense>
      )}

      {/* AI Assistant Modal (100% Local In-App Engine) */}
      {isAiModalOpen && (
        <Suspense fallback={null}>
          <AiAssistantModal
            isOpen={isAiModalOpen}
            onClose={() => setIsAiModalOpen(false)}
            dailyMode={dailyMode}
            selectedDailies={selectedDailies}
            dailySummaries={dailySummaries}
            invoices={invoices}
            filteredInvoices={filteredInvoices}
            isFilterActive={isFilterActive}
            history={history}
            repAccounts={dbRepAccounts}
            senderShippingRates={senderShippingRates}
            repCommissionRates={repCommissionRates}
          />
        </Suspense>
      )}

      {/* Tauri Excel Export Success Dialog */}
      {showTauriSuccessAlert && tauriExportResult && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden text-right leading-relaxed"
            dir="rtl"
          >
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-6 h-6 text-emerald-600 dark:text-emerald-450" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">تم التصدير بنجاح</h3>
                  <p className="text-xs text-slate-500 mt-0.5">تم حفظ وتصدير كافة ملفات الإكسل بكفاءة عالية على جهازك</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                title="إغلاق"
                onClick={() => setShowTauriSuccessAlert(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-sans">
              <div className="space-y-2 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                <div className="flex items-start gap-1">
                  <span className="font-extrabold text-slate-700 dark:text-slate-300 min-w-[90px]">المجلد الداخلي:</span>
                  <span className="text-slate-900 dark:text-slate-100 font-mono break-all text-left flex-1" dir="ltr">
                    {tauriExportResult.export_folder_path}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-extrabold text-slate-700 dark:text-slate-300 min-w-[90px]">مسار سطح المكتب:</span>
                  <span className="text-slate-900 dark:text-slate-100 font-mono break-all text-left flex-1" dir="ltr">
                    {tauriExportResult.desktop_path}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-extrabold text-slate-700 dark:text-slate-300 min-w-[90px]">عدد الملفات:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {tauriExportResult.file_count} ملفات
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-2">الملفات التي تم تصديرها:</h4>
                <div className="max-h-36 overflow-y-auto space-y-1.5 border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-950">
                  {tauriExportResult.file_names.map((name: string, idx: number) => {
                    const sizeKB = ((tauriExportResult.file_sizes[idx] || 0) / 1024).toFixed(1);
                    return (
                      <div key={idx} className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800/40">
                        <span className="font-bold text-slate-800 dark:text-slate-200">{name}</span>
                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">{sizeKB} KB</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-start">
              <button
                onClick={() => {
                  if (tauriExportResult?.export_folder_path) {
                    openExportFolder(tauriExportResult.export_folder_path).catch((err) => {
                      alert("فشل فتح المجلد: " + err.message);
                    });
                  }
                }}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-lg shadow-emerald-500/15 cursor-pointer border-0"
              >
                📁 فتح المجلد
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Supervisor Name Prompt Modal */}
      {isSupervisorModalOpen && (
        <Suspense fallback={null}>
          <SupervisorModal
            isOpen={isSupervisorModalOpen}
            onClose={() => {
              setIsSupervisorModalOpen(false);
              setSupervisorPendingAction(null);
            }}
            tempSupervisorName={tempSupervisorName}
            setTempSupervisorName={setTempSupervisorName}
            setEmployeeName={setEmployeeName}
            supervisorNameRef={supervisorNameRef}
            supervisorPendingAction={supervisorPendingAction}
            setSupervisorPendingAction={setSupervisorPendingAction}
            setIsSupervisorModalOpen={setIsSupervisorModalOpen}
          />
        </Suspense>
      )}

      {/* Custom Generate Codes Modal */}
      {isGenCodeModalOpen && (
        <Suspense fallback={null}>
          <GenCodeModal
            isOpen={isGenCodeModalOpen}
            onClose={() => setIsGenCodeModalOpen(false)}
            isGenCodeAlert={isGenCodeAlert}
            genCodeSuccessCount={genCodeSuccessCount}
            setGenCodeSuccessCount={setGenCodeSuccessCount}
            genCodeTargetCount={genCodeTargetCount}
            executeCodeGeneration={executeCodeGeneration}
            setIsGenCodeModalOpen={setIsGenCodeModalOpen}
          />
        </Suspense>
      )}

      {/* Unified Excel Import Modal (Sheet + Header Row + Missing Codes + Daily Name) */}
      {pendingWorkbook !== null && (
        <Suspense fallback={null}>
          <UnifiedImportModal
            isOpen={pendingWorkbook !== null}
            workbook={pendingWorkbook?.workbook || null}
            fileName={pendingWorkbook?.fileName || ""}
            sheets={pendingWorkbook?.sheets || []}
            onConfirm={handleUnifiedImportConfirm}
            onCancel={handleUnifiedImportCancel}
          />
        </Suspense>
      )}

      {/* Unified Add Data Modal (Paste Data + Daily Choice + Missing Codes + All Excel Formats) */}
      {isAddDataModalOpen && (
        <Suspense fallback={null}>
          <AddDataModal
            isOpen={isAddDataModalOpen}
            onClose={() => setIsAddDataModalOpen(false)}
            existingDailies={availableDailies}
            hasExistingInvoices={invoices.length > 0}
            nextRowId={invoices.reduce((max, r) => Math.max(max, r._id), 0) + 1}
            onConfirmPaste={handleConfirmAddPastedData}
            onSelectExcelFile={handleOpenFileFlow}
          />
        </Suspense>
      )}

      {/* Safe Supabase Batched Upsert Modal (Excel & Pasted Shipments) */}
      {pendingUpsert !== null && (
        <Suspense fallback={null}>
          <ExcelUpsertModal
            isOpen={pendingUpsert !== null}
            sourceLabel={pendingUpsert?.sourceLabel || ""}
        rawRows={pendingUpsert?.rawRows || []}
        originalRows={pendingUpsert?.originalRows}
        importedRowStyles={pendingUpsert?.importedRowStyles}
        defaultDaily={pendingUpsert?.defaultDaily || ""}
        currentUsername={employeeName}
        onClose={() => setPendingUpsert(null)}
        onSuccess={async (targetDailies, count, styleByConflictKey, orderByDaily) => {
          const uploadedDailies = Array.from(
            new Set(targetDailies.map((d) => d.trim()).filter(Boolean))
          );
          if (orderByDaily && Object.keys(orderByDaily).length > 0) {
            const isExcelFileImport = Boolean(
              pendingUpsert?.sourceLabel?.startsWith("ملف إكسل:")
            );
            saveExcelRowOrderForDailies(orderByDaily, {
              replaceExisting: isExcelFileImport,
            });
          }
          setSortConfig(null);
          setCurrentPage(1);
          setDailyMode("active");
          setSelectedDailies(uploadedDailies);
          persistDailySelection("active", uploadedDailies);
          const reloadedRows = await loadDailiesData({
            mode: "active",
            dailies: uploadedDailies,
            refreshSummaries: true,
          });

          let styledRowsCount = 0;
          if (
            reloadedRows &&
            reloadedRows.length > 0 &&
            styleByConflictKey &&
            Object.keys(styleByConflictKey).length > 0
          ) {
            const matchedRowStyles: Record<number, { bg?: string; color?: string }> = {};
            const matchedCellStyles: Record<number, Record<string, CellColorStyle>> = {};

            reloadedRows.forEach((row) => {
              const key = `${(row.daily || "").trim()}|||${(row.code || "").trim()}`;
              const styleData = styleByConflictKey[key];
              if (!styleData) return;

              let rowHadAny = false;
              if (styleData.rowStyle && (styleData.rowStyle.bg || styleData.rowStyle.color)) {
                matchedRowStyles[row._id] = { ...styleData.rowStyle };
                rowHadAny = true;
              }
              if (styleData.cellStyles && Object.keys(styleData.cellStyles).length > 0) {
                matchedCellStyles[row._id] = { ...styleData.cellStyles };
                rowHadAny = true;
              }
              if (rowHadAny) styledRowsCount++;
            });

            if (Object.keys(matchedRowStyles).length > 0) {
              setRowStyles((prev) => ({ ...prev, ...matchedRowStyles }));
            }
            if (Object.keys(matchedCellStyles).length > 0) {
              setCellStyles((prev) => ({ ...prev, ...matchedCellStyles }));
            }
          }

          showToast(
            styledRowsCount > 0
              ? `تم رفع ${count.toLocaleString("en-US")} شحنة ونسخ ألوان ${styledRowsCount.toLocaleString("en-US")} صف من الإكسل`
              : `تم رفع ${count.toLocaleString("en-US")} شحنة وإعادة تحميل اليوميات النشطة`
          );
        }}
      />
        </Suspense>
      )}

      {/* Fast Before/After Confirmation Modal for Bulk Actions */}
      {pendingBulkConfirm !== null && (
        <Suspense fallback={null}>
          <BulkConfirmModal
            isOpen={pendingBulkConfirm !== null}
            title={
              pendingBulkConfirm?.target === "modal"
                ? "تأكيد التحديث الجماعي للشحنات"
                : pendingBulkConfirm?.target === "qr"
                ? "تأكيد تحديث شحنات الباركود المحددة"
                : "تأكيد تعديل الشحنات المحددة"
            }
            items={pendingBulkConfirm?.items || []}
            pendingRep={pendingBulkConfirm?.repName}
            pendingStatus={pendingBulkConfirm?.statusName}
            pendingCustomColLabel={
              pendingBulkConfirm?.customCol
                ? getColumnDisplayLabel(pendingBulkConfirm.customCol)
                : undefined
            }
            pendingCustomValue={pendingBulkConfirm?.customVal}
            onConfirm={executePendingBulkConfirm}
            onCancel={() => setPendingBulkConfirm(null)}
          />
        </Suspense>
      )}

      {/* Before/After Confirmation Modal for Cell Edits, Colors, Fill-Down & Paste */}
      {pendingTableEdit !== null && (
        <Suspense fallback={null}>
          <EditConfirmModal
            pending={pendingTableEdit}
            onConfirm={() => {
              if (!pendingTableEdit) return;
              const action = pendingTableEdit.onConfirm;
              setPendingTableEdit(null);
              action();
            }}
            onCancel={() => {
              if (!pendingTableEdit) return;
              const cancelAction = pendingTableEdit.onCancel;
              setPendingTableEdit(null);
              cancelAction?.();
            }}
          />
        </Suspense>
      )}

      {/* Mandatory Price Input Modal for "تعديل سعر" and "شحن" Status Transitions */}
      {pendingPriceInput !== null && (
        <Suspense fallback={null}>
          <PriceInputModal
            pending={pendingPriceInput}
            onConfirm={(priceByRowId, reason) => {
              if (!pendingPriceInput) return;
              const action = pendingPriceInput.onConfirm;
              setPendingPriceInput(null);
              setPriceReasonOverride(reason);
              action(priceByRowId);
            }}
            onCancel={() => {
              if (!pendingPriceInput) return;
              setPriceReasonOverride("");
              const cancelAction = pendingPriceInput.onCancel;
              setPendingPriceInput(null);
              cancelAction?.();
            }}
          />
        </Suspense>
      )}

      {/* In-App Delete Confirmation Modal with Password Verification */}
      <AnimatePresence>
        {isDeleteConfirmOpen && (
          <div
            className="fixed inset-0 z-[125] flex items-center justify-center p-4 bg-slate-950/65"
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
              className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden text-right"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeBulkDelete();
                }}
              >
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-rose-50/60 dark:bg-rose-950/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      تأكيد حذف الشحنات المحددة
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label="اغلاق"
                    title="اغلاق"
                    disabled={isVerifyingDeletePassword}
                    onClick={() => {
                      setIsDeleteConfirmOpen(false);
                      setDeletePassword("");
                      setDeletePasswordError("");
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <p className="font-bold">
                    هل أنت متأكد من حذف{" "}
                    <span className="font-mono text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40">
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
                        className="w-full pr-10 pl-10 py-2.5 text-sm font-mono text-left bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 disabled:opacity-60"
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

                <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isVerifyingDeletePassword}
                    onClick={() => {
                      setIsDeleteConfirmOpen(false);
                      setDeletePassword("");
                      setDeletePasswordError("");
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifyingDeletePassword || !deletePassword.trim()}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-black shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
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
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Verified Database Delete Progress Modal */}
      {deleteProgress.isOpen && (
        <Suspense fallback={null}>
          <DeleteProgressModal
            state={deleteProgress}
            onClose={() =>
              setDeleteProgress((prev) => ({
                ...prev,
                isOpen: false,
              }))
            }
            onRetryRemaining={() => {
              if (deleteProgress.remainingRows.length > 0) {
                runVerifiedBulkDelete(deleteProgress.remainingRows);
              }
            }}
          />
        </Suspense>
      )}

      {/* Verified Database Bulk Update Progress Modal */}
      {bulkUpdateProgress.isOpen && (
        <Suspense fallback={null}>
          <BulkUpdateProgressModal
            state={bulkUpdateProgress}
            onClose={() =>
              setBulkUpdateProgress((prev) => ({
                ...prev,
                isOpen: false,
              }))
            }
            onRetryRemaining={() => {
              if (bulkUpdateProgress.remainingItems.length > 0) {
                runVerifiedBulkUpdate(
                  bulkUpdateProgress.remainingItems,
                  bulkUpdateProgress.target,
                  bulkUpdateProgress.batchSummaryLabel
                );
              }
            }}
          />
        </Suspense>
      )}

      {/* Hold Reason Modal (for supervisors clicking "معلق" on selected shipments) */}
      {isHoldModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[115] bg-slate-950/65 flex items-center justify-center p-4 font-sans"
            dir="rtl"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !isSubmittingHold) {
                setIsHoldModalOpen(false);
              }
            }}
          >
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <PauseCircle className="w-5 h-5" />
                  </div>
                  <div className="leading-tight min-w-0">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                      تحويل الشحنات إلى «معلق»
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      سيتم تعليق {selectedRowIds.size.toLocaleString("en-US")} شحنة محددة وتسجيل السبب في سجل التغييرات
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHoldModalOpen(false)}
                  disabled={isSubmittingHold}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
                  title="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmBulkHold} className="p-5 space-y-4">
                {holdReasonError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{holdReasonError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    سبب التعليق <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    autoFocus
                    value={holdReasonInput}
                    onChange={(e) => {
                      setHoldReasonInput(e.target.value);
                      if (holdReasonError) setHoldReasonError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape" && !isSubmittingHold) {
                        e.stopPropagation();
                        setIsHoldModalOpen(false);
                      }
                    }}
                    disabled={isSubmittingHold}
                    placeholder="اكتب سبب تحويل الشحنات إلى معلق..."
                    className="w-full px-3 py-2 rounded-xl text-sm font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none disabled:opacity-60"
                  />
                </div>

                <div className="pt-1 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsHoldModalOpen(false)}
                    disabled={isSubmittingHold}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer disabled:opacity-50"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingHold}
                    className="px-5 py-2 rounded-xl text-xs font-black bg-amber-600 hover:bg-amber-700 text-white shadow-sm shadow-amber-600/20 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                  >
                    {isSubmittingHold ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>جاري الحفظ...</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>تأكيد التعليق وتسجيل السبب</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Quick Create Rep Account Modal (creates real DB login account with role="rep") */}
      <CreateRepAccountModal
        isOpen={createRepModalTarget !== null}
        initialName={createRepModalTarget?.initialName || ""}
        onClose={() => setCreateRepModalTarget(null)}
        onCreated={(created) => {
          const target = createRepModalTarget?.target || "main";
          setCreateRepModalTarget(null);
          setDbRepAccounts((prev) => {
            const exists = prev.some((acc) => String(acc.id) === String(created.id));
            const next = exists
              ? prev.map((acc) => (String(acc.id) === String(created.id) ? created : acc))
              : [...prev, created];
            return next.sort((a, b) => a.username.localeCompare(b.username, "ar"));
          });
          if (target === "modal") {
            setBulkModalSelectedRepInput(created.username);
          } else if (target === "qr") {
            setQrModalSelectedRepInput(created.username);
            setQrError("");
          } else {
            setBulkRepName(created.username);
          }
          loadDbRepAccounts();
          showToast(`تم إنشاء حساب المندوب "${created.username}" وتحديده بنجاح`);
        }}
      />

      {/* Non-blocking Toast Notification for Shortcuts & Actions */}
      <AnimatePresence>
        {toastMessage && (
          <div className="fixed top-14 inset-x-0 z-[130] flex justify-center pointer-events-none px-4">
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold shadow-lg flex items-center gap-2"
              dir="rtl"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600 shrink-0" />
              <span>{toastMessage}</span>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
