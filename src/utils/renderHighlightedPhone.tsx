import type React from "react";
import { ARABIC_DIGIT_REGEX } from "./searchDigits";

export const renderHighlightedPhoneFast = (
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
