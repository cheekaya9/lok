import JSZip from "jszip";
import { InvoiceRow } from "../types";

export interface CellColorStyle {
  bg?: string;
  color?: string;
}

export interface ImportedRowStyleData {
  rowStyle?: CellColorStyle;
  cellStyles?: Record<string, CellColorStyle>;
}

/**
 * Standard ECMA-376 Excel indexed color palette (indices 0..63).
 * Index 64 represents system/auto color.
 */
const DEFAULT_INDEXED_COLORS: string[] = [
  "#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff",
  "#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff",
  "#800000", "#008000", "#000080", "#808000", "#800080", "#008080", "#c0c0c0", "#808080",
  "#9999ff", "#993366", "#ffffcc", "#ccffff", "#660066", "#ff8080", "#0066cc", "#ccccff",
  "#000080", "#ff00ff", "#ffff00", "#00ffff", "#800080", "#800000", "#008080", "#0000ff",
  "#00ccff", "#ccffff", "#ccffcc", "#ffff99", "#99ccff", "#ff99cc", "#cc99ff", "#ffcc99",
  "#3366ff", "#33cccc", "#99cc00", "#ffcc00", "#ff9900", "#ff6600", "#666699", "#969696",
  "#003366", "#339966", "#003300", "#333300", "#993300", "#993366", "#333399", "#333333",
];

/**
 * Default Office theme palette order used by OOXML `<color theme="N"/>`.
 * Note: ECMA-376 swaps lt1/dk1 -> [0]=lt1(bg1), [1]=dk1(tx1), [2]=lt2(bg2), [3]=dk2(tx2).
 */
const DEFAULT_THEME_COLORS: string[] = [
  "#ffffff", // 0: lt1 (background 1)
  "#000000", // 1: dk1 (text 1)
  "#e7e6e6", // 2: lt2 (background 2)
  "#44546a", // 3: dk2 (text 2)
  "#4472c4", // 4: accent1
  "#ed7d31", // 5: accent2
  "#a5a5a5", // 6: accent3
  "#ffc000", // 7: accent4
  "#5b9bd5", // 8: accent5
  "#70ad47", // 9: accent6
  "#0563c1", // 10: hlink
  "#954f72", // 11: folHlink
];

function normalizeHex6(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let cleaned = raw.trim().replace(/^#/, "").toLowerCase();
  if (cleaned.length === 8) {
    const alpha = cleaned.slice(0, 2);
    if (alpha === "00") return null; // fully transparent
    cleaned = cleaned.slice(2);
  }
  if (!/^[0-9a-f]{6}$/.test(cleaned)) return null;
  return `#${cleaned}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function applyOoxmlTint(hex: string, tint: number): string {
  if (!Number.isFinite(tint) || tint === 0) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const [h, s, l] = rgbToHsl(r, g, b);

  // Per ECMA-376 §18.8.19 tint adjustment on luminance
  let newL = l;
  if (tint < 0) {
    newL = l * (1 + tint);
  } else {
    newL = l * (1 - tint) + tint;
  }
  newL = Math.max(0, Math.min(1, newL));

  const [nr, ng, nb] = hslToRgb(h, s, newL);
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
  return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
}

function getRelativeLuminance(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolveColorElement(
  el: Element | null,
  themeColors: string[],
  indexedColors: string[]
): string | null {
  if (!el) return null;
  if (el.getAttribute("auto") === "1" || el.getAttribute("auto") === "true") {
    return null;
  }

  let baseHex: string | null = null;
  const rgbAttr = el.getAttribute("rgb");
  const themeAttr = el.getAttribute("theme");
  const indexedAttr = el.getAttribute("indexed");

  if (rgbAttr) {
    baseHex = normalizeHex6(rgbAttr);
  } else if (themeAttr !== null && themeAttr !== "") {
    const idx = parseInt(themeAttr, 10);
    if (Number.isInteger(idx) && idx >= 0 && idx < themeColors.length) {
      baseHex = themeColors[idx];
    }
  } else if (indexedAttr !== null && indexedAttr !== "") {
    const idx = parseInt(indexedAttr, 10);
    if (Number.isInteger(idx) && idx >= 0 && idx < indexedColors.length) {
      baseHex = indexedColors[idx];
    }
  }

  if (!baseHex) return null;

  const tintAttr = el.getAttribute("tint");
  if (tintAttr !== null && tintAttr !== "") {
    const tint = parseFloat(tintAttr);
    if (Number.isFinite(tint) && tint !== 0) {
      return applyOoxmlTint(baseHex, tint);
    }
  }
  return baseHex;
}

function getDirectChildByLocalName(parent: Element, localName: string): Element | null {
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i];
    if (child.localName === localName) return child;
  }
  return null;
}

function getDirectChildrenByLocalName(parent: Element, localName: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i];
    if (child.localName === localName) out.push(child);
  }
  return out;
}

function parseThemeColors(xmlText: string | null): string[] {
  const colors = [...DEFAULT_THEME_COLORS];
  if (!xmlText) return colors;

  try {
    const doc = new DOMParser().parseFromString(xmlText, "application/xml");
    const scheme = doc.getElementsByTagNameNS("*", "clrScheme")[0];
    if (!scheme) return colors;

    const slotOrder = [
      "lt1",
      "dk1",
      "lt2",
      "dk2",
      "accent1",
      "accent2",
      "accent3",
      "accent4",
      "accent5",
      "accent6",
      "hlink",
      "folHlink",
    ];

    slotOrder.forEach((slotName, idx) => {
      const slotEl = getDirectChildByLocalName(scheme, slotName);
      if (!slotEl) return;
      const srgb = getDirectChildByLocalName(slotEl, "srgbClr");
      const sysClr = getDirectChildByLocalName(slotEl, "sysClr");
      const val =
        srgb?.getAttribute("val") ||
        sysClr?.getAttribute("lastClr") ||
        sysClr?.getAttribute("val");
      const hex = normalizeHex6(val);
      if (hex) colors[idx] = hex;
    });
  } catch {
    // Fallback to default Office theme colors
  }
  return colors;
}

function parseStyles(
  stylesXml: string,
  themeColors: string[]
): Array<CellColorStyle> {
  const doc = new DOMParser().parseFromString(stylesXml, "application/xml");

  // 1. Optional custom indexed color overrides
  const indexedColors = [...DEFAULT_INDEXED_COLORS];
  const indexedNode = doc.getElementsByTagNameNS("*", "indexedColors")[0];
  if (indexedNode) {
    const rgbNodes = getDirectChildrenByLocalName(indexedNode, "rgbColor");
    rgbNodes.forEach((node, idx) => {
      const hex = normalizeHex6(node.getAttribute("rgb"));
      if (hex && idx < 64) indexedColors[idx] = hex;
    });
  }

  // 2. Parse fonts -> font colors
  const fontColors: Array<string | null> = [];
  const fontsNode = doc.getElementsByTagNameNS("*", "fonts")[0];
  if (fontsNode) {
    getDirectChildrenByLocalName(fontsNode, "font").forEach((fontEl) => {
      const colorEl = getDirectChildByLocalName(fontEl, "color");
      const resolved = resolveColorElement(colorEl, themeColors, indexedColors);
      fontColors.push(resolved);
    });
  }

  // 3. Parse fills -> background fill colors
  const fillColors: Array<string | null> = [];
  const fillsNode = doc.getElementsByTagNameNS("*", "fills")[0];
  if (fillsNode) {
    getDirectChildrenByLocalName(fillsNode, "fill").forEach((fillEl) => {
      const patternEl = getDirectChildByLocalName(fillEl, "patternFill");
      if (!patternEl) {
        fillColors.push(null);
        return;
      }
      const patternType = (patternEl.getAttribute("patternType") || "").toLowerCase();
      if (!patternType || patternType === "none") {
        fillColors.push(null);
        return;
      }
      const fgEl = getDirectChildByLocalName(patternEl, "fgColor");
      const bgEl = getDirectChildByLocalName(patternEl, "bgColor");
      let resolved = resolveColorElement(fgEl, themeColors, indexedColors);
      if (!resolved && patternType === "solid") {
        resolved = resolveColorElement(bgEl, themeColors, indexedColors);
      }
      // Ignore plain white default Excel canvas fills
      if (resolved === "#ffffff") {
        resolved = null;
      }
      fillColors.push(resolved);
    });
  }

  // 4. Parse cellXfs -> final per-styleIndex { bg?, color? }
  const xfStyles: CellColorStyle[] = [];
  const cellXfsNode = doc.getElementsByTagNameNS("*", "cellXfs")[0];
  if (cellXfsNode) {
    getDirectChildrenByLocalName(cellXfsNode, "xf").forEach((xfEl) => {
      const fontId = parseInt(xfEl.getAttribute("fontId") || "0", 10);
      const fillId = parseInt(xfEl.getAttribute("fillId") || "0", 10);

      const rawBg =
        Number.isInteger(fillId) && fillId >= 0 && fillId < fillColors.length
          ? fillColors[fillId]
          : null;
      const rawColor =
        Number.isInteger(fontId) && fontId >= 0 && fontId < fontColors.length
          ? fontColors[fontId]
          : null;

      const style: CellColorStyle = {};
      if (rawBg) {
        style.bg = rawBg;
      }

      // Keep explicit non-default font colors; ignore plain black (#000000) unless
      // paired with a light fill (where dark text guarantees readability in dark mode).
      if (rawColor && rawColor !== "#000000") {
        style.color = rawColor;
      } else if (rawBg) {
        const lum = getRelativeLuminance(rawBg);
        if (lum > 0.62) {
          style.color = "#0f172a";
        } else if (lum < 0.28) {
          style.color = "#ffffff";
        }
      }

      xfStyles.push(style);
    });
  }

  return xfStyles;
}

function columnLettersToIndex(letters: string): number {
  let result = 0;
  for (let i = 0; i < letters.length; i++) {
    const code = letters.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      result = result * 26 + (code - 64);
    } else if (code >= 97 && code <= 122) {
      result = result * 26 + (code - 96);
    }
  }
  return result - 1;
}

function parseCellRef(ref: string): { rowIdx: number; colIdx: number } | null {
  const match = /^([A-Za-z]+)(\d+)$/.exec(ref.trim());
  if (!match) return null;
  const colIdx = columnLettersToIndex(match[1]);
  const rowNum = parseInt(match[2], 10);
  if (colIdx < 0 || !Number.isInteger(rowNum) || rowNum < 1) return null;
  return { rowIdx: rowNum - 1, colIdx };
}

function resolveWorksheetZipPath(
  workbookXml: string,
  relsXml: string,
  sheetName: string
): string | null {
  const wbDoc = new DOMParser().parseFromString(workbookXml, "application/xml");
  const relsDoc = new DOMParser().parseFromString(relsXml, "application/xml");

  const sheets = wbDoc.getElementsByTagNameNS("*", "sheet");
  let targetRid: string | null = null;
  for (let i = 0; i < sheets.length; i++) {
    const s = sheets[i];
    if ((s.getAttribute("name") || "") === sheetName) {
      targetRid =
        s.getAttribute("r:id") ||
        s.getAttributeNS(
          "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
          "id"
        );
      break;
    }
  }
  if (!targetRid) return null;

  const rels = relsDoc.getElementsByTagNameNS("*", "Relationship");
  for (let i = 0; i < rels.length; i++) {
    const rel = rels[i];
    if (rel.getAttribute("Id") === targetRid) {
      const target = (rel.getAttribute("Target") || "").trim();
      if (!target) return null;
      if (target.startsWith("/")) return target.slice(1);
      if (target.startsWith("xl/")) return target;
      return `xl/${target.replace(/^\.\//, "")}`;
    }
  }
  return null;
}

const OOXML_EXTENSIONS = new Set(["xlsx", "xlsm", "xltx", "xltm", "xlam"]);

function pickDominantColor(
  counts: Map<string, number>,
  totalMappedCols: number,
  coloredCount: number
): string | undefined {
  if (counts.size === 0) return undefined;
  let bestColor = "";
  let bestCount = 0;
  counts.forEach((cnt, color) => {
    if (cnt > bestCount) {
      bestCount = cnt;
      bestColor = color;
    }
  });
  // Promote to row-level style when all colored cells share one color and cover the majority of the row
  if (
    bestColor &&
    (bestCount === totalMappedCols ||
      (counts.size === 1 && bestCount >= Math.max(2, Math.ceil(totalMappedCols * 0.6))) ||
      (coloredCount > 0 && bestCount >= Math.ceil(totalMappedCols * 0.75)))
  ) {
    return bestColor;
  }
  return undefined;
}

/**
 * Extracts exact font colors and cell fill colors from an OOXML Excel file
 * (.xlsx / .xlsm / .xltx / .xltm) for the given sheet and parsed invoice rows.
 *
 * Returns a Map keyed by the parsed row index (matching `parsedInvoices` order).
 * Gracefully returns an empty Map for non-OOXML formats or unstyled files.
 */
export async function extractExcelStylesForInvoices(
  bytes: Uint8Array,
  fileName: string,
  sheetName: string,
  colIdxToField: Map<number, keyof InvoiceRow>,
  parsedInvoices: InvoiceRow[]
): Promise<Map<number, ImportedRowStyleData>> {
  const result = new Map<number, ImportedRowStyleData>();
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  if (!OOXML_EXTENSIONS.has(ext) || colIdxToField.size === 0 || parsedInvoices.length === 0) {
    return result;
  }

  try {
    const zip = await JSZip.loadAsync(bytes);
    const workbookFile = zip.file("xl/workbook.xml");
    const relsFile = zip.file("xl/_rels/workbook.xml.rels");
    const stylesFile = zip.file("xl/styles.xml");

    if (!workbookFile || !relsFile || !stylesFile) {
      return result;
    }

    const [workbookXml, relsXml, stylesXml] = await Promise.all([
      workbookFile.async("string"),
      relsFile.async("string"),
      stylesFile.async("string"),
    ]);

    const themeFile = zip.file("xl/theme/theme1.xml");
    const themeXml = themeFile ? await themeFile.async("string") : null;

    const themeColors = parseThemeColors(themeXml);
    const xfStyles = parseStyles(stylesXml, themeColors);
    if (xfStyles.length === 0) return result;

    const sheetZipPath = resolveWorksheetZipPath(workbookXml, relsXml, sheetName);
    if (!sheetZipPath) return result;

    const sheetFile = zip.file(sheetZipPath);
    if (!sheetFile) return result;

    const sheetXml = await sheetFile.async("string");
    const sheetDoc = new DOMParser().parseFromString(sheetXml, "application/xml");

    // Collect style maps strictly for the 0-based Excel rows present in parsedInvoices
    const neededExcelRows = new Set<number>();
    parsedInvoices.forEach((inv) => {
      if (typeof inv._excelRowIndex === "number" && inv._excelRowIndex >= 0) {
        neededExcelRows.add(inv._excelRowIndex);
      }
    });
    if (neededExcelRows.size === 0) return result;

    const excelRowCellStyles = new Map<number, Map<keyof InvoiceRow, CellColorStyle>>();
    const excelRowDefaultStyle = new Map<number, CellColorStyle>();

    const rowNodes = sheetDoc.getElementsByTagNameNS("*", "row");
    for (let r = 0; r < rowNodes.length; r++) {
      const rowEl = rowNodes[r];
      const rAttr = parseInt(rowEl.getAttribute("r") || "", 10);
      const excelRowIdx = Number.isInteger(rAttr) && rAttr >= 1 ? rAttr - 1 : r;
      if (!neededExcelRows.has(excelRowIdx)) continue;

      const rowStyleAttr = rowEl.getAttribute("s");
      if (rowStyleAttr && rowEl.getAttribute("customFormat") === "1") {
        const sIdx = parseInt(rowStyleAttr, 10);
        if (Number.isInteger(sIdx) && sIdx >= 0 && sIdx < xfStyles.length) {
          const rs = xfStyles[sIdx];
          if (rs.bg || rs.color) {
            excelRowDefaultStyle.set(excelRowIdx, rs);
          }
        }
      }

      const cellNodes = getDirectChildrenByLocalName(rowEl, "c");
      const cellMap = new Map<keyof InvoiceRow, CellColorStyle>();
      for (let c = 0; c < cellNodes.length; c++) {
        const cellEl = cellNodes[c];
        const sAttr = cellEl.getAttribute("s");
        if (!sAttr) continue;
        const sIdx = parseInt(sAttr, 10);
        if (!Number.isInteger(sIdx) || sIdx < 0 || sIdx >= xfStyles.length) continue;

        const style = xfStyles[sIdx];
        if (!style.bg && !style.color) continue;

        const refAttr = cellEl.getAttribute("r");
        if (!refAttr) continue;
        const parsedRef = parseCellRef(refAttr);
        if (!parsedRef) continue;

        const fieldKey = colIdxToField.get(parsedRef.colIdx);
        if (!fieldKey) continue;

        cellMap.set(fieldKey, style);
      }

      if (cellMap.size > 0) {
        excelRowCellStyles.set(excelRowIdx, cellMap);
      }
    }

    const totalMappedCols = colIdxToField.size;

    parsedInvoices.forEach((inv, parsedIdx) => {
      const excelRowIdx = inv._excelRowIndex;
      if (typeof excelRowIdx !== "number") return;

      const cellMap = excelRowCellStyles.get(excelRowIdx);
      const rowDef = excelRowDefaultStyle.get(excelRowIdx);
      if (!cellMap && !rowDef) return;

      const bgCounts = new Map<string, number>();
      const colorCounts = new Map<string, number>();
      let bgColoredCount = 0;
      let textColoredCount = 0;

      if (cellMap) {
        cellMap.forEach((st) => {
          if (st.bg) {
            bgCounts.set(st.bg, (bgCounts.get(st.bg) || 0) + 1);
            bgColoredCount++;
          }
          if (st.color) {
            colorCounts.set(st.color, (colorCounts.get(st.color) || 0) + 1);
            textColoredCount++;
          }
        });
      }

      const rowStyle: CellColorStyle = {};
      const domBg = pickDominantColor(bgCounts, totalMappedCols, bgColoredCount) || rowDef?.bg;
      const domColor =
        pickDominantColor(colorCounts, totalMappedCols, textColoredCount) || rowDef?.color;

      if (domBg) rowStyle.bg = domBg;
      if (domColor) rowStyle.color = domColor;

      const cellStyles: Record<string, CellColorStyle> = {};
      if (cellMap) {
        cellMap.forEach((st, fieldKey) => {
          const override: CellColorStyle = {};
          if (st.bg && st.bg !== rowStyle.bg) override.bg = st.bg;
          if (st.color && st.color !== rowStyle.color) override.color = st.color;
          if (override.bg || override.color) {
            cellStyles[fieldKey] = override;
          }
        });
      }

      const hasRowStyle = Boolean(rowStyle.bg || rowStyle.color);
      const hasCellStyles = Object.keys(cellStyles).length > 0;
      if (hasRowStyle || hasCellStyles) {
        result.set(parsedIdx, {
          ...(hasRowStyle ? { rowStyle } : {}),
          ...(hasCellStyles ? { cellStyles } : {}),
        });
      }
    });
  } catch (err) {
    console.warn("Could not extract Excel styles:", err);
  }

  return result;
}
