import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Trash2,
  Copy,
  Check,
  Database,
  Maximize2,
  Minimize2,
  Filter,
} from "lucide-react";
import { ActionHistoryEntry, InvoiceRow } from "../../types";
import type { UserAccountRow } from "../../utils/accountsApi";
import type { DailyArchiveMode, DailySummaries } from "../../utils/invoicesApi";
import type { SenderShippingMap } from "../../utils/senderShipping";
import {
  answerLocalQuestion,
  AssistantMemory,
} from "../../utils/localAssistant";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  sourceLabel?: string;
  suggestions?: string[];
}

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyMode: DailyArchiveMode;
  selectedDailies: string[];
  dailySummaries: DailySummaries;
  invoices: InvoiceRow[];
  filteredInvoices: InvoiceRow[];
  isFilterActive: boolean;
  history: ActionHistoryEntry[];
  repAccounts: UserAccountRow[];
  senderShippingRates: SenderShippingMap;
  repCommissionRates: SenderShippingMap;
}

const INITIAL_SUGGESTIONS = [
  "ملخص اليومية الكامل",
  "تقرير المناديب",
  "تقرير الراسلين",
  "أعلى 10 شحنات",
  "الشحنات بدون مندوب",
  "آخر التعديلات",
  "قائمة اليوميات",
  "ماذا تستطيع أن تفعل؟",
];

/** Safely renders inline markdown (**bold**, `code`, *italic*) as React nodes */
function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong
          key={`${keyPrefix}-b-${i}`}
          className="font-bold text-slate-950 dark:text-white"
        >
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={`${keyPrefix}-c-${i}`}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono text-[11px] text-indigo-700 dark:text-indigo-300"
          dir="ltr"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
      return (
        <em
          key={`${keyPrefix}-i-${i}`}
          className="italic text-slate-500 dark:text-slate-400"
        >
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${i}`}>{tok}</React.Fragment>;
  });
}

/** Safely renders markdown blocks including tables, headings, bullets, and numbered lists */
function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      blocks.push(<div key={`sp-${i}`} className="h-1" />);
      i++;
      continue;
    }

    // Markdown Table block
    if (line.startsWith("|") && line.endsWith("|")) {
      const tableLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim().startsWith("|") &&
        lines[i].trim().endsWith("|")
      ) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const parseRow = (rowStr: string) =>
          rowStr
            .slice(1, -1)
            .split("|")
            .map((cell) => cell.trim());

        const headers = parseRow(tableLines[0]);
        const isSeparator = (rowStr: string) =>
          parseRow(rowStr).every((c) => /^:?-{2,}:?$/.test(c));
        const bodyRows = tableLines
          .slice(isSeparator(tableLines[1]) ? 2 : 1)
          .map(parseRow);

        blocks.push(
          <div
            key={`tbl-${i}`}
            className="my-2 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700"
          >
            <table className="w-full text-right border-collapse text-[11px]">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                <tr>
                  {headers.map((h, hi) => (
                    <th
                      key={hi}
                      className="px-2.5 py-1.5 font-bold whitespace-nowrap border-b border-slate-200 dark:border-slate-700"
                    >
                      {renderInline(h, `th-${i}-${hi}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900/60">
                {bodyRows.map((row, ri) => (
                  <tr
                    key={ri}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className="px-2.5 py-1.5 whitespace-nowrap tabular-nums"
                      >
                        {renderInline(cell, `td-${i}-${ri}-${ci}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    if (line.startsWith("### ") || line.startsWith("## ") || line.startsWith("# ")) {
      const clean = line.replace(/^#{1,3}\s+/, "");
      blocks.push(
        <h4
          key={`h-${i}`}
          className="font-bold text-slate-900 dark:text-white pt-1 text-[13px]"
        >
          {renderInline(clean, `h-${i}`)}
        </h4>
      );
      i++;
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      blocks.push(
        <div key={`ul-${i}`} className="flex items-start gap-2 pr-1">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
          <span className="flex-1">
            {renderInline(bulletMatch[1], `ul-${i}`)}
          </span>
        </div>
      );
      i++;
      continue;
    }

    const numMatch = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (numMatch) {
      blocks.push(
        <div key={`ol-${i}`} className="flex items-start gap-2 pr-1">
          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 shrink-0 tabular-nums">
            {numMatch[1]}.
          </span>
          <span className="flex-1">
            {renderInline(numMatch[2], `ol-${i}`)}
          </span>
        </div>
      );
      i++;
      continue;
    }

    blocks.push(
      <p key={`p-${i}`}>{renderInline(line, `p-${i}`)}</p>
    );
    i++;
  }

  return <div className="space-y-1.5 leading-relaxed">{blocks}</div>;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  dailyMode,
  selectedDailies,
  dailySummaries,
  invoices,
  filteredInvoices,
  isFilterActive,
  history,
  repAccounts,
  senderShippingRates,
  repCommissionRates,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [useFilteredOnly, setUseFilteredOnly] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const memoryRef = useRef<AssistantMemory>({});

  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, isOpen]);

  if (!isOpen) return null;

  const sendQuestion = async (rawText: string) => {
    const question = rawText.trim();
    if (!question || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: "user",
      text: question,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const result = await answerLocalQuestion(question, {
        dailyMode,
        selectedDailies,
        dailySummaries,
        invoices,
        filteredInvoices,
        isFilterActive,
        useFilteredOnly,
        history,
        repAccounts,
        senderShippingRates,
        repCommissionRates,
        memory: memoryRef.current,
      });

      memoryRef.current = result.nextMemory;

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: "assistant",
          text: result.reply,
          sourceLabel: result.sourceLabel,
          suggestions: result.suggestions,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          text: `حدث خطأ أثناء قراءة البيانات المحلية: ${err?.message || "خطأ غير معروف"}`,
          suggestions: ["ملخص اليومية الكامل", "قائمة اليوميات"],
        },
      ]);
    } finally {
      setIsLoading(false);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(
        () => setCopiedId((prev) => (prev === id ? null : prev)),
        1800
      );
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/55 flex items-center justify-center p-3 sm:p-4"
      dir="rtl"
    >
      <div
        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-150 ${
          expanded
            ? "w-full max-w-5xl h-[90vh]"
            : "w-full max-w-3xl h-[82vh] min-h-[480px]"
        }`}
      >
        {/* Header (Draggable) */}
        <div
          data-modal-drag-header="true"
          className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                المساعد الذكي الداخلي
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                يقرأ كافة الشحنات والسجلات والأسعار واليوميات مباشرة من التطبيق بدقة تامة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  memoryRef.current = {};
                  inputRef.current?.focus();
                }}
                title="محادثة جديدة"
                aria-label="محادثة جديدة"
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              title={expanded ? "تصغير النافذة" : "توسيع النافذة"}
              aria-label={expanded ? "تصغير النافذة" : "توسيع النافذة"}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="إغلاق"
              aria-label="إغلاق"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Data Scope Strip */}
        <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
              <Database className="w-3.5 h-3.5 shrink-0" />
              {selectedDailies.length > 0
                ? `${selectedDailies.length === 1 ? `يومية ${selectedDailies[0]}` : `${selectedDailies.length} يوميات`} · ${invoices.length.toLocaleString("en-US")} شحنة`
                : `${dailySummaries.active.length} يومية نشطة · ${dailySummaries.archived.length} مؤرشفة`}
            </span>

            {isFilterActive && (
              <button
                type="button"
                onClick={() => setUseFilteredOnly((prev) => !prev)}
                className={`px-2 py-0.5 rounded-lg border font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  useFilteredOnly
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
                    : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Filter className="w-3 h-3" />
                <span>
                  {useFilteredOnly
                    ? `نتائج الفلتر فقط (${filteredInvoices.length.toLocaleString("en-US")})`
                    : `كل المحمّل (${invoices.length.toLocaleString("en-US")})`}
                </span>
              </button>
            )}
          </div>

          <span className="text-slate-500 dark:text-slate-400 font-medium">
            السجل: {history.length.toLocaleString("en-US")} · الحسابات: {repAccounts.length.toLocaleString("en-US")}
          </span>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/30">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6 gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-lg">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  اسألني عن أي شيء داخل نظام لايت شبينج
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  أعمل محلياً داخل التطبيق بالكامل وأقرأ كل الشحنات (النشطة والمؤرشفة)، المناديب، الراسلين، المناطق، الأسعار والعمولات، سجل التغييرات، ودليل استخدام كل ميزة — بالإضافة للحسابات الرقمية المباشرة.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-2xl pt-1">
                {INITIAL_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => sendQuestion(s)}
                    className="px-2.5 py-2 text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/25 text-[11.5px] font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className="space-y-2">
              <div
                className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[94%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] shadow-sm ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white rounded-tr-sm"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-sm"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  ) : (
                    <div className="space-y-2">
                      {renderFormattedText(msg.text)}
                      <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                        <span className="text-[10.5px] text-slate-400 dark:text-slate-500 truncate">
                          {msg.sourceLabel || "تحليل فوري محلي"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600">تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>نسخ</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {msg.role === "assistant" &&
                msg.suggestions &&
                msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {msg.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => sendQuestion(sug)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-end">
              <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                <span>جاري قراءة البيانات وحساب الإجابة...</span>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-end gap-2 shrink-0"
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendQuestion(input);
              }
            }}
            placeholder="اكتب كود شحنة، رقم هاتف، اسم مندوب/راسل، أو أي سؤال عن النظام..."
            className="flex-1 max-h-32 min-h-[42px] px-3.5 py-2.5 text-xs sm:text-[13px] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 text-slate-900 dark:text-white resize-none"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4 rotate-180" />
            )}
            <span>إرسال</span>
          </button>
        </form>
      </div>
    </div>
  );
};
