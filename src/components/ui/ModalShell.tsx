import React from "react";
import { X } from "lucide-react";
import { UI_CLOSE_BTN, UI_ICON_BOX, UI_MODAL_HEADER } from "./surfaceStyles";

interface ModalHeaderProps {
  icon: React.ReactNode;
  iconBoxClassName?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  closeDisabled?: boolean;
  actions?: React.ReactNode;
  className?: string;
  draggable?: boolean;
}

/**
 * Standardized modal header:
 * Icon inside rounded-xl box -> title + short description -> close button on the opposite side.
 */
export const ModalHeader: React.FC<ModalHeaderProps> = ({
  icon,
  iconBoxClassName = "bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",
  title,
  subtitle,
  onClose,
  closeLabel = "إغلاق",
  closeDisabled = false,
  actions,
  className = "",
  draggable = true,
}) => {
  return (
    <div
      data-modal-drag-header={draggable ? "true" : undefined}
      className={`${UI_MODAL_HEADER} ${className}`.trim()}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className={`${UI_ICON_BOX} ${iconBoxClassName}`.trim()}>
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {actions}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            aria-label={closeLabel}
            title={closeLabel}
            className={`${UI_CLOSE_BTN} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
