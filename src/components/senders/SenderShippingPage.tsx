import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Truck,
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
  Loader2,
  Banknote,
  Store,
  UserRound,
  MapPin,
  CheckSquare,
  Square,
  Check,
} from "lucide-react";
import { InvoiceRow } from "../../types";
import {
  EMPTY_ZONE_KEY,
  EMPTY_ZONE_LABEL,
  SenderShippingMap,
  SenderShippingOptions,
  SenderShippingRateEntry,
  ZoneShippingRateEntry,
  applyRateEntryToActiveInvoices,
  fetchRepsAndZonesFromSupabase,
  fetchSendersAndZonesFromSupabase,
  hasConfiguredRate,
  normalizeSenderKey,
  normalizeZoneKey,
  parseShippingAmount,
  resolveZoneKey,
} from "../../utils/senderShipping";
import { formatEnglishNumber } from "../../utils/helpers";

interface SenderShippingPageProps {
  invoices: InvoiceRow[];
  rates: SenderShippingMap;
  options: SenderShippingOptions;
  onUpdateRates: (next: SenderShippingMap) => void;
  onUpdateOptions: (next: SenderShippingOptions) => void;
  repRates: SenderShippingMap;
  repOptions: SenderShippingOptions;
  onUpdateRepRates: (next: SenderShippingMap) => void;
  onUpdateRepOptions: (next: SenderShippingOptions) => void;
  onApplyRateUpdatesToActive?: (
    mode: "senders" | "reps",
    updatedById: Map<number, string>
  ) => void;
  onShowToast: (message: string) => void;
}

type RatesSectionMode = "senders" | "reps";

interface EntityZoneItem {
  key: string;
  name: string;
  customAmount: string;
  isManual: boolean;
}

interface EntityRowItem {
  key: string;
  name: string;
  loadedCount: number;
  defaultAmount: string;
  zones: EntityZoneItem[];
  customZonesCount: number;
  hasAnyRate: boolean;
  isManual: boolean;
}

interface DraftZoneRow {
  key: string;
  name: string;
  amount: string;
  isManual: boolean;
}

export const SenderShippingPage: React.FC<SenderShippingPageProps> = ({
  invoices,
  rates,
  options,
  onUpdateRates,
  onUpdateOptions,
  repRates,
  repOptions,
  onUpdateRepRates,
  onUpdateRepOptions,
  onApplyRateUpdatesToActive,
  onShowToast,
}) => {
  const [activeMode, setActiveMode] = useState<RatesSectionMode>("senders");

  const [dbSenders, setDbSenders] = useState<string[]>([]);
  const [dbZonesBySender, setDbZonesBySender] = useState<Record<string, string[]>>({});
  const [dbReps, setDbReps] = useState<string[]>([]);
  const [dbZonesByRep, setDbZonesByRep] = useState<Record<string, string[]>>({});
  const [isLoadingDb, setIsLoadingDb] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "configured" | "unconfigured">("all");

  // Add / Edit modal state (mirrors AccountsPage)
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<EntityRowItem | null>(null);
  const [formName, setFormName] = useState<string>("");
  const [formAmount, setFormAmount] = useState<string>("");
  const [formZones, setFormZones] = useState<DraftZoneRow[]>([]);
  const [selectedZoneKeys, setSelectedZoneKeys] = useState<Set<string>>(new Set());
  const [bulkZoneAmount, setBulkZoneAmount] = useState<string>("");
  const [newZoneName, setNewZoneName] = useState<string>("");
  const [newZoneAmount, setNewZoneAmount] = useState<string>("");
  const [applyToActive, setApplyToActive] = useState<boolean>(true);
  const [isSavingForm, setIsSavingForm] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>("");

  // Clear/Delete confirmation modal state (mirrors AccountsPage)
  const [pendingDelete, setPendingDelete] = useState<EntityRowItem | null>(null);

  const isRepMode = activeMode === "reps";
  const currentRates = isRepMode ? repRates : rates;
  const currentOptions = isRepMode ? repOptions : options;
  const updateCurrentRates = isRepMode ? onUpdateRepRates : onUpdateRates;
  const updateCurrentOptions = isRepMode ? onUpdateRepOptions : onUpdateOptions;

  const labels = isRepMode
    ? {
        entitySingular: "مندوب",
        entityPlural: "المناديب",
        entityAll: "كل المناديب",
        valueLabel: "عمولة المندوب",
        defaultValueLabel: "العمولة الافتراضية",
        columnName: "عمولة المندوب",
        addBtn: "إضافة مندوب",
        addModalTitle: "إضافة مندوب جديد",
        editModalTitle: "تعديل عمولة المندوب والزون",
        nameField: "اسم المندوب *",
        namePlaceholder: "مثال: محمد علي",
        defaultField: "العمولة الافتراضية",
        searchPlaceholder: "ابحث باسم المندوب أو الزون أو مبلغ العمولة...",
        emptyAll: "لا يوجد مناديب مسجلون بعد",
        emptyFiltered: "لا يوجد مناديب مطابقون للبحث أو التصفية",
        overwriteLabel:
          "استبدال عمولة المندوب الموجودة في الملف (عند إلغاء التحديد تُكتب فقط في الخانات الفارغة أو 0)",
        deleteTitle: "تأكيد مسح عمولة المندوب",
        deleteDescPrefix: "هل أنت متأكد من مسح العمولة الافتراضية وأسعار الزون للمندوب",
      }
    : {
        entitySingular: "راسل",
        entityPlural: "الراسلين",
        entityAll: "كل الراسلين",
        valueLabel: "مبلغ الشحن",
        defaultValueLabel: "الشحن الافتراضي",
        columnName: "الشحن",
        addBtn: "إضافة راسل",
        addModalTitle: "إضافة راسل جديد",
        editModalTitle: "تعديل أسعار الشحن والزون",
        nameField: "اسم الراسل *",
        namePlaceholder: "مثال: شركة النور",
        defaultField: "مبلغ الشحن الافتراضي",
        searchPlaceholder: "ابحث باسم الراسل أو الزون أو مبلغ الشحن...",
        emptyAll: "لا يوجد راسلون مسجلون بعد",
        emptyFiltered: "لا يوجد راسلون مطابقون للبحث أو التصفية",
        overwriteLabel:
          "استبدال قيمة الشحن الموجودة في الملف (عند إلغاء التحديد يُكتب فقط في الخانات الفارغة أو 0)",
        deleteTitle: "تأكيد مسح أسعار الشحن",
        deleteDescPrefix: "هل أنت متأكد من مسح مبلغ الشحن الافتراضي وأسعار الزون للراسل",
      };

  const loadAllFromDb = useCallback(async () => {
    setIsLoadingDb(true);
    try {
      const [sendersResult, repsResult] = await Promise.all([
        fetchSendersAndZonesFromSupabase(),
        fetchRepsAndZonesFromSupabase(),
      ]);
      setDbSenders(sendersResult.senders);
      setDbZonesBySender(sendersResult.zonesBySender);
      setDbReps(repsResult.reps);
      setDbZonesByRep(repsResult.zonesByRep);
    } finally {
      setIsLoadingDb(false);
    }
  }, []);

  useEffect(() => {
    loadAllFromDb();
  }, [loadAllFromDb]);

  // Close modals on Escape key (mirrors AccountsPage)
  useEffect(() => {
    if (!isFormOpen && !pendingDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingDelete) setPendingDelete(null);
        else if (isFormOpen && !isSavingForm) closeFormModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFormOpen, pendingDelete, isSavingForm]);

  // Count shipments and collect zones from currently loaded view
  const buildItems = useCallback(
    (
      field: "sender" | "rep",
      dbNames: string[],
      dbZones: Record<string, string[]>,
      rateMap: SenderShippingMap
    ): EntityRowItem[] => {
      const map = new Map<
        string,
        {
          key: string;
          name: string;
          loadedCount: number;
          isManual: boolean;
          zonesMap: Map<string, { name: string; isManual: boolean }>;
        }
      >();

      const upsertEntity = (rawName: string, count = 0, isManual = false) => {
        const name = rawName.trim();
        if (!name) return "";
        const key = normalizeSenderKey(name);
        if (!key) return "";
        const saved = rateMap[key];
        const existing = map.get(key);
        if (existing) {
          existing.loadedCount += count;
          if (!isManual) existing.isManual = false;
        } else {
          map.set(key, {
            key,
            name: saved?.name || name,
            loadedCount: count,
            isManual,
            zonesMap: new Map(),
          });
        }
        return key;
      };

      const addZone = (
        entityKey: string,
        rawZone: string,
        isManual: boolean,
        storedKey?: string
      ) => {
        const entry = map.get(entityKey);
        if (!entry) return;
        const trimmed = String(rawZone ?? "").trim();
        const zKey = resolveZoneKey(trimmed, storedKey);
        if (!zKey) return;
        const zName = zKey === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : trimmed;
        const existingZ = entry.zonesMap.get(zKey);
        if (existingZ) {
          if (!isManual) existingZ.isManual = false;
        } else {
          entry.zonesMap.set(zKey, { name: zName, isManual });
        }
      };

      for (const inv of invoices) {
        const rawName = String(inv[field] || "").trim();
        if (!rawName) continue;
        const eKey = upsertEntity(rawName, 1, false);
        addZone(eKey, String(inv.zone ?? ""), false);
      }

      dbNames.forEach((name) => upsertEntity(name, 0, false));

      Object.keys(dbZones).forEach((eKey) => {
        const zones = dbZones[eKey];
        if (!Array.isArray(zones)) return;
        zones.forEach((zName) => addZone(eKey, zName, false));
      });

      Object.keys(rateMap).forEach((k) => {
        const entry = rateMap[k];
        if (!entry) return;
        const eKey = upsertEntity(entry.name, 0, true);
        if (entry.zoneRates) {
          Object.keys(entry.zoneRates).forEach((zKey) => {
            const zEntry = entry.zoneRates?.[zKey];
            if (zEntry) addZone(eKey, zEntry.name, true, zKey);
          });
        }
      });

      return Array.from(map.values())
        .map((entry) => {
          const saved = rateMap[entry.key];
          const zones: EntityZoneItem[] = Array.from(entry.zonesMap.entries())
            .map(([zKey, zInfo]) => ({
              key: zKey,
              name:
                zKey === EMPTY_ZONE_KEY
                  ? EMPTY_ZONE_LABEL
                  : saved?.zoneRates?.[zKey]?.name || zInfo.name,
              customAmount: saved?.zoneRates?.[zKey]?.amount ?? "",
              isManual: zInfo.isManual,
            }))
            .sort((a, b) => {
              const aSet = a.customAmount !== "" ? 0 : 1;
              const bSet = b.customAmount !== "" ? 0 : 1;
              if (aSet !== bSet) return aSet - bSet;
              const aEmpty = a.key === EMPTY_ZONE_KEY ? 1 : 0;
              const bEmpty = b.key === EMPTY_ZONE_KEY ? 1 : 0;
              if (aEmpty !== bEmpty) return aEmpty - bEmpty;
              return a.name.localeCompare(b.name, "ar");
            });

          return {
            key: entry.key,
            name: entry.name,
            loadedCount: entry.loadedCount,
            defaultAmount: saved?.amount ?? "",
            zones,
            customZonesCount: zones.filter((z) => z.customAmount !== "").length,
            hasAnyRate: hasConfiguredRate(saved),
            isManual: entry.isManual,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "ar"));
    },
    [invoices]
  );

  const senderItems = useMemo(
    () => buildItems("sender", dbSenders, dbZonesBySender, rates),
    [buildItems, dbSenders, dbZonesBySender, rates]
  );

  const repItems = useMemo(
    () => buildItems("rep", dbReps, dbZonesByRep, repRates),
    [buildItems, dbReps, dbZonesByRep, repRates]
  );

  const allItems = isRepMode ? repItems : senderItems;

  const stats = useMemo(() => {
    const configured = allItems.filter((s) => s.hasAnyRate).length;
    return {
      total: allItems.length,
      configured,
      unconfigured: allItems.length - configured,
    };
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = normalizeSenderKey(searchQuery);
    return allItems.filter((s) => {
      if (statusFilter === "configured" && !s.hasAnyRate) return false;
      if (statusFilter === "unconfigured" && s.hasAnyRate) return false;
      if (!q) return true;
      const matchesZone = s.zones.some((z) => normalizeZoneKey(z.name).includes(q));
      return (
        normalizeSenderKey(s.name).includes(q) ||
        s.defaultAmount.includes(searchQuery.trim()) ||
        matchesZone
      );
    });
  }, [allItems, searchQuery, statusFilter]);

  const groupedSections = useMemo(() => {
    const configuredList = filteredItems.filter((s) => s.hasAnyRate);
    const unconfiguredList = filteredItems.filter((s) => !s.hasAnyRate);
    const sections: Array<{
      id: "configured" | "unconfigured";
      label: string;
      badgeClass: string;
      items: EntityRowItem[];
    }> = [];

    if (configuredList.length > 0) {
      sections.push({
        id: "configured",
        label: "محدد السعر",
        badgeClass:
          "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
        items: configuredList,
      });
    }
    if (unconfiguredList.length > 0) {
      sections.push({
        id: "unconfigured",
        label: "بدون سعر محدد",
        badgeClass:
          "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
        items: unconfiguredList,
      });
    }
    return sections;
  }, [filteredItems]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormName("");
    setFormAmount("");
    setFormZones([]);
    setSelectedZoneKeys(new Set());
    setBulkZoneAmount("");
    setNewZoneName("");
    setNewZoneAmount("");
    setApplyToActive(true);
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditModal = (item: EntityRowItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormAmount(item.defaultAmount);
    setFormZones(
      item.zones.map((z) => ({
        key: z.key,
        name: z.name,
        amount: z.customAmount,
        isManual: z.isManual,
      }))
    );
    setSelectedZoneKeys(new Set());
    setBulkZoneAmount("");
    setNewZoneName("");
    setNewZoneAmount("");
    setApplyToActive(true);
    setFormError("");
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (isSavingForm) return;
    setIsFormOpen(false);
    setEditingItem(null);
    setFormName("");
    setFormAmount("");
    setFormZones([]);
    setSelectedZoneKeys(new Set());
    setBulkZoneAmount("");
    setNewZoneName("");
    setNewZoneAmount("");
    setApplyToActive(true);
    setFormError("");
  };

  const toggleZoneSelection = (zoneKey: string) => {
    setSelectedZoneKeys((prev) => {
      const next = new Set(prev);
      if (next.has(zoneKey)) next.delete(zoneKey);
      else next.add(zoneKey);
      return next;
    });
  };

  const allZonesSelected =
    formZones.length > 0 && selectedZoneKeys.size === formZones.length;

  const toggleSelectAllZones = () => {
    if (allZonesSelected) {
      setSelectedZoneKeys(new Set());
    } else {
      setSelectedZoneKeys(new Set(formZones.map((z) => z.key)));
    }
  };

  const handleApplyBulkToSelectedZones = () => {
    setFormError("");
    if (selectedZoneKeys.size === 0) {
      setFormError("اختر زون واحدًا أو أكثر أولاً لتطبيق السعر الموحّد.");
      return;
    }
    const raw = bulkZoneAmount.trim();
    if (!raw) {
      // Allow clearing selected zones if input is intentionally empty? Better require a number for clarity
      setFormError("اكتب مبلغًا لتطبيقه على المناطق المحددة.");
      return;
    }
    const parsed = parseShippingAmount(raw);
    if (parsed === null) {
      setFormError("يرجى إدخال مبلغ صحيح (رقم موجب أو صفر).");
      return;
    }

    setFormZones((prev) =>
      prev.map((z) => (selectedZoneKeys.has(z.key) ? { ...z, amount: parsed } : z))
    );
    const appliedCount = selectedZoneKeys.size;
    setSelectedZoneKeys(new Set());
    setBulkZoneAmount("");
    onShowToast(
      `تم تطبيق مبلغ (${parsed}) على ${formatEnglishNumber(appliedCount)} زون — اضغط «حفظ التعديلات» لاعتماد الحفظ.`
    );
  };

  const handleAddDraftZone = () => {
    setFormError("");
    const zName = newZoneName.trim();
    if (!zName) {
      setFormError("يرجى إدخال اسم الزون / المنطقة أولاً.");
      return;
    }
    const zKey = resolveZoneKey(zName);
    if (!zKey) {
      setFormError("اسم الزون غير صالح.");
      return;
    }
    const displayName = zKey === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : zName;
    const parsed = newZoneAmount.trim() ? parseShippingAmount(newZoneAmount) : "";
    if (newZoneAmount.trim() && parsed === null) {
      setFormError("يرجى إدخال مبلغ صحيح للزون.");
      return;
    }

    setFormZones((prev) => {
      const idx = prev.findIndex((z) => z.key === zKey);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], name: displayName, amount: parsed ?? "" };
        return copy;
      }
      return [{ key: zKey, name: displayName, amount: parsed ?? "", isManual: true }, ...prev];
    });
    setNewZoneName("");
    setNewZoneAmount("");
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingForm) return;
    setFormError("");

    const cleanName = formName.trim();
    if (!cleanName) {
      setFormError(`يرجى إدخال اسم ال${labels.entitySingular}.`);
      return;
    }

    const key = editingItem ? editingItem.key : normalizeSenderKey(cleanName);
    if (!key) {
      setFormError(`اسم ال${labels.entitySingular} غير صالح.`);
      return;
    }

    let defaultAmount = "";
    if (formAmount.trim()) {
      const parsedDefault = parseShippingAmount(formAmount);
      if (parsedDefault === null) {
        setFormError(`يرجى إدخال قيمة صحيحة لـ ${labels.defaultValueLabel} (رقم موجب أو صفر).`);
        return;
      }
      defaultAmount = parsedDefault;
    }

    const zoneRates: Record<string, ZoneShippingRateEntry> = {};
    for (const z of formZones) {
      const raw = z.amount.trim();
      if (!raw) continue;
      const parsedZ = parseShippingAmount(raw);
      if (parsedZ === null) {
        setFormError(`المبلغ للزون «${z.name}» غير صحيح.`);
        return;
      }
      zoneRates[z.key] = {
        name: z.key === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : z.name,
        amount: parsedZ,
      };
    }

    if (newZoneName.trim() && newZoneAmount.trim()) {
      const zKey = resolveZoneKey(newZoneName);
      const parsedZ = parseShippingAmount(newZoneAmount);
      if (zKey && parsedZ !== null) {
        zoneRates[zKey] = {
          name: zKey === EMPTY_ZONE_KEY ? EMPTY_ZONE_LABEL : newZoneName.trim(),
          amount: parsedZ,
        };
      }
    }

    const hasZones = Object.keys(zoneRates).length > 0;
    if (defaultAmount === "" && !hasZones) {
      if (editingItem && currentRates[editingItem.key]) {
        const next = { ...currentRates };
        delete next[editingItem.key];
        updateCurrentRates(next);
        onShowToast(`تم مسح الأسعار لـ «${cleanName}»`);
        closeFormModal();
        return;
      }
      setFormError("يرجى إدخال مبلغ افتراضي أو سعر لزون واحد على الأقل.");
      return;
    }

    const nextEntry: SenderShippingRateEntry = {
      name: cleanName,
      amount: defaultAmount,
      ...(hasZones ? { zoneRates } : {}),
      updatedAt: Date.now(),
    };

    updateCurrentRates({
      ...currentRates,
      [key]: nextEntry,
    });

    if (applyToActive) {
      setIsSavingForm(true);
      try {
        const result = await applyRateEntryToActiveInvoices(activeMode, key, nextEntry);
        if (result.updatedById.size > 0) {
          onApplyRateUpdatesToActive?.(activeMode, result.updatedById);
        }

        if (result.error) {
          onShowToast(
            `تم حفظ ${labels.valueLabel} لـ «${cleanName}» للمستقبل، لكن تعذر تحديث بعض الشحنات النشطة: ${result.error}`
          );
        } else if (result.updatedCount > 0) {
          onShowToast(
            `تم حفظ ${labels.valueLabel} لـ «${cleanName}» وتحديث ${formatEnglishNumber(
              result.updatedCount
            )} شحنة في اليوميات النشطة (لم تتأثر اليوميات المؤرشفة).`
          );
        } else {
          onShowToast(
            `تم حفظ ${labels.valueLabel} لـ «${cleanName}» — سيُطبق على اليوميات النشطة والمستقبلية (لا توجد شحنات نشطة تحتاج للتحديث الآن).`
          );
        }
      } finally {
        setIsSavingForm(false);
        setIsFormOpen(false);
        setEditingItem(null);
        setFormName("");
        setFormAmount("");
        setFormZones([]);
        setSelectedZoneKeys(new Set());
        setBulkZoneAmount("");
        setNewZoneName("");
        setNewZoneAmount("");
        setApplyToActive(true);
        setFormError("");
      }
      return;
    }

    onShowToast(
      editingItem
        ? `تم حفظ ${labels.valueLabel} لـ «${cleanName}» لليوميات المستقبلية فقط`
        : `تم إضافة «${cleanName}» بنجاح لليوميات المستقبلية فقط`
    );
    closeFormModal();
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (currentRates[pendingDelete.key]) {
      const next = { ...currentRates };
      delete next[pendingDelete.key];
      updateCurrentRates(next);
      onShowToast(`تم مسح ${labels.valueLabel} لـ «${pendingDelete.name}»`);
    }
    setPendingDelete(null);
  };

  return (
    <div className="flex-1 p-4 flex flex-col gap-3 max-w-[1440px] w-full mx-auto" dir="rtl">
      {/* Top Toolbar Card (mirrors AccountsPage) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                الأسعار والعمولات
              </h1>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                تحديد مبلغ «الشحن» للراسلين وقيمة «عمولة المندوب» للمناديب (افتراضي أو حسب الزون) لتُكتب تلقائيًا عند رفع ملف إكسل أو إضافة شحنات جديدة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                الكل: {formatEnglishNumber(stats.total)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 font-mono tabular-nums">
                محدد: {formatEnglishNumber(stats.configured)}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 font-mono tabular-nums">
                بدون سعر: {formatEnglishNumber(stats.unconfigured)}
              </span>
            </div>

            <button
              type="button"
              onClick={loadAllFromDb}
              disabled={isLoadingDb}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              title="تحديث القائمة والزون"
              aria-label="تحديث"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingDb ? "animate-spin text-blue-600" : ""}`} />
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{labels.addBtn}</span>
            </button>
          </div>
        </div>

        {/* Section Switcher: Senders Shipping / Reps Commission */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
            role="tablist"
            aria-label="اختيار نوع الأسعار"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "senders"}
              onClick={() => {
                setActiveMode("senders");
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeMode === "senders"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700"
              }`}
            >
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span>شحن الراسلين</span>
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums leading-none ${
                  activeMode === "senders"
                    ? "bg-white/25 text-white"
                    : "bg-slate-200/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                }`}
              >
                {formatEnglishNumber(senderItems.length)}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "reps"}
              onClick={() => {
                setActiveMode("reps");
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeMode === "reps"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700"
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>عمولة المناديب</span>
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums leading-none ${
                  activeMode === "reps"
                    ? "bg-white/25 text-white"
                    : "bg-slate-200/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                }`}
              >
                {formatEnglishNumber(repItems.length)}
              </span>
            </button>
          </div>

          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            يُكتب تلقائيًا داخل عمود:{" "}
            <strong className="text-slate-800 dark:text-slate-200">«{labels.columnName}»</strong>
          </span>
        </div>

        {/* Search & Filter Buttons (mirrors AccountsPage) */}
        <div className="flex flex-col gap-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-700">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={labels.searchPlaceholder}
                className="w-full pr-9 pl-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
              />
            </div>

            {/* Status Filter Buttons */}
            <div
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              role="group"
              aria-label="تصفية حسب حالة التسعير"
            >
              {(
                [
                  {
                    value: "all",
                    label: labels.entityAll,
                    count: stats.total,
                    activeCls: "bg-blue-600 text-white shadow-sm",
                  },
                  {
                    value: "configured",
                    label: "محدد السعر",
                    count: stats.configured,
                    activeCls: "bg-emerald-600 text-white shadow-sm",
                  },
                  {
                    value: "unconfigured",
                    label: "بدون سعر",
                    count: stats.unconfigured,
                    activeCls: "bg-amber-600 text-white shadow-sm",
                  },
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
                        : "text-slate-600 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums leading-none ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-200"
                      }`}
                    >
                      {formatEnglishNumber(opt.count)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={currentOptions.overwriteExisting}
                onChange={(e) =>
                  updateCurrentOptions({
                    ...currentOptions,
                    overwriteExisting: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 dark:bg-slate-950 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span>{labels.overwriteLabel}</span>
            </label>

            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
              تُحفظ الأسعار محليًا على هذا الجهاز (سعر الزون له الأولوية على الافتراضي)
            </span>
          </div>
        </div>
      </div>

      {/* Cards Grid Separated by Pricing Status (mirrors AccountsPage) */}
      <div className="flex-1 flex flex-col gap-4">
        {isLoadingDb && allItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm py-16 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-200">
            <Loader2 className="w-8 h-8 text-blue-600 dark:text-blue-400 animate-spin" />
            <p className="text-xs font-extrabold">جاري تحميل البيانات والزون من قاعدة البيانات...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm py-14 px-6 flex flex-col items-center justify-center gap-2 text-center">
            {isRepMode ? (
              <Users className="w-10 h-10 text-slate-300 dark:text-slate-600" />
            ) : (
              <Truck className="w-10 h-10 text-slate-300 dark:text-slate-600" />
            )}
            <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
              {allItems.length === 0 ? labels.emptyAll : labels.emptyFiltered}
            </h3>
          </div>
        ) : (
          groupedSections.map((section) => (
            <section
              key={section.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
            >
              {/* Group Header */}
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold ${section.badgeClass}`}
                  >
                    {isRepMode ? (
                      <Users className="w-3.5 h-3.5" />
                    ) : (
                      <Truck className="w-3.5 h-3.5" />
                    )}
                    <span>{section.label}</span>
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-100 text-[11px] font-mono font-extrabold tabular-nums">
                  {formatEnglishNumber(section.items.length)} {labels.entitySingular}
                </span>
              </div>

              {/* Separated Cards Grid */}
              <div className="p-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {section.items.map((item) => {
                  const hasDefault = item.defaultAmount !== "";
                  return (
                    <div
                      key={item.key}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 flex flex-col gap-3 hover:border-blue-300 dark:hover:border-blue-500 shadow-sm transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                            {isRepMode ? (
                              <UserRound className="w-4 h-4" />
                            ) : (
                              <Store className="w-4 h-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                                {item.name}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] font-bold text-slate-500 dark:text-slate-300">
                              {item.loadedCount > 0
                                ? `${formatEnglishNumber(item.loadedCount)} شحنة في العرض الحالي`
                                : item.isManual
                                ? "مضاف يدويًا"
                                : "من قاعدة البيانات"}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-extrabold shrink-0 ${
                            item.hasAnyRate
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900 dark:text-emerald-200 dark:border-emerald-700"
                              : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900 dark:text-amber-200 dark:border-amber-700"
                          }`}
                        >
                          {item.hasAnyRate ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{item.hasAnyRate ? "محدد" : "غير محدد"}</span>
                        </span>
                      </div>

                      {/* Default Rate Info Box */}
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-200 shrink-0">
                          <Banknote className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" />
                          <span>{labels.defaultValueLabel}:</span>
                        </span>
                        <span
                          className={`font-mono font-black tabular-nums ${
                            hasDefault
                              ? "text-emerald-600 dark:text-emerald-300"
                              : "text-slate-400 dark:text-slate-400"
                          }`}
                        >
                          {hasDefault ? item.defaultAmount : "غير محدد"}
                        </span>
                      </div>

                      {/* Zones List inside each card */}
                      <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-700 dark:text-slate-100">
                            <MapPin className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" />
                            <span>قائمة الزون</span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-mono font-extrabold tabular-nums">
                            {formatEnglishNumber(item.zones.length)} زون
                            {item.customZonesCount > 0
                              ? ` · ${formatEnglishNumber(item.customZonesCount)} مخصص`
                              : ""}
                          </span>
                        </div>

                        {item.zones.length === 0 ? (
                          <div className="px-2.5 py-2 text-[11px] font-semibold text-slate-400 dark:text-slate-400">
                            لا توجد مناطق مسجلة — اضغط «تعديل» لإضافة زون بسعر مختلف.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-36 overflow-y-auto sidebar-filters-scroll">
                            {item.zones.map((zone) => (
                              <div
                                key={zone.key}
                                className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] hover:bg-slate-50 dark:hover:bg-slate-800"
                              >
                                <span
                                  className={`font-bold truncate ${
                                    zone.key === EMPTY_ZONE_KEY
                                      ? "text-amber-700 dark:text-amber-300"
                                      : "text-slate-700 dark:text-slate-100"
                                  }`}
                                >
                                  {zone.name}
                                </span>
                                <span
                                  className={`font-mono font-extrabold tabular-nums shrink-0 ${
                                    zone.customAmount !== ""
                                      ? "text-emerald-600 dark:text-emerald-300"
                                      : "text-slate-400 dark:text-slate-400"
                                  }`}
                                >
                                  {zone.customAmount !== ""
                                    ? zone.customAmount
                                    : hasDefault
                                    ? `افتراضي (${item.defaultAmount})`
                                    : "غير محدد"}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-auto pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-600 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          title="تعديل السعر الافتراضي وأسعار الزون"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{item.hasAnyRate ? "تعديل" : "تحديد السعر"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!item.hasAnyRate) return;
                            setPendingDelete(item);
                          }}
                          disabled={!item.hasAnyRate}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-700 bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          title="مسح الأسعار"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>مسح</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Add / Edit Modal with Multi-Zone Bulk Apply (mirrors AccountsPage) */}
      {isFormOpen && (
        <div
          className="fixed inset-0 bg-black/75 z-[130] flex items-center justify-center p-4"
          dir="rtl"
          onClick={closeFormModal}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                {editingItem ? (
                  <>
                    <Pencil className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>{labels.editModalTitle}</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>{labels.addModalTitle}</span>
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-5 space-y-4 text-xs overflow-y-auto sidebar-filters-scroll">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-700 text-rose-700 dark:text-rose-200 font-bold flex items-start gap-2 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-extrabold text-slate-700 dark:text-slate-100">
                    {labels.nameField}
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => {
                      setFormName(e.target.value);
                      setFormError("");
                    }}
                    readOnly={Boolean(editingItem && !editingItem.isManual)}
                    placeholder={labels.namePlaceholder}
                    required
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 read-only:opacity-80"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-extrabold text-slate-700 dark:text-slate-100">
                    {labels.defaultField}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={formAmount}
                    onChange={(e) => {
                      setFormAmount(e.target.value);
                      setFormError("");
                    }}
                    placeholder={isRepMode ? "25" : "50"}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Per-zone pricing section with multi-zone bulk apply */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-800 dark:text-white">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{labels.valueLabel} حسب الزون</span>
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-300">
                    حدد أكثر من زون لتطبيق سعر موحّد دفعة واحدة
                  </span>
                </div>

                {/* Add custom zone row */}
                <div className="p-3 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2 bg-white dark:bg-slate-800">
                  <input
                    type="text"
                    value={newZoneName}
                    onChange={(e) => {
                      setNewZoneName(e.target.value);
                      setFormError("");
                    }}
                    placeholder="اسم زون جديد (مثال: التجمع)"
                    className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={newZoneAmount}
                    onChange={(e) => {
                      setNewZoneAmount(e.target.value);
                      setFormError("");
                    }}
                    placeholder="السعر"
                    className="w-24 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddDraftZone}
                    className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة زون</span>
                  </button>
                </div>

                {/* Multi-zone Bulk Apply Bar */}
                {formZones.length > 0 && (
                  <div className="p-2.5 border-b border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleSelectAllZones}
                      className="px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-700 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-200 font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                    >
                      {allZonesSelected ? (
                        <CheckSquare className="w-3.5 h-3.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {allZonesSelected
                          ? "إلغاء تحديد الكل"
                          : `تحديد الكل (${formatEnglishNumber(formZones.length)})`}
                      </span>
                    </button>

                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={bulkZoneAmount}
                      onChange={(e) => {
                        setBulkZoneAmount(e.target.value);
                        setFormError("");
                      }}
                      placeholder="المبلغ الموحّد"
                      aria-label="المبلغ الموحّد للمناطق المحددة"
                      className="w-28 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-600 text-slate-900 dark:text-white placeholder:text-slate-400 font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                    />

                    <button
                      type="button"
                      onClick={handleApplyBulkToSelectedZones}
                      disabled={selectedZoneKeys.size === 0}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        تطبيق على المحدد ({formatEnglishNumber(selectedZoneKeys.size)})
                      </span>
                    </button>
                  </div>
                )}

                {/* Existing zones list with checkboxes */}
                {formZones.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 dark:text-slate-300 font-semibold">
                    لا توجد مناطق مضافة بعد. يمكنك إضافة زون من الأعلى.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-700 max-h-56 overflow-y-auto sidebar-filters-scroll">
                    {formZones.map((zone) => {
                      const isChecked = selectedZoneKeys.has(zone.key);
                      return (
                        <div
                          key={zone.key}
                          className={`px-3.5 py-2 flex items-center gap-2.5 transition-colors ${
                            isChecked
                              ? "bg-blue-50 dark:bg-blue-950"
                              : "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleZoneSelection(zone.key)}
                            aria-label={`تحديد الزون ${zone.name}`}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 dark:bg-slate-950 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                          />
                          <span
                            onClick={() => toggleZoneSelection(zone.key)}
                            className={`flex-1 font-bold truncate cursor-pointer select-none ${
                              zone.key === EMPTY_ZONE_KEY
                                ? "text-amber-700 dark:text-amber-300"
                                : "text-slate-800 dark:text-slate-100"
                            }`}
                          >
                            {zone.name}
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            dir="ltr"
                            value={zone.amount}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormZones((prev) =>
                                prev.map((z) =>
                                  z.key === zone.key ? { ...z, amount: val } : z
                                )
                              );
                              setFormError("");
                            }}
                            placeholder={
                              formAmount.trim() ? `افتراضي (${formAmount.trim()})` : "السعر"
                            }
                            aria-label={`${labels.valueLabel} للزون ${zone.name}`}
                            className="w-28 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 font-mono font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setFormZones((prev) =>
                                prev.filter((z) => z.key !== zone.key)
                              );
                              setSelectedZoneKeys((prev) => {
                                if (!prev.has(zone.key)) return prev;
                                const next = new Set(prev);
                                next.delete(zone.key);
                                return next;
                              });
                            }}
                            title={zone.isManual ? "حذف الزون" : "مسح سعر الزون"}
                            aria-label={`مسح الزون ${zone.name}`}
                            className="p-1.5 rounded-lg text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyToActive}
                  disabled={isSavingForm}
                  onChange={(e) => setApplyToActive(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-emerald-400 dark:border-emerald-600 dark:bg-slate-950 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                />
                <span className="font-bold leading-relaxed">
                  تطبيق التعديل على جميع اليوميات النشطة لهذا ال{labels.entitySingular} والمستقبلية (لن تتأثر اليوميات المؤرشفة)
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={isSavingForm}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-100 font-extrabold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSavingForm}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSavingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isSavingForm
                      ? "جاري التطبيق على اليوميات النشطة..."
                      : editingItem
                      ? "حفظ التعديلات"
                      : labels.addBtn}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal (mirrors AccountsPage) */}
      {pendingDelete && (
        <div
          className="fixed inset-0 bg-black/75 z-[135] flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950 border border-transparent dark:border-rose-800 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {labels.deleteTitle}
                </h3>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  {labels.deleteDescPrefix}{" "}
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    «{pendingDelete.name}»
                  </span>
                  ؟
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-100 text-xs font-extrabold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <span>تأكيد المسح</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
