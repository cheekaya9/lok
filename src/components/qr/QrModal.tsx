import React, { useEffect, useRef, useState } from "react";
import {
  ScanBarcode,
  X,
  Usb,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { InvoiceRow } from "../../types";
import { RepAccountDropdown } from "../ui/RepAccountDropdown";
import type { UserAccountRow } from "../../utils/accountsApi";

interface QrModalProps {
  isOpen: boolean;
  onClose: () => void;
  qrRepName: string;
  setQrRepName: (name: string) => void;
  setQrSessionActive: (active: boolean) => void;
  qrSessionActive: boolean;
  repAccounts: UserAccountRow[];
  isLoadingRepAccounts: boolean;
  repAccountsError: string;
  onRefreshRepAccounts: () => void;
  canCreateRepAccount: boolean;
  onOpenCreateRep: (initialName: string) => void;
  startVirtualQrSession: () => void;
  qrDataUrl: string;
  copyQrSessionUrlSimulation: () => void;
  qrCompanionConnected: boolean;
  simulateMobileScan: (codeVal: string) => void;
  qrError: string;
  setQrError: (error: string) => void;
  qrSuccess: string;
  qrScannedRows: InvoiceRow[];
}

function playScannerBeep(kind: "success" | "error") {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.13);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.26);
    }

    osc.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // Ignore audio errors if blocked by browser policy
  }
}

export const QrModal: React.FC<QrModalProps> = ({
  isOpen,
  onClose,
  qrRepName,
  setQrRepName,
  setQrSessionActive,
  qrSessionActive,
  repAccounts,
  isLoadingRepAccounts,
  repAccountsError,
  onRefreshRepAccounts,
  canCreateRepAccount,
  onOpenCreateRep,
  startVirtualQrSession,
  simulateMobileScan,
  qrError,
  setQrError,
  qrSuccess,
  qrScannedRows,
}) => {
  const scannerInputRef = useRef<HTMLInputElement | null>(null);
  const [scanValue, setScanValue] = useState<string>("");
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem("fatori_scanner_sound") !== "false";
    } catch {
      return true;
    }
  });
  const [lastFeedbackKey, setLastFeedbackKey] = useState<string>("");

  const focusScannerInput = () => {
    window.setTimeout(() => {
      scannerInputRef.current?.focus();
    }, 30);
  };

  useEffect(() => {
    if (!isOpen) return;
    if (qrSessionActive) {
      focusScannerInput();
    }
  }, [isOpen, qrSessionActive]);

  useEffect(() => {
    if (!isOpen || !qrSessionActive) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const active = document.activeElement as HTMLElement | null;
      if (active === scannerInputRef.current) return;

      const tag = active?.tagName?.toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active?.isContentEditable) {
        return;
      }

      if (e.key.length === 1) {
        e.preventDefault();
        setScanValue((prev) => prev + e.key);
        scannerInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [isOpen, qrSessionActive]);

  useEffect(() => {
    if (!soundEnabled || !isOpen || !qrSessionActive) return;
    if (qrSuccess) {
      const key = `ok:${qrSuccess}:${qrScannedRows.length}`;
      if (key !== lastFeedbackKey) {
        setLastFeedbackKey(key);
        playScannerBeep("success");
      }
    } else if (qrError) {
      const key = `err:${qrError}`;
      if (key !== lastFeedbackKey) {
        setLastFeedbackKey(key);
        playScannerBeep("error");
      }
    }
  }, [qrSuccess, qrError, qrScannedRows.length, soundEnabled, isOpen, qrSessionActive, lastFeedbackKey]);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("fatori_scanner_sound", String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    if (qrSessionActive) focusScannerInput();
  };

  if (!isOpen) return null;

  const handleClose = () => {
    setQrSessionActive(false);
    setScanValue("");
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = scanValue.trim();
    if (!cleaned) {
      focusScannerInput();
      return;
    }
    simulateMobileScan(cleaned);
    setScanValue("");
    focusScannerInput();
  };

  return (
    <div className="fixed inset-0 bg-black/68 shadow-2xl z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ScanBarcode className="w-5 h-5 text-emerald-500" />
              مسح الباركود و QR عبر جهاز الكمبيوتر
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? "كتم صوت المسح" : "تشغيل صوت المسح"}
              aria-label={soundEnabled ? "كتم صوت المسح" : "تشغيل صوت المسح"}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="إغلاق"
              title="إغلاق"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto">
          {/* Setup column */}
          <div className="md:col-span-4 space-y-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 mb-3">
                إعداد جلسة المندوب
              </h4>
              <div className="space-y-3">
                <div>
                  <RepAccountDropdown
                    value={qrRepName}
                    onChange={(name) => {
                      setQrRepName(name);
                      setQrError("");
                    }}
                    repAccounts={repAccounts}
                    isLoading={isLoadingRepAccounts}
                    error={repAccountsError}
                    onRefresh={onRefreshRepAccounts}
                    canCreateRep={canCreateRepAccount}
                    onOpenCreate={onOpenCreateRep}
                    placeholder="اختر حساب المندوب..."
                    accent="emerald"
                    placement="bottom"
                    fullWidth
                    disabled={qrSessionActive}
                  />
                </div>

                {!qrSessionActive ? (
                  <button
                    type="button"
                    onClick={startVirtualQrSession}
                    className="w-full py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition cursor-pointer"
                  >
                    بدء جلسة المسح بالاسكانر
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 rounded-xl text-center font-bold text-xs">
                      الجلسة نشطة ومستعدة للاستقبال
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setQrSessionActive(false);
                        setScanValue("");
                      }}
                      className="w-full py-2 bg-rose-600 text-white text-xs font-bold rounded-xl hover:bg-rose-700 transition cursor-pointer"
                    >
                      إغلاق الجلسة
                    </button>
                  </div>
                )}
              </div>
            </div>

            {qrSessionActive && (
              <div
                onClick={focusScannerInput}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") focusScannerInput();
                }}
                className={`p-4 rounded-2xl border text-center space-y-3 cursor-pointer transition ${
                  isInputFocused
                    ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800"
                    : "bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800"
                }`}
              >
                <div
                  className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center ${
                    isInputFocused
                      ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  <ScanBarcode className={`w-9 h-9 ${isInputFocused ? "animate-pulse" : ""}`} />
                </div>
                <div className="space-y-1">
                  <p
                    className={`text-xs font-black ${
                      isInputFocused
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {isInputFocused
                      ? "جهاز المسح جاهز للاستقبال"
                      : "اضغط هنا لتفعيل استقبال المسح"}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    وجّه قارئ الباركود/QR الموصول بالكمبيوتر نحو الشحنة؛ يتم الحفظ وإسناد المندوب تلقائيًا.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span>إجمالي الممسوح:</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">
                    {qrScannedRows.length}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Scanned & assigned list */}
          <div className="md:col-span-8 flex flex-col min-h-[300px]">
            <div className="flex-1 flex flex-col p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
                <div>
                  <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                    استقبال قارئ الباركود / QR (USB أو Bluetooth)
                  </h4>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold">
                  <Usb
                    className={`w-4 h-4 ${
                      qrSessionActive && isInputFocused
                        ? "text-emerald-500"
                        : qrSessionActive
                        ? "text-amber-500"
                        : "text-slate-400"
                    }`}
                  />
                  الحالة:{" "}
                  <span
                    className={
                      qrSessionActive && isInputFocused
                        ? "text-emerald-600 dark:text-emerald-400"
                        : qrSessionActive
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-slate-400"
                    }
                  >
                    {!qrSessionActive
                      ? "غير مفعّلة"
                      : isInputFocused
                      ? "جاهز للمسح"
                      : "في انتظار التركيز"}
                  </span>
                </div>
              </div>

              {qrSessionActive ? (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="mb-4">
                    <label
                      htmlFor="pc-scanner-input"
                      className="text-[11px] font-bold text-slate-500 block mb-1.5"
                    >
                      امسح بالاسكانر الآن (أو اكتب كود الشحنة / رقم الهاتف واضغط Enter)
                    </label>
                    <form onSubmit={handleSubmit} className="flex gap-2">
                      <input
                        id="pc-scanner-input"
                        ref={scannerInputRef}
                        type="text"
                        autoFocus
                        autoComplete="off"
                        spellCheck={false}
                        value={scanValue}
                        onChange={(e) => setScanValue(e.target.value)}
                        onFocus={() => setIsInputFocused(true)}
                        onBlur={() => setIsInputFocused(false)}
                        placeholder="جاهز لاستقبال القراءة من الجهاز..."
                        className={`flex-1 px-3 py-2.5 text-sm font-mono bg-white dark:bg-slate-950 border-2 rounded-xl focus:outline-none dark:text-white transition ${
                          isInputFocused
                            ? "border-emerald-500"
                            : "border-slate-200 dark:border-slate-800"
                        }`}
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition cursor-pointer"
                      >
                        إسناد
                      </button>
                    </form>

                    {qrError && (
                      <div className="mt-2.5 text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{qrError}</span>
                      </div>
                    )}
                    {qrSuccess && (
                      <div className="mt-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{qrSuccess}</span>
                      </div>
                    )}
                  </div>

                  {/* scans stack */}
                  <div className="flex-1 overflow-y-auto space-y-2 max-h-[300px]">
                    {qrScannedRows.length === 0 ? (
                      <div className="text-center py-10 text-slate-400 text-xs">
                        لا توجد شحنات ممسوحة حتى الآن في هذه الجلسة. وجّه الاسكانر لأول شحنة للبدء.
                      </div>
                    ) : (
                      qrScannedRows.map((row) => (
                        <div
                          key={row._id}
                          className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-extrabold text-slate-800 dark:text-white block">
                              {row.customerName}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              المنطقة: {row.zone} | الهاتف: {row.phone}
                            </span>
                          </div>
                          <div className="text-left">
                            <span className="font-mono text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 px-2 py-0.5 rounded-md block">
                              {row.code}
                            </span>
                            <span className="text-[9px] text-amber-600 dark:text-amber-400 block mt-1 font-bold">
                              تم الإسناد إلى {qrRepName}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs gap-2 py-10 text-center">
                  <ScanBarcode className="w-10 h-10 text-slate-300 dark:text-slate-700" />
                  <span>اختر المندوب واضغط «بدء جلسة المسح بالاسكانر» لبدء القراءة من الجهاز.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
