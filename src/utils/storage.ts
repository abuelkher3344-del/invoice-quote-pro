import {
  ACCENT_OPTIONS,
  CURRENCIES,
  DEFAULT_PERMISSIONS,
  DEMO_MAX_SAVED_DOCS,
  DEMO_STORE_IDENTITY,
  PRO_DEFAULT_STORE_IDENTITY,
  buildAutoDocNumber,
  createDefaultEmployees,
  createDemoSampleDocument,
  createDemoSampleQuote,
  createEmptyDocument,
  createEmptyLineItem,
  createId,
  createSampleCustomers,
  createSampleProducts,
  getNowTime24,
  getTodayIsoDate,
} from '../constants/defaults';
import type {
  AccentTheme,
  AppEdition,
  CurrencyCode,
  Customer,
  DocumentCounters,
  DocumentType,
  Employee,
  InventoryLog,
  InvoiceDocument,
  LineItem,
  PermissionKey,
  PermissionsConfig,
  Product,
  RoleGroup,
  StoreIdentity,
  ThemeMode,
} from '../types/invoice';
import { roundCurrency } from './formatters';
import { isValidLogoDataUrl } from './imageLogo';

const VALID_CURRENCIES = new Set<CurrencyCode>(
  Object.keys(CURRENCIES) as CurrencyCode[],
);
const VALID_ACCENTS = new Set<AccentTheme>(ACCENT_OPTIONS.map((a) => a.id));
const VALID_DOC_TYPES = new Set<DocumentType>([
  'tax_invoice',
  'simplified_invoice',
  'quote',
  'return',
]);
const VALID_ROLES = new Set<RoleGroup>(['owner', 'manager', 'cashier', 'staff']);

function getPrefix(edition: AppEdition): string {
  return edition === 'demo' ? 'iqp_demo_' : 'iqp_pro_';
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function safeReadJson<T>(key: string): T | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota exceeded errors gracefully
  }
}

function sanitizeNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : fallback;
}

function sanitizeAnyNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function sanitizeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function sanitizeStoreIdentity(
  raw: Partial<StoreIdentity> | null | undefined,
  edition: AppEdition,
): StoreIdentity {
  const base =
    edition === 'demo' ? DEMO_STORE_IDENTITY : PRO_DEFAULT_STORE_IDENTITY;
  if (!raw || typeof raw !== 'object') return { ...base };

  const currency = VALID_CURRENCIES.has(raw.defaultCurrency as CurrencyCode)
    ? (raw.defaultCurrency as CurrencyCode)
    : base.defaultCurrency;

  const accent = VALID_ACCENTS.has(raw.accent as AccentTheme)
    ? (raw.accent as AccentTheme)
    : base.accent;

  const defaultVatEnabled =
    typeof raw.defaultVatEnabled === 'boolean'
      ? raw.defaultVatEnabled
      : base.defaultVatEnabled;

  const defaultVatRate = Math.min(
    100,
    sanitizeNumber(raw.defaultVatRate, base.defaultVatRate),
  );

  if (edition === 'demo') {
    const logoImageDataUrl = isValidLogoDataUrl(raw.logoImageDataUrl)
      ? raw.logoImageDataUrl
      : null;
    const logoType =
      raw.logoType === 'image' && logoImageDataUrl ? 'image' : 'symbol';

    return {
      ...DEMO_STORE_IDENTITY,
      storeName:
        sanitizeString(raw.storeName, DEMO_STORE_IDENTITY.storeName).slice(0, 120) ||
        DEMO_STORE_IDENTITY.storeName,
      tagline: sanitizeString(raw.tagline, DEMO_STORE_IDENTITY.tagline).slice(0, 160),
      logoType,
      logoSymbol:
        sanitizeString(raw.logoSymbol, DEMO_STORE_IDENTITY.logoSymbol).slice(0, 8) ||
        DEMO_STORE_IDENTITY.logoSymbol,
      logoImageDataUrl,
      phone: sanitizeString(raw.phone, DEMO_STORE_IDENTITY.phone).slice(0, 40),
      whatsapp: sanitizeString(raw.whatsapp, DEMO_STORE_IDENTITY.whatsapp).slice(0, 40),
      email: sanitizeString(raw.email, DEMO_STORE_IDENTITY.email).slice(0, 100),
      address: sanitizeString(raw.address, DEMO_STORE_IDENTITY.address).slice(0, 220),
      commercialRegister: sanitizeString(
        raw.commercialRegister,
        DEMO_STORE_IDENTITY.commercialRegister,
      ).slice(0, 40),
      taxNumber: sanitizeString(raw.taxNumber, DEMO_STORE_IDENTITY.taxNumber).slice(0, 40),
      footerNote: sanitizeString(raw.footerNote, DEMO_STORE_IDENTITY.footerNote).slice(0, 240),
      defaultCurrency: currency,
      defaultVatEnabled,
      defaultVatRate,
      accent,
    };
  }

  const logoImageDataUrl = isValidLogoDataUrl(raw.logoImageDataUrl)
    ? raw.logoImageDataUrl
    : null;
  const logoType =
    raw.logoType === 'image' && logoImageDataUrl ? 'image' : 'symbol';

  return {
    storeName:
      sanitizeString(raw.storeName, base.storeName).slice(0, 120) ||
      base.storeName,
    tagline: sanitizeString(raw.tagline, base.tagline).slice(0, 160),
    logoType,
    logoSymbol:
      sanitizeString(raw.logoSymbol, base.logoSymbol).slice(0, 8) ||
      base.logoSymbol,
    logoImageDataUrl,
    phone: sanitizeString(raw.phone, base.phone).slice(0, 40),
    whatsapp: sanitizeString(raw.whatsapp, base.whatsapp).slice(0, 40),
    email: sanitizeString(raw.email, base.email).slice(0, 100),
    address: sanitizeString(raw.address, base.address).slice(0, 220),
    commercialRegister: sanitizeString(
      raw.commercialRegister,
      base.commercialRegister,
    ).slice(0, 40),
    taxNumber: sanitizeString(raw.taxNumber, base.taxNumber).slice(0, 40),
    footerNote: sanitizeString(raw.footerNote, base.footerNote).slice(0, 240),
    defaultCurrency: currency,
    defaultVatEnabled,
    defaultVatRate,
    accent,
  };
}

function sanitizeLineItem(raw: Partial<LineItem>): LineItem {
  return {
    id: sanitizeString(raw.id) || createId('item'),
    productId: sanitizeString(raw.productId) || undefined,
    itemCode: sanitizeString(raw.itemCode).slice(0, 40),
    name: sanitizeString(raw.name).slice(0, 240),
    unit: sanitizeString(raw.unit, 'حبة').slice(0, 30),
    quantity: sanitizeNumber(raw.quantity, 1),
    unitPrice: sanitizeNumber(raw.unitPrice, 0),
  };
}

function normalizeDocType(
  rawDocType: unknown,
  vatEnabled: boolean,
  vatRate: number,
): DocumentType {
  if (rawDocType === 'invoice') {
    return vatEnabled && vatRate > 0 ? 'tax_invoice' : 'simplified_invoice';
  }
  if (VALID_DOC_TYPES.has(rawDocType as DocumentType)) {
    return rawDocType as DocumentType;
  }
  return 'tax_invoice';
}

export function sanitizeInvoiceDocument(
  raw: Partial<InvoiceDocument> | null | undefined,
  fallbackIdentity: StoreIdentity,
): InvoiceDocument {
  if (!raw || typeof raw !== 'object') {
    return createEmptyDocument(
      'tax_invoice',
      buildAutoDocNumber('tax_invoice', 1),
      fallbackIdentity,
      getTodayIsoDate(),
      getNowTime24(),
    );
  }

  const vatEnabled =
    typeof raw.vatEnabled === 'boolean'
      ? raw.vatEnabled
      : fallbackIdentity.defaultVatEnabled;
  const vatRate = Math.min(
    100,
    sanitizeNumber(raw.vatRate, fallbackIdentity.defaultVatRate),
  );

  const docType = normalizeDocType(
    (raw as { docType?: unknown }).docType,
    vatEnabled,
    vatRate,
  );

  const currency = VALID_CURRENCIES.has(raw.currency as CurrencyCode)
    ? (raw.currency as CurrencyCode)
    : fallbackIdentity.defaultCurrency;

  const items =
    Array.isArray(raw.items) && raw.items.length > 0
      ? raw.items.map((item) => sanitizeLineItem(item ?? {}))
      : [createEmptyLineItem()];

  return {
    id: sanitizeString(raw.id) || createId('doc'),
    docType,
    docNumber: sanitizeString(
      raw.docNumber,
      buildAutoDocNumber(docType, 1),
    ).slice(0, 50),
    issueDate: sanitizeString(raw.issueDate, getTodayIsoDate()),
    issueTime: sanitizeString(raw.issueTime, getNowTime24()).slice(0, 10),
    secondaryDate: sanitizeString(raw.secondaryDate),
    customerId: sanitizeString(raw.customerId) || undefined,
    customerCode: sanitizeString(raw.customerCode).slice(0, 40) || undefined,
    customerName: sanitizeString(raw.customerName).slice(0, 120),
    customerPhone: sanitizeString(raw.customerPhone).slice(0, 40),
    customerTaxNumber: sanitizeString(raw.customerTaxNumber).slice(0, 40),
    customerAddress: sanitizeString(raw.customerAddress).slice(0, 220),
    customerPostalCode: sanitizeString(raw.customerPostalCode).slice(0, 20),
    referenceDocNumber: sanitizeString(raw.referenceDocNumber).slice(0, 60),
    returnReason: sanitizeString(raw.returnReason).slice(0, 200),
    convertedToInvoiceNumber:
      sanitizeString(raw.convertedToInvoiceNumber).slice(0, 60) || undefined,
    stockApplied: Boolean(raw.stockApplied),
    createdByEmployeeName:
      sanitizeString(raw.createdByEmployeeName).slice(0, 80) || undefined,
    items,
    discountType: raw.discountType === 'percent' ? 'percent' : 'fixed',
    discountValue: sanitizeNumber(raw.discountValue, 0),
    shippingFee: sanitizeNumber(raw.shippingFee, 0),
    vatEnabled,
    vatRate,
    currency,
    notes: sanitizeString(raw.notes).slice(0, 1000),
    updatedAt: sanitizeString(raw.updatedAt, new Date().toISOString()),
  };
}

export function sanitizeCustomer(raw: Partial<Customer>): Customer {
  const now = new Date().toISOString();
  return {
    id: sanitizeString(raw.id) || createId('cust'),
    code: sanitizeString(raw.code, 'CUST-001').slice(0, 40),
    name: sanitizeString(raw.name).slice(0, 120),
    phone: sanitizeString(raw.phone).slice(0, 40),
    taxNumber: sanitizeString(raw.taxNumber).slice(0, 40),
    address: sanitizeString(raw.address).slice(0, 220),
    postalCode: sanitizeString(raw.postalCode).slice(0, 20),
    notes: sanitizeString(raw.notes).slice(0, 400),
    createdAt: sanitizeString(raw.createdAt, now),
    updatedAt: sanitizeString(raw.updatedAt, now),
  };
}

export function sanitizeProduct(raw: Partial<Product>): Product {
  const now = new Date().toISOString();
  const vatRate = Math.min(100, sanitizeNumber(raw.vatRate, 15));
  const salePriceExclVat = sanitizeNumber(raw.salePriceExclVat, 0);
  const salePriceInclVat =
    typeof raw.salePriceInclVat === 'number' &&
    Number.isFinite(raw.salePriceInclVat) &&
    raw.salePriceInclVat >= 0
      ? raw.salePriceInclVat
      : roundCurrency(salePriceExclVat * (1 + vatRate / 100), 2);

  return {
    id: sanitizeString(raw.id) || createId('prd'),
    code: sanitizeString(raw.code, 'PRD-001').slice(0, 40),
    barcode: sanitizeString(raw.barcode).slice(0, 60),
    name: sanitizeString(raw.name).slice(0, 200),
    category: sanitizeString(raw.category, 'عام').slice(0, 60),
    unit: sanitizeString(raw.unit, 'حبة').slice(0, 30),
    purchasePrice: sanitizeNumber(raw.purchasePrice, 0),
    salePriceExclVat,
    vatRate,
    salePriceInclVat,
    stockQuantity: sanitizeNumber(raw.stockQuantity, 0),
    minStockAlert: sanitizeNumber(raw.minStockAlert, 5),
    description: sanitizeString(raw.description).slice(0, 400),
    updatedAt: sanitizeString(raw.updatedAt, now),
  };
}

export function sanitizeInventoryLog(raw: Partial<InventoryLog>): InventoryLog {
  const validTypes = new Set([
    'sale',
    'return',
    'adjustment_in',
    'adjustment_out',
    'initial',
  ]);
  return {
    id: sanitizeString(raw.id) || createId('invlog'),
    productId: sanitizeString(raw.productId),
    productCode: sanitizeString(raw.productCode).slice(0, 40),
    productName: sanitizeString(raw.productName).slice(0, 200),
    type: validTypes.has(raw.type ?? '')
      ? (raw.type as InventoryLog['type'])
      : 'adjustment_in',
    quantityDelta: sanitizeAnyNumber(raw.quantityDelta, 0),
    previousQty: sanitizeNumber(raw.previousQty, 0),
    newQty: sanitizeNumber(raw.newQty, 0),
    reference: sanitizeString(raw.reference).slice(0, 80),
    note: sanitizeString(raw.note).slice(0, 240),
    actorName: sanitizeString(raw.actorName, 'النظام').slice(0, 80),
    createdAt: sanitizeString(raw.createdAt, new Date().toISOString()),
  };
}

export function sanitizeEmployee(raw: Partial<Employee>): Employee {
  const now = new Date().toISOString();
  return {
    id: sanitizeString(raw.id) || createId('emp'),
    code: sanitizeString(raw.code, 'EMP-001').slice(0, 30),
    name: sanitizeString(raw.name, 'موظف').slice(0, 100),
    jobTitle: sanitizeString(raw.jobTitle, 'كاشير').slice(0, 60),
    roleGroup: VALID_ROLES.has(raw.roleGroup as RoleGroup)
      ? (raw.roleGroup as RoleGroup)
      : 'cashier',
    phone: sanitizeString(raw.phone).slice(0, 40),
    active: typeof raw.active === 'boolean' ? raw.active : true,
    createdAt: sanitizeString(raw.createdAt, now),
    updatedAt: sanitizeString(raw.updatedAt, now),
  };
}

export function sanitizePermissions(
  raw: Partial<PermissionsConfig> | null | undefined,
): PermissionsConfig {
  const result: PermissionsConfig = {
    owner: {
      locked: false,
      permissions: { ...DEFAULT_PERMISSIONS.owner.permissions },
    },
    manager: {
      locked: false,
      permissions: { ...DEFAULT_PERMISSIONS.manager.permissions },
    },
    cashier: {
      locked: false,
      permissions: { ...DEFAULT_PERMISSIONS.cashier.permissions },
    },
    staff: {
      locked: false,
      permissions: { ...DEFAULT_PERMISSIONS.staff.permissions },
    },
  };

  if (!raw || typeof raw !== 'object') return result;

  for (const role of ['owner', 'manager', 'cashier', 'staff'] as RoleGroup[]) {
    const incoming = raw[role];
    if (!incoming || typeof incoming !== 'object') continue;
    if (typeof incoming.locked === 'boolean') {
      result[role].locked = incoming.locked;
    }
    if (incoming.permissions && typeof incoming.permissions === 'object') {
      for (const perm of Object.keys(
        result[role].permissions,
      ) as PermissionKey[]) {
        if (typeof incoming.permissions[perm] === 'boolean') {
          result[role].permissions[perm] = incoming.permissions[perm];
        }
      }
    }
  }

  return result;
}

export function loadTheme(edition: AppEdition): ThemeMode {
  const raw = safeReadJson<string>(`${getPrefix(edition)}theme`);
  return raw === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: ThemeMode, edition: AppEdition): void {
  safeWriteJson(`${getPrefix(edition)}theme`, theme);
}

export function loadStoreIdentity(edition: AppEdition): StoreIdentity {
  const raw = safeReadJson<Partial<StoreIdentity>>(
    `${getPrefix(edition)}identity`,
  );
  return sanitizeStoreIdentity(raw, edition);
}

export function saveStoreIdentity(
  identity: StoreIdentity,
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}identity`, identity);
}

export function loadCounters(edition: AppEdition): DocumentCounters {
  const raw = safeReadJson<
    Partial<DocumentCounters> & { invoice?: number }
  >(`${getPrefix(edition)}counters`);
  const defaultSeq = edition === 'demo' ? 102 : 1;
  return {
    tax_invoice: Math.max(
      1,
      Math.floor(sanitizeNumber(raw?.tax_invoice ?? raw?.invoice, defaultSeq)),
    ),
    simplified_invoice: Math.max(
      1,
      Math.floor(sanitizeNumber(raw?.simplified_invoice, defaultSeq)),
    ),
    quote: Math.max(1, Math.floor(sanitizeNumber(raw?.quote, defaultSeq))),
    return: Math.max(1, Math.floor(sanitizeNumber(raw?.return, 1))),
  };
}

export function saveCounters(
  counters: DocumentCounters,
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}counters`, counters);
}

export function loadDraftDocument(
  edition: AppEdition,
  identity: StoreIdentity,
): InvoiceDocument {
  const raw = safeReadJson<Partial<InvoiceDocument>>(
    `${getPrefix(edition)}draft`,
  );
  if (!raw) {
    if (edition === 'demo') {
      return createDemoSampleDocument();
    }
    return createEmptyDocument(
      'tax_invoice',
      buildAutoDocNumber('tax_invoice', 1),
      identity,
    );
  }
  return sanitizeInvoiceDocument(raw, identity);
}

export function saveDraftDocument(
  doc: InvoiceDocument,
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}draft`, doc);
}

export function loadSavedDocuments(
  edition: AppEdition,
  identity: StoreIdentity,
): InvoiceDocument[] {
  const raw = safeReadJson<unknown[]>(`${getPrefix(edition)}saved`);
  if (!Array.isArray(raw)) {
    if (edition === 'demo') {
      return [createDemoSampleDocument(), createDemoSampleQuote()];
    }
    return [];
  }
  const sanitized = raw
    .filter((entry): entry is Partial<InvoiceDocument> =>
      Boolean(entry && typeof entry === 'object'),
    )
    .map((entry) => sanitizeInvoiceDocument(entry, identity));
  if (edition === 'demo') {
    return sanitized.slice(0, DEMO_MAX_SAVED_DOCS);
  }
  return sanitized;
}

export function saveSavedDocuments(
  docs: InvoiceDocument[],
  edition: AppEdition,
): void {
  const payload =
    edition === 'demo' ? docs.slice(0, DEMO_MAX_SAVED_DOCS) : docs;
  safeWriteJson(`${getPrefix(edition)}saved`, payload);
}

export function loadCustomers(edition: AppEdition): Customer[] {
  const raw = safeReadJson<unknown[]>(`${getPrefix(edition)}customers`);
  if (!Array.isArray(raw)) {
    return edition === 'demo' ? createSampleCustomers() : [];
  }
  return raw
    .filter((e): e is Partial<Customer> => Boolean(e && typeof e === 'object'))
    .map(sanitizeCustomer);
}

export function saveCustomers(
  customers: Customer[],
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}customers`, customers);
}

export function loadProducts(edition: AppEdition): Product[] {
  const raw = safeReadJson<unknown[]>(`${getPrefix(edition)}products`);
  if (!Array.isArray(raw)) {
    return edition === 'demo' ? createSampleProducts() : [];
  }
  return raw
    .filter((e): e is Partial<Product> => Boolean(e && typeof e === 'object'))
    .map(sanitizeProduct);
}

export function saveProducts(products: Product[], edition: AppEdition): void {
  safeWriteJson(`${getPrefix(edition)}products`, products);
}

export function loadInventoryLogs(edition: AppEdition): InventoryLog[] {
  const raw = safeReadJson<unknown[]>(`${getPrefix(edition)}inv_logs`);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((e): e is Partial<InventoryLog> =>
      Boolean(e && typeof e === 'object'),
    )
    .map(sanitizeInventoryLog)
    .slice(0, 300);
}

export function saveInventoryLogs(
  logs: InventoryLog[],
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}inv_logs`, logs.slice(0, 300));
}

export function loadEmployees(edition: AppEdition): Employee[] {
  const raw = safeReadJson<unknown[]>(`${getPrefix(edition)}employees`);
  if (!Array.isArray(raw) || raw.length === 0) {
    return createDefaultEmployees();
  }
  return raw
    .filter((e): e is Partial<Employee> => Boolean(e && typeof e === 'object'))
    .map(sanitizeEmployee);
}

export function saveEmployees(
  employees: Employee[],
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}employees`, employees);
}

export function loadPermissions(edition: AppEdition): PermissionsConfig {
  const raw = safeReadJson<Partial<PermissionsConfig>>(
    `${getPrefix(edition)}permissions`,
  );
  return sanitizePermissions(raw);
}

export function savePermissions(
  permissions: PermissionsConfig,
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}permissions`, permissions);
}

export function loadActiveEmployeeId(
  edition: AppEdition,
  employees: Employee[],
): string {
  const raw = safeReadJson<string>(`${getPrefix(edition)}active_emp`);
  if (raw && employees.some((e) => e.id === raw && e.active)) {
    return raw;
  }
  return employees.find((e) => e.active)?.id ?? employees[0]?.id ?? 'emp_owner';
}

export function saveActiveEmployeeId(
  employeeId: string,
  edition: AppEdition,
): void {
  safeWriteJson(`${getPrefix(edition)}active_emp`, employeeId);
}

export interface BackupPayload {
  app: 'AlFatoraAlThakiya' | 'InvoiceQuotePro';
  version: 1 | 2;
  exportedAt: string;
  identity: StoreIdentity;
  savedDocuments: InvoiceDocument[];
  counters: DocumentCounters;
  customers?: Customer[];
  products?: Product[];
  inventoryLogs?: InventoryLog[];
  employees?: Employee[];
  permissions?: PermissionsConfig;
}

export function buildBackupJson(
  identity: StoreIdentity,
  savedDocuments: InvoiceDocument[],
  counters: DocumentCounters,
  extras?: {
    customers?: Customer[];
    products?: Product[];
    inventoryLogs?: InventoryLog[];
    employees?: Employee[];
    permissions?: PermissionsConfig;
  },
): string {
  const payload: BackupPayload = {
    app: 'AlFatoraAlThakiya',
    version: 2,
    exportedAt: new Date().toISOString(),
    identity,
    savedDocuments,
    counters,
    customers: extras?.customers ?? [],
    products: extras?.products ?? [],
    inventoryLogs: extras?.inventoryLogs ?? [],
    employees: extras?.employees ?? createDefaultEmployees(),
    permissions: extras?.permissions ?? DEFAULT_PERMISSIONS,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(jsonText: string): {
  identity: StoreIdentity;
  savedDocuments: InvoiceDocument[];
  counters: DocumentCounters;
  customers: Customer[];
  products: Product[];
  inventoryLogs: InventoryLog[];
  employees: Employee[];
  permissions: PermissionsConfig;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('ملف النسخة الاحتياطية غير صالح أو تالف.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('بنية ملف النسخة الاحتياطية غير صحيحة.');
  }

  const record = parsed as Partial<BackupPayload> & {
    counters?: Partial<DocumentCounters> & { invoice?: number };
  };
  if (
    record.app !== 'AlFatoraAlThakiya' &&
    record.app !== 'InvoiceQuotePro'
  ) {
    throw new Error('هذا الملف لا يتبع تطبيق الفاتورة الذكية.');
  }

  const identity = sanitizeStoreIdentity(record.identity, 'pro');
  const savedDocuments = Array.isArray(record.savedDocuments)
    ? record.savedDocuments.map((d) => sanitizeInvoiceDocument(d, identity))
    : [];

  const counters: DocumentCounters = {
    tax_invoice: Math.max(
      1,
      Math.floor(
        sanitizeNumber(
          record.counters?.tax_invoice ?? record.counters?.invoice,
          1,
        ),
      ),
    ),
    simplified_invoice: Math.max(
      1,
      Math.floor(sanitizeNumber(record.counters?.simplified_invoice, 1)),
    ),
    quote: Math.max(
      1,
      Math.floor(sanitizeNumber(record.counters?.quote, 1)),
    ),
    return: Math.max(
      1,
      Math.floor(sanitizeNumber(record.counters?.return, 1)),
    ),
  };

  const customers = Array.isArray(record.customers)
    ? record.customers.map(sanitizeCustomer)
    : [];
  const products = Array.isArray(record.products)
    ? record.products.map(sanitizeProduct)
    : [];
  const inventoryLogs = Array.isArray(record.inventoryLogs)
    ? record.inventoryLogs.map(sanitizeInventoryLog)
    : [];
  const employees =
    Array.isArray(record.employees) && record.employees.length > 0
      ? record.employees.map(sanitizeEmployee)
      : createDefaultEmployees();
  const permissions = sanitizePermissions(record.permissions);

  return {
    identity,
    savedDocuments,
    counters,
    customers,
    products,
    inventoryLogs,
    employees,
    permissions,
  };
}
