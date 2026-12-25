const INTERACTIVE_SELECTOR = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "label",
  "option",
  "[role='button']",
  "[role='combobox']",
  "[role='listbox']",
  "[role='option']",
  "[role='slider']",
  "[contenteditable='true']",
  "[data-no-drag='true']",
  ".no-drag",
].join(",");

const OVERLAY_SELECTOR = "div.fixed.inset-0";

const offsets = new WeakMap<HTMLElement, { x: number; y: number }>();

function getModalPanel(
  overlay: HTMLElement,
  target: HTMLElement
): HTMLElement | null {
  let node: HTMLElement | null = target;
  while (node && node !== overlay) {
    if (node.parentElement === overlay) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function getModalHeader(panel: HTMLElement): HTMLElement | null {
  const explicit = panel.querySelector<HTMLElement>("[data-drag-handle='true']");
  if (explicit) return explicit;

  const firstChild = panel.firstElementChild as HTMLElement | null;
  if (!firstChild) return null;

  // Handle modals wrapping their header and body inside a <form>
  if (firstChild.tagName === "FORM") {
    const formHeader = firstChild.firstElementChild as HTMLElement | null;
    if (formHeader) return formHeader;
  }

  return firstChild;
}

function isInsideHeaderOrTopEdge(
  panel: HTMLElement,
  target: HTMLElement,
  clientY: number
): boolean {
  if (target.closest("[data-drag-handle='true']")) return true;

  const header = getModalHeader(panel);
  if (header && header.contains(target)) {
    const headerRect = header.getBoundingClientRect();
    // Avoid treating a giant body container as a drag header
    if (headerRect.height <= 140 || header.classList.contains("border-b")) {
      return true;
    }
  }

  // Also allow dragging from the top 64px non-interactive strip of any modal panel
  const panelRect = panel.getBoundingClientRect();
  if (
    clientY - panelRect.top <= 64 &&
    !target.closest("table, tbody, thead, [data-scrollable='true']")
  ) {
    return true;
  }

  return false;
}

function applyTranslate(panel: HTMLElement, x: number, y: number): void {
  panel.style.translate = `${x}px ${y}px`;
  offsets.set(panel, { x, y });
}

function resetTranslate(panel: HTMLElement): void {
  panel.style.translate = "";
  offsets.set(panel, { x: 0, y: 0 });
}

function clampOffset(
  panelRect: DOMRect,
  currentX: number,
  currentY: number,
  nextX: number,
  nextY: number
): { x: number; y: number } {
  // Base (untranslated) bounding box
  const baseLeft = panelRect.left - currentX;
  const baseRight = panelRect.right - currentX;
  const baseTop = panelRect.top - currentY;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const minVisibleX = Math.min(80, panelRect.width * 0.5);
  const minVisibleY = 48;

  const minX = minVisibleX - baseRight;
  const maxX = vw - minVisibleX - baseLeft;
  const minY = -baseTop + 8;
  const maxY = vh - minVisibleY - baseTop;

  return {
    x: Math.min(Math.max(nextX, minX), maxX),
    y: Math.min(Math.max(nextY, minY), maxY),
  };
}

/**
 * Enables mouse dragging (in all directions) on every modal dialog overlay
 * rendered as `div.fixed.inset-0 > panel`. Double-clicking a modal header
 * resets it back to center.
 */
export function enableDraggableModals(): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  let activeDrag: {
    panel: HTMLElement;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null = null;

  let prevUserSelect = "";
  let prevCursor = "";

  const markHoverHeaders = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return;
    const overlay = target.closest<HTMLElement>(OVERLAY_SELECTOR);
    if (!overlay) return;
    const panel = getModalPanel(overlay, target);
    if (!panel) return;
    const header = getModalHeader(panel);
    if (header && !header.hasAttribute("data-modal-drag-header")) {
      header.setAttribute("data-modal-drag-header", "true");
    }
  };

  const onPointerOver = (e: PointerEvent) => {
    markHoverHeaders(e.target);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (!(e.target instanceof HTMLElement)) return;

    const target = e.target;
    const overlay = target.closest<HTMLElement>(OVERLAY_SELECTOR);
    if (!overlay || target === overlay) return;

    if (target.closest(INTERACTIVE_SELECTOR)) return;

    const panel = getModalPanel(overlay, target);
    if (!panel) return;

    // Ignore clicks on native scrollbars inside modal
    const rect = panel.getBoundingClientRect();
    if (e.clientX > rect.right - 2 && e.clientX <= rect.right + 2) return;

    if (!isInsideHeaderOrTopEdge(panel, target, e.clientY)) return;

    const header = getModalHeader(panel);
    if (header && !header.hasAttribute("data-modal-drag-header")) {
      header.setAttribute("data-modal-drag-header", "true");
    }

    const existing = offsets.get(panel) ?? { x: 0, y: 0 };

    activeDrag = {
      panel,
      startX: e.clientX,
      startY: e.clientY,
      originX: existing.x,
      originY: existing.y,
      moved: false,
    };

    prevUserSelect = document.body.style.userSelect;
    prevCursor = document.body.style.cursor;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!activeDrag) return;

    const dx = e.clientX - activeDrag.startX;
    const dy = e.clientY - activeDrag.startY;

    if (!activeDrag.moved && Math.hypot(dx, dy) < 2) {
      return;
    }

    if (!activeDrag.moved) {
      activeDrag.moved = true;
      activeDrag.panel.setAttribute("data-modal-dragging", "true");
      activeDrag.panel.style.willChange = "translate";
      document.body.style.userSelect = "none";
      document.body.style.cursor = "grabbing";
    }

    const panelRect = activeDrag.panel.getBoundingClientRect();
    const current = offsets.get(activeDrag.panel) ?? { x: 0, y: 0 };
    const clamped = clampOffset(
      panelRect,
      current.x,
      current.y,
      activeDrag.originX + dx,
      activeDrag.originY + dy
    );

    applyTranslate(activeDrag.panel, clamped.x, clamped.y);
  };

  const endDrag = () => {
    if (!activeDrag) return;
    if (activeDrag.moved) {
      activeDrag.panel.removeAttribute("data-modal-dragging");
      activeDrag.panel.style.willChange = "";
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
    }
    activeDrag = null;
  };

  const onDoubleClick = (e: MouseEvent) => {
    if (!(e.target instanceof HTMLElement)) return;
    const target = e.target;
    if (target.closest(INTERACTIVE_SELECTOR)) return;

    const overlay = target.closest<HTMLElement>(OVERLAY_SELECTOR);
    if (!overlay || target === overlay) return;

    const panel = getModalPanel(overlay, target);
    if (!panel) return;
    if (!isInsideHeaderOrTopEdge(panel, target, e.clientY)) return;

    const current = offsets.get(panel);
    if (current && (current.x !== 0 || current.y !== 0)) {
      resetTranslate(panel);
    }
  };

  document.addEventListener("pointerover", onPointerOver, { passive: true });
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerup", endDrag, true);
  document.addEventListener("pointercancel", endDrag, true);
  window.addEventListener("blur", endDrag);
  document.addEventListener("dblclick", onDoubleClick);

  return () => {
    endDrag();
    document.removeEventListener("pointerover", onPointerOver);
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", endDrag, true);
    document.removeEventListener("pointercancel", endDrag, true);
    window.removeEventListener("blur", endDrag);
    document.removeEventListener("dblclick", onDoubleClick);
  };
}
