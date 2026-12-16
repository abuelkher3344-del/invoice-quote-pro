import type {
  AccentOption,
  CurrencyCode,
  CurrencyMeta,
  Customer,
  DocumentType,
  Employee,
  InvoiceDocument,
  LineItem,
  PermissionKey,
  PermissionsConfig,
  Product,
  RoleGroup,
  StoreIdentity,
} from '../types/invoice';

export const APP_NAME_AR = 'الفاتورة الذكية';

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

export const PRODUCT_UNITS = [
  'حبة',
  'قطعة',
  'كرتون',
  'عبوة',
  'كيلو',
  'متر',
  'خدمة',
  'باقة',
];

export const PRODUCT_CATEGORIES = [
  'عام',
  'إلكترونيات',
  'مستلزمات مكتبية',
  'خدمات رقمية',
  'تغليف وشحن',
  'قطع غيار',
  'أغذية ومشروبات',
  'أخرى',
];

export const JOB_TITLES = [
  'مدير عام',
  'مدير فرع',
  'محاسب',
  'كاشير',
  'مسؤول مخزون',
  'مسؤول مبيعات',
  'خدمة عملاء',
  'مشرف وردية',
  'أمين مستودع',
  'مسؤول مشتريات',
  'مدقق مالي',
];

export const ROLE_GROUP_LABELS: Record<
  RoleGroup,
  { label: string; badge: string; description: string }
> = {
  owner: {
    label: 'المالك',
    badge: 'صلاحية المالك',
    description: 'التحكم الكامل في المؤسسة، الموظفين، والأقفال الأمنية.',
  },
  manager: {
    label: 'المدير',
    badge: 'صلاحية المدير',
    description: 'إدارة المبيعات والمخزون والعملاء والمرتجعات مع إمكانية الإيقاف/الفتح.',
  },
  cashier: {
    label: 'الكاشير',
    badge: 'صلاحية الكاشير',
    description: 'إصدار الفواتير وعروض الأسعار مع قفل/فتح تعديل الأسعار والإعدادات.',
  },
  staff: {
    label: 'الموظفون / المحاسب / المخزون',
    badge: 'صلاحية الموظف',
    description: 'باقي الوظائف التشغيلية حسب صلاحيات كل قسم.',
  },
};

export const PERMISSION_LABELS: Record<
  PermissionKey,
  { label: string; description: string }
> = {
  editPrices: {
    label: 'تعديل الأسعار',
    description: 'السماح بتغيير سعر البيع مباشرة داخل الفاتورة أو عرض السعر',
  },
  applyDiscount: {
    label: 'تطبيق الخصم',
    description: 'منح خصم مبلغ ثابت أو نسبة مئوية على المستندات',
  },
  manageReturns: {
    label: 'إدارة المرتجعات',
    description: 'إصدار إشعارات المرتجع وربطها بالفواتير وإعادة المخزون',
  },
  manageInventory: {
    label: 'إدارة المخزون',
    description: 'تعديل الكميات يدوياً واستعراض حركة المخزون وتنبيهات النقص',
  },
  manageCustomers: {
    label: 'تكويد العملاء',
    description: 'إضافة وتعديل وحذف سجلات العملاء والبيانات الضريبية',
  },
  manageProducts: {
    label: 'تكويد المنتجات',
    description: 'إضافة وتعديل وحذف الأصناف وأسعار الشراء والبيع',
  },
  manageSettings: {
    label: 'إعدادات المتجر والموظفين',
    description: 'تعديل بيانات المؤسسة، الموظفين، وأقفال الصلاحيات',
  },
  viewReports: {
    label: 'عرض الملخصات والتقارير',
    description: 'الاطلاع على صافي المبيعات وقيمة المخزون وإجماليات المرتجعات',
  },
  deleteDocuments: {
    label: 'حذف المستندات المحفوظة',
    description: 'حذف الفواتير أو عروض الأسعار أو المرتجعات من السجل',
  },
};

export const DEFAULT_PERMISSIONS: PermissionsConfig = {
  owner: {
    locked: false,
    permissions: {
      editPrices: true,
      applyDiscount: true,
      manageReturns: true,
      manageInventory: true,
      manageCustomers: true,
      manageProducts: true,
      manageSettings: true,
      viewReports: true,
      deleteDocuments: true,
    },
  },
  manager: {
    locked: false,
    permissions: {
      editPrices: true,
      applyDiscount: true,
      manageReturns: true,
      manageInventory: true,
      manageCustomers: true,
      manageProducts: true,
      manageSettings: true,
      viewReports: true,
      deleteDocuments: false,
    },
  },
  cashier: {
    locked: false,
    permissions: {
      editPrices: false,
      applyDiscount: true,
      manageReturns: false,
      manageInventory: false,
      manageCustomers: true,
      manageProducts: false,
      manageSettings: false,
      viewReports: false,
      deleteDocuments: false,
    },
  },
  staff: {
    locked: false,
    permissions: {
      editPrices: false,
      applyDiscount: false,
      manageReturns: true,
      manageInventory: true,
      manageCustomers: true,
      manageProducts: true,
      manageSettings: false,
      viewReports: true,
      deleteDocuments: false,
    },
  },
};

export const QUICK_NOTES_INVOICE = [
  'الدفع نقداً أو تحويل بنكي / مدى عند الاستلام.',
  'تم سداد كامل المبلغ المستحق.',
  'يرجى مراجعة الأصناف عند الاستلام، الاستبدال خلال 7 أيام وفق الفاتورة.',
  'الشحن والتوصيل خلال 24 إلى 48 ساعة عمل.',
];

export const QUICK_NOTES_QUOTE = [
  'يسري عرض السعر هذا لمدة 14 يوماً من تاريخه.',
  'الأسعار الموضحة لا تشمل أي إضافات غير مذكورة في العرض.',
  'مدة التنفيذ والتسليم: 3 أيام عمل من تاريخ اعتماد العرض.',
  'دفعة أولى 50% عند التعميد و50% عند التسليم النهائي.',
];

export const QUICK_NOTES_RETURN = [
  'تم استلام الأصناف المرتجعة بحالتها الأصلية وإعادتها للمخزون.',
  'تمت تسوية قيمة المرتجع من رصيد الفاتورة المرجعية.',
  'مرتجع مطابق لسياسة الاسترجاع خلال المدة النظامية.',
];

export const DEMO_MAX_SAVED_DOCS = 10;

export const DEMO_BANNER_TEXT =
  'نسخة المعاينة التفاعلية لتطبيق الفاتورة الذكية — جرّب الفواتير الضريبية والمبسطة، عروض الأسعار، المرتجعات، المخزون، وصلاحيات القفل والفتح مباشرة.';

export const DEMO_STORE_IDENTITY: StoreIdentity = {
  storeName: 'مؤسسة الفاتورة الذكية للتجارة',
  tagline: 'حلول التجارة الذكية والتوريدات والخدمات المتكاملة',
  logoType: 'symbol',
  logoSymbol: '🧾',
  logoImageDataUrl: null,
  phone: '0500123456',
  whatsapp: '966500123456',
  email: 'sales@smart-invoice.sa',
  address: 'الرياض — طريق الملك فهد، حي العليا، المملكة العربية السعودية',
  commercialRegister: '1010456789',
  taxNumber: '300123456700003',
  footerNote: 'شكراً لتعاملكم معنا — تسعدنا خدمتكم دائماً عبر الفاتورة الذكية',
  defaultCurrency: 'SAR',
  defaultVatEnabled: true,
  defaultVatRate: 15,
  accent: 'navy',
};

export const PRO_DEFAULT_STORE_IDENTITY: StoreIdentity = {
  storeName: 'اسم مؤسستك أو متجرك التجاري',
  tagline: 'للمنتجات والخدمات التجارية',
  logoType: 'symbol',
  logoSymbol: '🧾',
  logoImageDataUrl: null,
  phone: '',
  whatsapp: '',
  email: '',
  address: '',
  commercialRegister: '',
  taxNumber: '',
  footerNote: 'شكراً لتعاملكم معنا — تطبق الشروط والأحكام',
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

export function getNowTime24(now: Date = new Date()): string {
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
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
    itemCode: '',
    name: '',
    unit: 'حبة',
    quantity: 1,
    unitPrice: 0,
  };
}

export function getDocPrefix(docType: DocumentType): string {
  switch (docType) {
    case 'quote':
      return 'QT';
    case 'return':
      return 'RET';
    case 'simplified_invoice':
      return 'SINV';
    case 'tax_invoice':
    default:
      return 'INV';
  }
}

export function buildAutoDocNumber(
  docType: DocumentType,
  sequence: number,
  year: number = new Date().getFullYear(),
): string {
  const prefix = getDocPrefix(docType);
  const padded = String(Math.max(1, Math.floor(sequence))).padStart(4, '0');
  return `${prefix}-${year}-${padded}`;
}

export function swapDocNumberPrefix(
  currentNumber: string,
  newDocType: DocumentType,
): string {
  const trimmed = currentNumber.trim();
  const targetPrefix = `${getDocPrefix(newDocType)}-`;
  if (/^(INV|SINV|QT|RET)-/i.test(trimmed)) {
    return trimmed.replace(/^(INV|SINV|QT|RET)-/i, targetPrefix);
  }
  return trimmed;
}

export function createEmptyDocument(
  docType: DocumentType,
  docNumber: string,
  identity: StoreIdentity,
  todayIso: string = getTodayIsoDate(),
  issueTime: string = getNowTime24(),
): InvoiceDocument {
  return {
    id: createId('doc'),
    docType,
    docNumber,
    issueDate: todayIso,
    issueTime,
    secondaryDate: '',
    customerName: '',
    customerPhone: '',
    customerTaxNumber: '',
    customerAddress: '',
    customerPostalCode: '',
    referenceDocNumber: '',
    returnReason: '',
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

export function createDefaultEmployees(): Employee[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'emp_owner',
      code: 'EMP-001',
      name: 'مالك المؤسسة',
      jobTitle: 'مدير عام',
      roleGroup: 'owner',
      phone: '0500123456',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'emp_manager',
      code: 'EMP-002',
      name: 'أحمد العتيبي',
      jobTitle: 'مدير فرع',
      roleGroup: 'manager',
      phone: '0551122334',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'emp_cashier',
      code: 'EMP-003',
      name: 'سارة القحطاني',
      jobTitle: 'كاشير',
      roleGroup: 'cashier',
      phone: '0567788990',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSampleCustomers(): Customer[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'cust_sample_1',
      code: 'CUST-001',
      name: 'شركة الأفق الحديث للتجارة',
      phone: '0551234567',
      taxNumber: '310456789000003',
      address: 'الرياض — حي الملز، شارع الستين',
      postalCode: '12641',
      notes: 'عميل مؤسسات — تحويل بنكي',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'cust_sample_2',
      code: 'CUST-002',
      name: 'مؤسسة النخبة للتجهيزات',
      phone: '0509876543',
      taxNumber: '300987654300003',
      address: 'جدة — حي الروضة، شارع الأمير سلطان',
      postalCode: '23434',
      notes: 'توريد أسبوعي',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'cust_sample_3',
      code: 'CUST-003',
      name: 'خالد بن سعد الدوسري',
      phone: '0543210987',
      taxNumber: '',
      address: 'الدمام — حي الشاطئ الغربي',
      postalCode: '32413',
      notes: 'عميل أفراد',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSampleProducts(): Product[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'prd_sample_1',
      code: 'PRD-101',
      barcode: '6281000001015',
      name: 'جهاز قارئ باركود لاسلكي ثنائي الأبعاد',
      category: 'إلكترونيات',
      unit: 'حبة',
      purchasePrice: 185,
      salePriceExclVat: 280,
      vatRate: 15,
      salePriceInclVat: 322,
      stockQuantity: 24,
      minStockAlert: 5,
      description: 'يدعم قراءة الباركود ورمز QR بسرعة عالية',
      updatedAt: now,
    },
    {
      id: 'prd_sample_2',
      code: 'PRD-102',
      barcode: '6281000001022',
      name: 'طابعة فواتير حرارية USB + شبكة 80mm',
      category: 'إلكترونيات',
      unit: 'حبة',
      purchasePrice: 310,
      salePriceExclVat: 450,
      vatRate: 15,
      salePriceInclVat: 517.5,
      stockQuantity: 12,
      minStockAlert: 4,
      description: 'طابعة نقاط بيع سريعة مع قص تلقائي',
      updatedAt: now,
    },
    {
      id: 'prd_sample_3',
      code: 'PRD-103',
      barcode: '6281000001039',
      name: 'ورق كاشير حراري 80×80 (كرتون 50 رول)',
      category: 'مستلزمات مكتبية',
      unit: 'كرتون',
      purchasePrice: 65,
      salePriceExclVat: 95,
      vatRate: 15,
      salePriceInclVat: 109.25,
      stockQuantity: 3,
      minStockAlert: 5,
      description: 'ورق حراري عالي النقاء خالي من الغبار',
      updatedAt: now,
    },
    {
      id: 'prd_sample_4',
      code: 'PRD-104',
      barcode: '6281000001046',
      name: 'باقة تصميم وتجهيز هوية متجر متكاملة',
      category: 'خدمات رقمية',
      unit: 'باقة',
      purchasePrice: 400,
      salePriceExclVat: 1200,
      vatRate: 15,
      salePriceInclVat: 1380,
      stockQuantity: 50,
      minStockAlert: 5,
      description: 'تشمل الشعار والبطاقات وقوالب الفواتير',
      updatedAt: now,
    },
    {
      id: 'prd_sample_5',
      code: 'PRD-105',
      barcode: '6281000001053',
      name: 'عبوات تغليف شحن مقوى (100 قطعة)',
      category: 'تغليف وشحن',
      unit: 'عبوة',
      purchasePrice: 90,
      salePriceExclVat: 140,
      vatRate: 15,
      salePriceInclVat: 161,
      stockQuantity: 0,
      minStockAlert: 3,
      description: 'كرتون ثلاثي الطبقات للشحن الآمن',
      updatedAt: now,
    },
  ];
}

export function createDemoSampleDocument(
  todayIso: string = getTodayIsoDate(),
): InvoiceDocument {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 14);
  const secondaryDate = getTodayIsoDate(futureDate);

  return {
    id: 'demo_sample_doc_1',
    docType: 'tax_invoice',
    docNumber: buildAutoDocNumber('tax_invoice', 101),
    issueDate: todayIso,
    issueTime: getNowTime24(),
    secondaryDate,
    customerId: 'cust_sample_1',
    customerCode: 'CUST-001',
    customerName: 'شركة الأفق الحديث للتجارة',
    customerPhone: '0551234567',
    customerTaxNumber: '310456789000003',
    customerAddress: 'الرياض — حي الملز، شارع الستين',
    customerPostalCode: '12641',
    items: [
      {
        id: 'demo_item_1',
        productId: 'prd_sample_2',
        itemCode: 'PRD-102',
        name: 'طابعة فواتير حرارية USB + شبكة 80mm',
        unit: 'حبة',
        quantity: 2,
        unitPrice: 450,
      },
      {
        id: 'demo_item_2',
        productId: 'prd_sample_1',
        itemCode: 'PRD-101',
        name: 'جهاز قارئ باركود لاسلكي ثنائي الأبعاد',
        unit: 'حبة',
        quantity: 1,
        unitPrice: 280,
      },
      {
        id: 'demo_item_3',
        productId: 'prd_sample_3',
        itemCode: 'PRD-103',
        name: 'ورق كاشير حراري 80×80 (كرتون 50 رول)',
        unit: 'كرتون',
        quantity: 3,
        unitPrice: 95,
      },
    ],
    discountType: 'fixed',
    discountValue: 65,
    shippingFee: 0,
    vatEnabled: true,
    vatRate: 15,
    currency: 'SAR',
    notes: 'الدفع تحويل بنكي أو شبكة مدى عند التسليم. الضمان مشمول لمدة سنة.',
    createdByEmployeeName: 'مالك المؤسسة',
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoSampleQuote(
  todayIso: string = getTodayIsoDate(),
): InvoiceDocument {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 14);
  return {
    id: 'demo_sample_quote_1',
    docType: 'quote',
    docNumber: buildAutoDocNumber('quote', 101),
    issueDate: todayIso,
    issueTime: getNowTime24(),
    secondaryDate: getTodayIsoDate(futureDate),
    customerId: 'cust_sample_2',
    customerCode: 'CUST-002',
    customerName: 'مؤسسة النخبة للتجهيزات',
    customerPhone: '0509876543',
    customerTaxNumber: '300987654300003',
    customerAddress: 'جدة — حي الروضة، شارع الأمير سلطان',
    customerPostalCode: '23434',
    items: [
      {
        id: 'demo_q_item_1',
        productId: 'prd_sample_4',
        itemCode: 'PRD-104',
        name: 'باقة تصميم وتجهيز هوية متجر متكاملة',
        unit: 'باقة',
        quantity: 1,
        unitPrice: 1200,
      },
      {
        id: 'demo_q_item_2',
        productId: 'prd_sample_1',
        itemCode: 'PRD-101',
        name: 'جهاز قارئ باركود لاسلكي ثنائي الأبعاد',
        unit: 'حبة',
        quantity: 2,
        unitPrice: 280,
      },
    ],
    discountType: 'percent',
    discountValue: 5,
    shippingFee: 0,
    vatEnabled: true,
    vatRate: 15,
    currency: 'SAR',
    notes: 'يسري عرض السعر هذا لمدة 14 يوماً من تاريخه، ويمكن تحويله لفاتورة بضغطة زر.',
    createdByEmployeeName: 'أحمد العتيبي',
    updatedAt: new Date().toISOString(),
  };
}
