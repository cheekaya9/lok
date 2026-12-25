import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, RefreshCw, Send, ShieldAlert, Wifi, CheckCircle, List, Phone, User, AlertCircle, Sparkles } from "lucide-react";
import { formatEnglishTime } from "../utils/helpers";
import { supabase } from "../utils/supabaseClient";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface MobileScannerProps {
  session: string;
  repName: string;
}

interface ScannedItem {
  code: string;
  timestamp: string;
  status: "sending" | "success" | "failed";
  error?: string;
}

export function MobileScanner({ session, repName }: MobileScannerProps) {
  const [scannerActive, setScannerActive] = useState<boolean>(false);
  const [permissionError, setPermissionError] = useState<boolean>(false);
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>([]);
  const [manualCode, setManualCode] = useState<string>("");
  const [flashOn, setFlashOn] = useState<boolean>(false);
  const [infoMsg, setInfoMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const [desktopConnected, setDesktopConnected] = useState<boolean>(false);

  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const recentlyScannedRef = useRef<Set<string>>(new Set());
  const channelRef = useRef<RealtimeChannel | null>(null);
  const channelReadyRef = useRef<boolean>(false);
  const desktopConnectedRef = useRef<boolean>(false);
  const clientKeyRef = useRef<string>(
    "mobile-" + Math.random().toString(36).substring(2, 9)
  );
  const scanCounterRef = useRef<number>(0);

  // Clean helper messages
  const showMessage = (type: "success" | "error" | "info", text: string) => {
    setInfoMsg({ type, text });
    setTimeout(() => setInfoMsg(null), 4000);
  };

  // Connect mobile scanner to Supabase Realtime channel for this session
  useEffect(() => {
    if (!session) {
      setDesktopConnected(false);
      desktopConnectedRef.current = false;
      channelReadyRef.current = false;
      return;
    }

    const channel = supabase.channel(`qr-session:${session}`, {
      config: {
        broadcast: { self: false, ack: true },
        presence: { key: clientKeyRef.current },
      },
    });
    channelRef.current = channel;

    const syncDesktopPresence = () => {
      const state = channel.presenceState();
      const hasDesktop = Object.keys(state).some((k) => k === "desktop");
      desktopConnectedRef.current = hasDesktop;
      setDesktopConnected(hasDesktop);
    };

    channel
      .on("presence", { event: "sync" }, syncDesktopPresence)
      .on("presence", { event: "join" }, syncDesktopPresence)
      .on("presence", { event: "leave" }, syncDesktopPresence)
      .on("broadcast", { event: "pong" }, () => {
        desktopConnectedRef.current = true;
        setDesktopConnected(true);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          channelReadyRef.current = true;
          channel
            .track({
              role: "mobile",
              rep: repName,
              connectedAt: Date.now(),
            })
            .catch(() => {});
          channel
            .send({
              type: "broadcast",
              event: "ping",
              payload: { rep: repName },
            })
            .catch(() => {});
        } else if (status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          channelReadyRef.current = false;
          desktopConnectedRef.current = false;
          setDesktopConnected(false);
        }
      });

    return () => {
      channelReadyRef.current = false;
      desktopConnectedRef.current = false;
      setDesktopConnected(false);
      channel.untrack().catch(() => {});
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [session, repName]);

  // Keep a pool of recently scanned items to prevent continuous duplicate scanning
  const filterDuplicateScan = (code: string): boolean => {
    if (recentlyScannedRef.current.has(code)) {
      return false; // is duplicate
    }
    recentlyScannedRef.current.add(code);
    setTimeout(() => {
      recentlyScannedRef.current.delete(code);
    }, 4000); // 4 seconds debounce
    return true;
  };

  // Broadcast scanned item back to the desktop application session via Supabase Realtime
  const submitScannedCode = async (code: string) => {
    const cleanCode = code.trim();
    if (!cleanCode) return;

    const timestamp = formatEnglishTime(new Date());
    const itemIndex = ++scanCounterRef.current;
    const itemId = `${itemIndex}_${cleanCode}`;
    const newItem: ScannedItem = { code: cleanCode, timestamp, status: "sending" };
    setScannedItems((prev) => [{ ...newItem, _key: itemId } as ScannedItem & { _key: string }, ...prev]);

    try {
      const channel = channelRef.current;
      if (!session || !channel || !channelReadyRef.current) {
        throw new Error("غير متصل بجلسة البث المباشر بعد، انتظر لحظة وحاول مجدداً");
      }

      if (!desktopConnectedRef.current) {
        await channel.send({
          type: "broadcast",
          event: "ping",
          payload: { rep: repName },
        }).catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, 600));
        if (!desktopConnectedRef.current) {
          throw new Error("لوحة التحكم غير متصلة بهذه الجلسة، تأكد من بقاء نافذة QR مفتوحة");
        }
      }

      const sendResult = await channel.send({
        type: "broadcast",
        event: "scan",
        payload: { code: cleanCode, rep: repName, scannedAt: Date.now() },
      });

      if (sendResult !== "ok") {
        throw new Error("تعذر تسليم الكود عبر القناة، تحقق من الإنترنت");
      }

      // Vibrate to signal scan and delivery success
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }

      setScannedItems((prev) =>
        prev.map((item) =>
          (item as ScannedItem & { _key?: string })._key === itemId
            ? { ...item, status: "success" }
            : item
        )
      );
      showMessage("success", `تم تسليم الشحنة "${cleanCode}" لوحة التحكم بنجاح!`);
    } catch (err: any) {
      setScannedItems((prev) =>
        prev.map((item) =>
          (item as ScannedItem & { _key?: string })._key === itemId
            ? { ...item, status: "failed", error: err.message }
            : item
        )
      );
      showMessage("error", `فشل الإرسال: ${err.message || "تأكد من تشغيل لوحة التحكم"}`);
    }
  };

  // Start scanner lifecycle
  useEffect(() => {
    const scannerId = "mobile-video-viewport";
    const scanner = new Html5Qrcode(scannerId);
    qrScannerRef.current = scanner;

    const startCamera = async () => {
      try {
        setPermissionError(false);
        setScannerActive(false);

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 15,
            qrbox: (width, height) => {
              const size = Math.floor(Math.min(width, height) * 0.75);
              return { width: size, height: size };
            },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            const cleanText = decodedText.trim();
            if (filterDuplicateScan(cleanText)) {
              submitScannedCode(cleanText);
            }
          },
          () => {
            // Quiet mode scanner polling error logs
          }
        );

        setScannerActive(true);
      } catch (err) {
        console.error("Camera startup failed:", err);
        setPermissionError(true);
        setScannerActive(false);
      }
    };

    // Delay start slightly to guarantee layout is painted and DOM container exists
    const timer = setTimeout(() => {
      startCamera();
    }, 500);

    return () => {
      clearTimeout(timer);
      if (qrScannerRef.current && qrScannerRef.current.isScanning) {
        qrScannerRef.current.stop().catch((e) => console.log("Failed stopping camera", e));
      }
    };
  }, [session]);

  const toggleFlash = async () => {
    if (qrScannerRef.current && qrScannerRef.current.isScanning) {
      try {
        const hasFlash = flashOn;
        await (qrScannerRef.current as any).applyVideoConstrains({
          advanced: [{ torch: !hasFlash }],
        });
        setFlashOn(!hasFlash);
      } catch (e) {
        showMessage("info", "الفلاش غير مدعوم على هذا المتصفح أو الجهاز");
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col select-none" dir="rtl">
      {/* Top Header info */}
      <header className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${desktopConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
          <span className="font-extrabold text-xs text-white">
            {desktopConnected ? "جلسة مسح المندوب الذكية" : "جاري الربط بالكمبيوتر..."}
          </span>
        </div>
        <div className="text-[10px] bg-slate-800 border border-slate-700 text-slate-300 px-2.5 py-1 rounded-xl font-mono flex items-center gap-1">
          <Wifi className={`w-3 h-3 ${desktopConnected ? "text-emerald-400" : "text-amber-400"}`} />
          المعلمة: {session.slice(-5)}
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full space-y-4">
        {/* Info Banner */}
        <div className="bg-slate-900/50 border border-slate-800 p-3 rounded-2xl flex items-center gap-3">
          <div className="p-2 bg-emerald-950/40 rounded-xl text-emerald-400">
            <User className="w-4.5 h-4.5" />
          </div>
          <div className="text-right">
            <p className="text-[9px] text-slate-400">المندوب المصاحب للجلسة</p>
            <p className="text-xs font-black text-emerald-400">{repName || "معين آلياً"}</p>
          </div>
        </div>

        {/* Camera Scanner Viewport Card */}
        <div className="relative overflow-hidden bg-slate-900 border border-slate-800/80 rounded-3xl shadow-xl aspect-square flex flex-col justify-between">
          <div id="mobile-video-viewport" className="absolute inset-0 w-full h-full object-cover [&>video]:object-cover" />

          {/* Scanner overlays / guidebox */}
          {scannerActive && !permissionError && (
            <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
              {/* Laser Line and Corner Highlights */}
              <div className="absolute inset-[15%] border-2 border-emerald-500/20 rounded-2xl flex items-center justify-center">
                {/* Simulated vertical scan light animation */}
                <div className="w-full h-1 bg-emerald-500 shadow-[0_0_12px_#10b981] absolute top-0 animate-[bounce_3s_infinite]" />

                {/* Corner indicators */}
                <span className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-500 rounded-tr-lg" />
                <span className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-500 rounded-tl-lg" />
                <span className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-500 rounded-br-lg" />
                <span className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-500 rounded-bl-lg" />
              </div>

              <div className="absolute bottom-4 left-0 right-0 text-center z-10">
                <span className="bg-black/75 backdrop-blur-md text-[10px] text-emerald-400 px-3 py-1.5 rounded-full border border-emerald-500/30 font-bold inline-flex items-center gap-1 animate-pulse">
                  <Sparkles className="w-3.5 h-3.5" /> جاري البحث التلقائي عن الباركود...
                </span>
              </div>
            </div>
          )}

          {/* Loader indicator or error states fallback */}
          {!scannerActive && !permissionError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 p-6 text-center bg-slate-900/90">
              <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
              <p className="text-xs text-slate-300 font-bold">جاري تشغيل الكاميرا الخلفية تلقائياً...</p>
              <p className="text-[10px] text-slate-500">برجاء السماح بالوصول للكاميرا عند ظهور الطلب</p>
            </div>
          )}

          {permissionError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-900/95 space-y-4">
              <div className="p-3 bg-rose-500/10 rounded-full text-rose-500 border border-rose-500/20">
                <ShieldAlert className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-white">تعذر تشغيل الكاميرا</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  قد يكون ذلك بسبب رفض إذن الكاميرا، أو عدم وجودها، أو استخدامها بواسطة تطبيق آخر.
                </p>
              </div>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-xs text-white font-extrabold rounded-xl flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> إعادة طلب الإذن
              </button>
            </div>
          )}

          {/* Flashlight switch overlay */}
          {scannerActive && !permissionError && (
            <button
              onClick={toggleFlash}
              className={`absolute top-4 left-4 p-2.5 rounded-full border transition z-30 ${
                flashOn
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-slate-900/70 text-slate-300 border-slate-700/50"
              }`}
            >
              <Sparkles className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Popup Floating Messages */}
        {infoMsg && (
          <div
            className={`p-3 rounded-2xl flex items-center gap-2.5 border text-xs font-bold transition-all ${
              infoMsg.type === "success"
                ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-400"
                : infoMsg.type === "error"
                ? "bg-rose-950/40 border-rose-500/30 text-rose-450"
                : "bg-slate-900 border-slate-800 text-slate-300"
            }`}
          >
            {infoMsg.type === "success" ? (
              <CheckCircle className="w-4.5 h-4.5" />
            ) : (
              <AlertCircle className="w-4.5 h-4.5" />
            )}
            <span className="flex-1 leading-normal">{infoMsg.text}</span>
          </div>
        )}

        {/* Fallback / Manual scan box */}
        <div className="p-4 bg-slate-900 border border-slate-800/80 rounded-2xl shadow-md">
          <label className="text-[10px] font-bold text-slate-400 block mb-2 flex items-center gap-1">
            <Camera className="w-3.5 h-3.5 text-blue-400" />
            مسح يدوي بديل (في حال عدم عمل الكاميرا)
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = manualCode.trim();
              if (val) {
                submitScannedCode(val);
                setManualCode("");
              }
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="اكتب كود الشحنة أو رقم الهاتف..."
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="flex-1 px-3 py-2 text-xs bg-slate-950 border border-slate-800 focus:border-slate-700 rounded-xl focus:outline-none text-white text-right"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white rounded-xl flex items-center gap-1 transition"
            >
              <Send className="w-3 h-3" /> تسليم
            </button>
          </form>
        </div>

        {/* Scans history list on companion phone screen */}
        <div className="flex-1 flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/85 mb-3">
            <span className="text-xs font-black text-slate-300 flex items-center gap-1.5">
              <List className="w-4.5 h-4.5 text-slate-400" />
              تاريخ عمليات المسح الحالية ({scannedItems.length})
            </span>
            {scannedItems.length > 0 && (
              <button
                onClick={() => setScannedItems([])}
                className="text-[10px] text-rose-450 hover:underline"
              >
                مسح السجل
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 max-h-[240px] pr-0.5">
            {scannedItems.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">لا توجد شحنات ممسوحة بنجاح في الهاتف حتى الآن.</div>
            ) : (
              scannedItems.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-900 border border-slate-800/50 rounded-xl flex items-center justify-between text-xs"
                >
                  <div className="flex flex-col items-start text-right">
                    <span className="font-mono font-bold text-white tracking-wide">{item.code}</span>
                    <span className="text-[9px] text-slate-500 mt-0.5 font-sans">الزمن: {item.timestamp}</span>
                  </div>

                  <div>
                    {item.status === "sending" && (
                      <span className="text-[10px] bg-blue-950/40 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-lg flex items-center gap-1">
                        <RefreshCw className="w-2.5 h-2.5 animate-spin" /> جاري الإرسال
                      </span>
                    )}
                    {item.status === "success" && (
                      <span className="text-[10px] bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-lg flex items-center gap-1 font-bold">
                        <CheckCircle className="w-2.5 h-2.5" /> تم التأكيد
                      </span>
                    )}
                    {item.status === "failed" && (
                      <div className="text-left">
                        <span className="text-[10px] bg-rose-950/40 text-rose-400 border border-rose-500/20 px-2.5 py-0.5 rounded-lg flex items-center gap-1 font-bold">
                          <ShieldAlert className="w-2.5 h-2.5" /> فشل الإرسال
                        </span>
                        {item.error && (
                          <span className="block text-[8px] text-rose-300 mt-0.5 text-left truncate max-w-[120px]">
                            {item.error}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
