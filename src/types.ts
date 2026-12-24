export interface InvoiceRow {
  _id: number;
  m: string;
  customerName: string;
  address: string;
  zone: string;
  product: string;
  phone: string;
  altPhone: string;
  amount: string;
  sender: string;
  code: string;
  rep: string;
  status: string;
  statusReason: string;
  adjustedPrice: string;
  date: string;
  net: string;
  shipping: string;
  closing: string;
  repCommission: string;
  daily: string;
  event: string;
  employeeName: string;
  notes?: string;
  repType?: string;
  archive?: string;
  _search?: string;
  _dup?: boolean;
  _excelRowIndex?: number;
}

export type HistoryActionType =
  | "cell_edit"
  | "delete"
  | "color_bg"
  | "color_text"
  | "bulk_update"
  | "code_gen"
  | "qr_assign";

export interface ActionHistoryEntry {
  entryId: string;
  actionType: HistoryActionType;
  id: number;
  customerName: string;
  sender?: string;
  code?: string;
  daily?: string;
  col: string;
  colLabel?: string;
  oldVal: string;
  newVal: string;
  time: string;
  date: string;
  timestamp: number;
  editorName: string;
  eventLabel?: string;
  reverted?: boolean;
  deletedRow?: InvoiceRow;
  deletedRawDbRow?: Record<string, any>;
  deletedRowStyle?: { bg?: string; color?: string };
  styleBefore?: { bg?: string; color?: string };
  styleAfter?: { bg?: string; color?: string };
}

export interface ColumnConfig {
  key: keyof InvoiceRow | string;
  label: string;
  visible: boolean;
  width?: number;
}

export interface StatCardConfig {
  key: string;
  label: string;
  visible: boolean;
}

