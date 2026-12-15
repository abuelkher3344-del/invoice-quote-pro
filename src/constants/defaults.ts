import type {
  AccentOption,
  CurrencyCode,
  CurrencyMeta,
  DocumentType,
  InvoiceDocument,
  LineItem,
  StoreIdentity,
} from '../types/invoice';

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  SAR: {
    code: 'SAR',
    symbol: 'ر.س',
    nameAr: 'ريال سعودي',
    decimals: 2,
    defaultVatRate: 15,
  },
  AED: {
    code: 'AED',
    symbol: 'د.إ',
    nameAr: 'درهم إماراتي',
    decimals: 2,
    defaultVatRate: 5,
  },
  KWD: {
    code: 'KWD',
    symbol: 'د.ك',
    nameAr: 'دينار كويتي',
    decimals: 3,
    defaultVatRate: 0,
  },
  QAR: {
    code: 'QAR',
    symbol: 'ر.ق',
    nameAr: 'ريال قطري',
    decimals: 2,
    defaultVatRate: 0,
  },
  EGP: {
    code: 'EGP',
    symbol: 'ج.م',
    nameAr: 'جنيه مصري',
    decimals: 2,
    defaultVatRate: 14,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    nameAr: 'دولار أمريكي',
    decimals: 2,
    defaultVatRate: 0,
  },
};

export const CURRENCY_LIST: CurrencyMeta[] = [
  CURRENCIES.SAR,
  CURRENCIES.AED,
  CURRENCIES.KWD,
  CURRENCIES.QAR,
  CURRENCIES.EGP,
  CURRENCIES.USD,
];

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'navy', label: 'أزرق تنفيذي', hex: '#1e3a8a' },
  { id: 'emerald', label: 'أخضر تجاري', hex: '#059669' },
  { id: 'indigo', label: 'نيلي حديث', hex: '#4f46e5' },
  { id: 'teal', label: 'تركوازي أنيق', hex: '#0d9488' },
  { id: 'amber', label: 'ذهبي دافئ', hex: '#b45309' },
  { id: 'burgundy', label: 'عنابي فاخر', hex: '#9f1239' },
];

export const LOGO_SYMBOL_PRESETS = ['🧾', '🏪', '✨', '📦', '💼', '🛍️', '⚙️', '💎'];

export const QUICK_NOTES_INVOICE = [
  'الدفع نقداً أو تحويل بنكي عند الاستلام.',
  'تم سداد كامل المبلغ المستحق.',
  'يرجى مراجعة الأصناف عند الاستلام، الاستبدال خلال 7 أيام.',
  'الشحن والتوصيل خلال 24 إلى 48 ساعة عمل.',
];

export const QUICK_NOTES_QUOTE = [
  'يسري عرض السعر هذا لمدة 14 يوماً من تاريخه.',
  'الأسعار تشمل التجهيز والتغليف ولا تشمل التمديدات الإضافية.',
  'مدة التنفيذ والتسليم: 3 أيام عمل من تاريخ اعتماد العرض.',
  'دفعة أولى 50% عند التعميد و50% عند التسليم النهائي.',
];

export const DEMO_MAX_SAVED_DOCS = 2;

export const DEMO_BANNER_TEXT =
  'نسخة معاينة تجريبية للعميل — جرّب إنشاء الفواتير وعروض الأسعار والطباعة A4 ونسخ الواتساب. لامتلاك النسخة الكاملة باسم وشعار متجرك تواصل مع البائع.';

export const DEMO_STORE_IDENTITY: StoreIdentity = {
  storeName: 'متجر النخبة التجاري (نموذج معاينة)',
  tagline: 'تجارة إلكترونية وخدمات رقمية متكاملة',
  logoType: 'symbol',
  logoSymbol: '🧾',
  logoImageDataUrl: null,
  phone: '0500000000',
  address: 'الرياض — طريق الملك فهد، المملكة العربية السعودية',
  taxNumber: '300123456700003',
  defaultCurrency: 'SAR',
  defaultVatEnabled: true,
  defaultVatRate: 15,
  accent: 'navy',
};

export const PRO_DEFAULT_STORE_IDENTITY: StoreIdentity = {
  storeName: 'اسم متجرك أو شركتك',
  tagline: 'للخدمات والمنتجات التجارية',
  logoType: 'symbol',
  logoSymbol: '🧾',
  logoImageDataUrl: null,
  phone: '',
  address: '',
  taxNumber: '',
  defaultCurrency: 'SAR',
  defaultVatEnabled: true,
  defaultVatRate: 15,
  accent: 'navy',
};

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyLineItem(): LineItem {
  return {
    id: createId('item'),
    name: '',
    quantity: 1,
    unitPrice: 0,
  };
}

export function buildAutoDocNumber(
  docType: DocumentType,
  sequence: number,
  year: number = new Date().getFullYear(),
): string {
  const prefix = docType === 'quote' ? 'QT' : 'INV';
  const padded = String(Math.max(1, Math.floor(sequence))).padStart(4, '0');
  return `${prefix}-${year}-${padded}`;
}

export function swapDocNumberPrefix(currentNumber: string, newDocType: DocumentType): string {
  const trimmed = currentNumber.trim();
  const targetPrefix = newDocType === 'quote' ? 'QT-' : 'INV-';
  if (/^(INV|QT)-/i.test(trimmed)) {
    return trimmed.replace(/^(INV|QT)-/i, targetPrefix);
  }
  return trimmed;
}

export function createEmptyDocument(
  docType: DocumentType,
  docNumber: string,
  identity: StoreIdentity,
  todayIso: string = getTodayIsoDate(),
): InvoiceDocument {
  return {
    id: createId('doc'),
    docType,
    docNumber,
    issueDate: todayIso,
    secondaryDate: '',
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    items: [createEmptyLineItem()],
    discountType: 'fixed',
    discountValue: 0,
    shippingFee: 0,
    vatEnabled: identity.defaultVatEnabled,
    vatRate: identity.defaultVatRate,
    currency: identity.defaultCurrency,
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoSampleDocument(
  todayIso: string = getTodayIsoDate(),
): InvoiceDocument {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 14);
  const secondaryDate = getTodayIsoDate(futureDate);

  return {
    id: 'demo_sample_doc_1',
    docType: 'invoice',
    docNumber: buildAutoDocNumber('invoice', 101),
    issueDate: todayIso,
    secondaryDate,
    customerName: 'مؤسسة الأفق الحديث للتجارة',
    customerPhone: '0551234567',
    customerAddress: 'جدة — حي الروضة',
    items: [
      {
        id: 'demo_item_1',
        name: 'تصميم وتجهيز هوية متجر إلكتروني متكامل',
        quantity: 1,
        unitPrice: 1450,
      },
      {
        id: 'demo_item_2',
        name: 'باقة عبوات تغليف فاخرة مطبوعة (500 قطعة)',
        quantity: 2,
        unitPrice: 280,
      },
      {
        id: 'demo_item_3',
        name: 'تهيئة بوابة الدفع وربط شركات الشحن',
        quantity: 1,
        unitPrice: 350,
      },
    ],
    discountType: 'percent',
    discountValue: 10,
    shippingFee: 45,
    vatEnabled: true,
    vatRate: 15,
    currency: 'SAR',
    notes: 'الدفع تحويل بنكي أو مدى عند التسليم. الضمان والدعم الفني مشمول لمدة 30 يوماً.',
    updatedAt: new Date().toISOString(),
  };
}
