/**
 * Shared surface, modal, button, input, icon-box, and badge classes
 * for consistent visual hierarchy across all pages and dialogs.
 */
export const UI_CARD =
  "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-4";

export const UI_CARD_SHELL =
  "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm";

export const UI_MODAL_BACKDROP =
  "fixed inset-0 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4";

export const UI_MODAL_SHELL =
  "w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col";

export const UI_MODAL_HEADER =
  "px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0";

export const UI_MODAL_FOOTER =
  "px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-end gap-2 shrink-0";

export const UI_ICON_BOX =
  "w-9 h-9 rounded-xl flex items-center justify-center shrink-0";

export const UI_CLOSE_BTN =
  "w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0";

export const UI_BTN =
  "h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

export const UI_BTN_CANCEL =
  "h-9 px-4 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

export const UI_INPUT =
  "h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 px-3 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all";

export const UI_BADGE =
  "rounded-lg inline-flex items-center justify-center";
