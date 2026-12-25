import React from "react";
import { QrCode, X, ArrowUpRight, Smartphone } from "lucide-react";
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
  qrDataUrl,
  copyQrSessionUrlSimulation,
  qrCompanionConnected,
  simulateMobileScan,
  qrError,
  setQrError,
  qrSuccess,
  qrScannedRows,
}) => {
  if (!isOpen) return null;

  const handleClose = () => {
    setQrSessionActive(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur shadow-2xl z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-500" />
              برنامج QR مسح بالموبايل لوكالة الشحن
            </h3>
          </div>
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

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto">
          
          {/* Setup column */}
          <div className="md:col-span-4 space-y-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 mb-3">إعداد جلسة المندوب</h4>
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
                    onClick={startVirtualQrSession}
                    className="w-full py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition"
                  >
                    بدء وتفعيل جلسة المندوب
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 rounded-xl text-center font-bold text-xs">
                      الجلسة نشطة ومستعدة للاستلام
                    </div>
                    <button
                      onClick={() => setQrSessionActive(false)}
                      className="w-full py-2 bg-rose-600 text-white text-xs font-bold rounded-xl hover:bg-rose-700 transition"
                    >
                      إغلاق الجلسة
                    </button>
                  </div>
                )}
              </div>
            </div>

            {qrSessionActive && (
              <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800 text-center space-y-3">
                <div className="mx-auto w-40 h-40 bg-white dark:bg-slate-950 p-2 rounded-xl border border-slate-300 dark:border-slate-800 flex items-center justify-center overflow-hidden">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="QR Scanner Link" className="w-36 h-36 object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <QrCode className="w-32 h-32 text-slate-900 dark:text-white animate-pulse" />
                  )}
                </div>
                <p className="text-[10px] text-slate-500">امسح الكود عبر كاميرا موبايل المندوب لفتح شاشة التوزيع المربوطة</p>
                <button
                  onClick={copyQrSessionUrlSimulation}
                  className="text-blue-500 text-xs font-bold hover:underline flex items-center justify-center gap-1 w-full"
                >
                  نسخ رابط جلسة الموبايل
                  <ArrowUpRight className="w-4.5 h-4.5" />
                </button>
              </div>
            )}
          </div>

          {/* Scanned & assigned list preview in the QR modal */}
          <div className="md:col-span-8 flex flex-col min-h-[300px]">
            <div className="flex-1 flex flex-col p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
                <div>
                  <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">بوابة محاكاة مسح الأكواد</h4>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold">
                  <Smartphone className="w-4 h-4 text-emerald-500" />
                  الموبايل: <span className={qrCompanionConnected ? "text-emerald-500" : "text-slate-400"}>{qrCompanionConnected ? "متصل" : "غير متصل"}</span>
                </div>
              </div>

              {qrSessionActive ? (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Simulated scanner input */}
                  <div className="mb-4">
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">اكتب كود الشحنة أو رقم الهاتف للمسح الفوري</label>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const codeVal = String(formData.get("inputCode") || "");
                        simulateMobileScan(codeVal);
                        e.currentTarget.reset();
                      }}
                      className="flex gap-2"
                    >
                      <input
                        name="inputCode"
                        type="text"
                        placeholder="مثال: INV-1234-ABCD أو 0100223"
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl focus:outline-none dark:text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition"
                      >
                        مسح الشحنة
                      </button>
                    </form>

                    {qrError && (
                      <div className="mt-2 text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/20 dark:text-rose-450 p-2.5 rounded-xl border border-rose-200/50 dark:border-rose-950/30">
                        {qrError}
                      </div>
                    )}
                    {qrSuccess && (
                      <div className="mt-2 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-450 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-950/30">
                        {qrSuccess}
                      </div>
                    )}
                  </div>

                  {/* scans stack */}
                  <div className="flex-1 overflow-y-auto space-y-2 max-h-[300px]">
                    {qrScannedRows.length === 0 ? (
                      <div className="text-center py-10 text-slate-400 text-xs">لا يوجد شحنات ممسوحة حتى الآن في هذه الجلسة.</div>
                    ) : (
                      qrScannedRows.map((row) => (
                        <div key={row._id} className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl flex items-center justify-between text-xs">
                          <div>
                            <span className="font-extrabold text-slate-800 dark:text-white block">{row.customerName}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">المنطقة: {row.zone} | الهاتف: {row.phone}</span>
                          </div>
                          <div className="text-left">
                            <span className="font-mono text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md block">
                              {row.code}
                            </span>
                            <span className="text-[9px] text-amber-600 block mt-1 font-bold">تم الإسناد إلى {qrRepName}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
                  برجاء تفعيل الجلسة وكتابة اسم المندوب لعرض شاشة مسح القيود والمحاكاة.
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
