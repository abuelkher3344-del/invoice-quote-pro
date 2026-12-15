export type AppEdition = 'pro' | 'demo';

export type DocumentType = 'invoice' | 'quote';

export type CurrencyCode = 'SAR' | 'AED' | 'KWD' | 'QAR' | 'EGP' | 'USD';

export type DiscountType = 'fixed' | 'percent';

export type AccentTheme = 'navy' | 'emerald' | 'indigo' | 'teal' | 'amber' | 'burgundy';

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
  address: string;
  taxNumber: string;
  defaultCurrency: CurrencyCode;
  defaultVatEnabled: boolean;
  defaultVatRate: number;
  accent: AccentTheme;
}

export interface LineItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceDocument {
  id: string;
  docType: DocumentType;
  docNumber: string;
  issueDate: string;
  secondaryDate: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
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
  invoice: number;
  quote: number;
}
