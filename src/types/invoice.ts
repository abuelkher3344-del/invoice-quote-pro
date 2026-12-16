export type AppEdition = 'pro' | 'demo';

export type AppSection =
  | 'invoices'
  | 'quotes'
  | 'returns'
  | 'customers'
  | 'products'
  | 'inventory'
  | 'settings';

export type DocumentType =
  | 'tax_invoice'
  | 'simplified_invoice'
  | 'quote'
  | 'return';

export type CurrencyCode = 'SAR' | 'AED' | 'KWD' | 'QAR' | 'EGP' | 'USD';

export type DiscountType = 'fixed' | 'percent';

export type AccentTheme =
  | 'navy'
  | 'emerald'
  | 'indigo'
  | 'teal'
  | 'amber'
  | 'burgundy';

export type ThemeMode = 'light' | 'dark';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  nameAr: string;
  decimals: number;
  defaultVatRate: number;
}

export interface AccentOption {
  id: AccentTheme;
  label: string;
  hex: string;
}

export interface StoreIdentity {
  storeName: string;
  tagline: string;
  logoType: 'symbol' | 'image';
  logoSymbol: string;
  logoImageDataUrl: string | null;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  commercialRegister: string;
  taxNumber: string;
  footerNote: string;
  defaultCurrency: CurrencyCode;
  defaultVatEnabled: boolean;
  defaultVatRate: number;
  accent: AccentTheme;
}

export interface LineItem {
  id: string;
  productId?: string;
  itemCode: string;
  name: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceDocument {
  id: string;
  docType: DocumentType;
  docNumber: string;
  issueDate: string;
  issueTime: string;
  secondaryDate: string;
  customerId?: string;
  customerCode?: string;
  customerName: string;
  customerPhone: string;
  customerTaxNumber: string;
  customerAddress: string;
  customerPostalCode: string;
  referenceDocNumber?: string;
  returnReason?: string;
  convertedToInvoiceNumber?: string;
  stockApplied?: boolean;
  createdByEmployeeName?: string;
  items: LineItem[];
  discountType: DiscountType;
  discountValue: number;
  shippingFee: number;
  vatEnabled: boolean;
  vatRate: number;
  currency: CurrencyCode;
  notes: string;
  updatedAt: string;
}

export interface CalculatedLineItem extends LineItem {
  unitPriceInclVat: number;
  lineSubtotal: number;
  lineVatAmount: number;
  lineTotalWithVat: number;
  lineTotal: number;
}

export interface InvoiceTotals {
  items: CalculatedLineItem[];
  validItemCount: number;
  totalQuantity: number;
  subtotal: number;
  discountAmount: number;
  discountWasClamped: boolean;
  afterDiscount: number;
  shippingAmount: number;
  taxableAmount: number;
  vatAmount: number;
  grandTotal: number;
  amountInWords: string;
}

export interface DocumentWording {
  title: string;
  badgeTitle: string;
  numberLabel: string;
  dateLabel: string;
  secondaryDateLabel: string;
  totalLabel: string;
  notesLabel: string;
  notesPlaceholder: string;
  saveButtonLabel: string;
  whatsappButtonLabel: string;
}

export interface DocumentCounters {
  tax_invoice: number;
  simplified_invoice: number;
  quote: number;
  return: number;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  phone: string;
  taxNumber: string;
  address: string;
  postalCode: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  code: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  purchasePrice: number;
  salePriceExclVat: number;
  vatRate: number;
  salePriceInclVat: number;
  stockQuantity: number;
  minStockAlert: number;
  description: string;
  updatedAt: string;
}

export type InventoryMovementType =
  | 'sale'
  | 'return'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'initial';

export interface InventoryLog {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  type: InventoryMovementType;
  quantityDelta: number;
  previousQty: number;
  newQty: number;
  reference: string;
  note: string;
  actorName: string;
  createdAt: string;
}

export type RoleGroup = 'owner' | 'manager' | 'cashier' | 'staff';

export type PermissionKey =
  | 'editPrices'
  | 'applyDiscount'
  | 'manageReturns'
  | 'manageInventory'
  | 'manageCustomers'
  | 'manageProducts'
  | 'manageSettings'
  | 'viewReports'
  | 'deleteDocuments';

export interface RolePermissionSet {
  locked: boolean;
  permissions: Record<PermissionKey, boolean>;
}

export type PermissionsConfig = Record<RoleGroup, RolePermissionSet>;

export interface Employee {
  id: string;
  code: string;
  name: string;
  jobTitle: string;
  roleGroup: RoleGroup;
  phone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
