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
      className={`inline-flex items-center gap-3 select-none shrink-0 ${className}`}
      dir="rtl"
      aria-label="لايت شبينج - الباحث الفوري للشحنات"
    >
      <div
        className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-sm shadow-emerald-600/25 ring-1 ring-emerald-400/40 shrink-0 ${
          compact ? "w-9 h-9" : "w-11 h-11"
        }`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={compact ? "w-5 h-5" : "w-7 h-7"}
          aria-hidden="true"
        >
          {/* Delivery parcel outline */}
          <path
            d="M18 5.5L29 11.6V24.4L18 30.5L7 24.4V11.6L18 5.5Z"
            stroke="white"
            strokeWidth="2.1"
            strokeLinejoin="round"
            strokeOpacity="0.92"
          />
          <path
            d="M7 11.6L18 17.7L29 11.6M18 17.7V30.5"
            stroke="white"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.5"
          />
          {/* Lightning speed bolt representing "Light" */}
          <path
            d="M19.8 10.5L13.6 18.8H18.1L16.2 25.5L22.4 17.2H17.9L19.8 10.5Z"
            fill="#FDE047"
            stroke="#FEF08A"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="leading-tight flex flex-col text-right">
        <span
          className={`font-black tracking-tight text-slate-900 dark:text-white ${
            compact ? "text-base" : "text-xl"
          }`}
        >
          لايت <span className="text-emerald-600 dark:text-emerald-400">شبينج</span>
        </span>
        <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 tracking-normal">
          الباحث الفوري للشحنات
        </span>
      </div>
    </div>
  );
};
