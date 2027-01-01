import React from "react";

interface LightShippingLogoProps {
  compact?: boolean;
  className?: string;
}

export const LightShippingLogo: React.FC<LightShippingLogoProps> = ({
  compact = false,
  className = "",
}) => {
  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}
      dir="ltr"
      aria-label="Light Shipping — لايت شبينج"
    >
      <svg
        viewBox="0 0 72 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={compact ? "w-9 h-9" : "w-11 h-11"}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ls-box" x1="12" y1="18" x2="64" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#0EA5E9" />
            <stop offset="1" stopColor="#1E3A8A" />
          </linearGradient>
        </defs>
        {/* Speed swoosh */}
        <path d="M6,28 C18,14 34,12 46,18 L34,26 C26,24 18,26 10,34 Z" fill="#38BDF8" />
        {/* Parcel */}
        <polygon points="34,18 64,28 64,58 34,70 12,56 12,30" fill="url(#ls-box)" />
        <polyline points="12,30 34,42 64,28" stroke="#E0F2FE" strokeWidth="3" />
        <line x1="34" y1="42" x2="34" y2="70" stroke="#E0F2FE" strokeWidth="3" />
        <path d="M4,52 Q16,50 28,58" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
      </svg>

      <div className="leading-tight flex flex-col text-left">
        <span
          className={`font-extrabold tracking-tight text-blue-900 dark:text-white ${
            compact ? "text-base" : "text-xl"
          }`}
        >
          Light <span className="text-sky-500">Shipping</span>
        </span>
        {!compact && (
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400" dir="rtl">
            لايت شبينج
          </span>
        )}
      </div>
    </div>
  );
};
