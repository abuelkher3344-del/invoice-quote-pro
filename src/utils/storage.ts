import {
  ACCENT_OPTIONS,
  CURRENCIES,
  DEMO_MAX_SAVED_DOCS,
  DEMO_STORE_IDENTITY,
  PRO_DEFAULT_STORE_IDENTITY,
  buildAutoDocNumber,
  createDemoSampleDocument,
  createEmptyDocument,
  createEmptyLineItem,
  createId,
  getTodayIsoDate,
} from '../constants/defaults';
import type {
  AccentTheme,
  AppEdition,
  CurrencyCode,
  DocumentCounters,
  InvoiceDocument,
  LineItem,
  StoreIdentity,
  ThemeMode,
} from '../types/invoice';
import { isValidLogoDataUrl } from './imageLogo';

const VALID_CURRENCIES = new Set<CurrencyCode>(Object.keys(CURRENCIES) as CurrencyCode[]);
const VALID_ACCENTS = new Set<AccentTheme>(ACCENT_OPTIONS.map((a) => a.id));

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
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function sanitizeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function sanitizeStoreIdentity(
  raw: Partial<StoreIdentity> | null | undefined,
  edition: AppEdition,
): StoreIdentity {
  const base = edition === 'demo' ? DEMO_STORE_IDENTITY : PRO_DEFAULT_STORE_IDENTITY;
  if (!raw || typeof raw !== 'object') return { ...base };

  const currency = VALID_CURRENCIES.has(raw.defaultCurrency as CurrencyCode)
    ? (raw.defaultCurrency as CurrencyCode)
    : base.defaultCurrency;

  const accent = VALID_ACCENTS.has(raw.accent as AccentTheme)
    ? (raw.accent as AccentTheme)
    : base.accent;

  const defaultVatEnabled =
    typeof raw.defaultVatEnabled === 'boolean' ? raw.defaultVatEnabled : base.defaultVatEnabled;

  const defaultVatRate = Math.min(100, sanitizeNumber(raw.defaultVatRate, base.defaultVatRate));

  if (edition === 'demo') {
    // In demo edition, allow testing currency, VAT, and accent color while keeping store branding locked
    return {
      ...DEMO_STORE_IDENTITY,
      defaultCurrency: currency,
      defaultVatEnabled,
      defaultVatRate,
      accent,
    };
  }

  const logoImageDataUrl = isValidLogoDataUrl(raw.logoImageDataUrl) ? raw.logoImageDataUrl : null;
  const logoType =
    raw.logoType === 'image' && logoImageDataUrl ? 'image' : 'symbol';

  return {
    storeName: sanitizeString(raw.storeName, base.storeName).slice(0, 120) || base.storeName,
    tagline: sanitizeString(raw.tagline, base.tagline).slice(0, 160),
    logoType,
    logoSymbol: sanitizeString(raw.logoSymbol, base.logoSymbol).slice(0, 8) || base.logoSymbol,
    logoImageDataUrl,
    phone: sanitizeString(raw.phone, base.phone).slice(0, 40),
    address: sanitizeString(raw.address, base.address).slice(0, 200),
    taxNumber: sanitizeString(raw.taxNumber, base.taxNumber).slice(0, 40),
    defaultCurrency: currency,
    defaultVatEnabled,
    defaultVatRate,
    accent,
  };
}

function sanitizeLineItem(raw: Partial<LineItem>): LineItem {
  return {
    id: sanitizeString(raw.id) || createId('item'),
    name: sanitizeString(raw.name).slice(0, 240),
    quantity: sanitizeNumber(raw.quantity, 1),
    unitPrice: sanitizeNumber(raw.unitPrice, 0),
  };
}

export function sanitizeInvoiceDocument(
  raw: Partial<InvoiceDocument> | null | undefined,
  fallbackIdentity: StoreIdentity,
): InvoiceDocument {
  if (!raw || typeof raw !== 'object') {
    return createEmptyDocument(
      'invoice',
      buildAutoDocNumber('invoice', 1),
      fallbackIdentity,
      getTodayIsoDate(),
    );
  }

  const docType = raw.docType === 'quote' ? 'quote' : 'invoice';
  const currency = VALID_CURRENCIES.has(raw.currency as CurrencyCode)
    ? (raw.currency as CurrencyCode)
    : fallbackIdentity.defaultCurrency;

  const items = Array.isArray(raw.items) && raw.items.length > 0
    ? raw.items.map((item) => sanitizeLineItem(item ?? {}))
    : [createEmptyLineItem()];

  return {
    id: sanitizeString(raw.id) || createId('doc'),
    docType,
    docNumber: sanitizeString(raw.docNumber, buildAutoDocNumber(docType, 1)).slice(0, 50),
    issueDate: sanitizeString(raw.issueDate, getTodayIsoDate()),
    secondaryDate: sanitizeString(raw.secondaryDate),
    customerName: sanitizeString(raw.customerName).slice(0, 120),
    customerPhone: sanitizeString(raw.customerPhone).slice(0, 40),
    customerAddress: sanitizeString(raw.customerAddress).slice(0, 200),
    items,
    discountType: raw.discountType === 'percent' ? 'percent' : 'fixed',
    discountValue: sanitizeNumber(raw.discountValue, 0),
    shippingFee: sanitizeNumber(raw.shippingFee, 0),
    vatEnabled:
      typeof raw.vatEnabled === 'boolean' ? raw.vatEnabled : fallbackIdentity.defaultVatEnabled,
    vatRate: Math.min(100, sanitizeNumber(raw.vatRate, fallbackIdentity.defaultVatRate)),
    currency,
    notes: sanitizeString(raw.notes).slice(0, 1000),
    updatedAt: sanitizeString(raw.updatedAt, new Date().toISOString()),
  };
}

export function loadTheme(edition: AppEdition): ThemeMode {
  const raw = safeReadJson<string>(`${getPrefix(edition)}theme`);
  return raw === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: ThemeMode, edition: AppEdition): void {
  safeWriteJson(`${getPrefix(edition)}theme`, theme);
}

export function loadStoreIdentity(edition: AppEdition): StoreIdentity {
  const raw = safeReadJson<Partial<StoreIdentity>>(`${getPrefix(edition)}identity`);
  return sanitizeStoreIdentity(raw, edition);
}

export function saveStoreIdentity(identity: StoreIdentity, edition: AppEdition): void {
  safeWriteJson(`${getPrefix(edition)}identity`, identity);
}

export function loadCounters(edition: AppEdition): DocumentCounters {
  const raw = safeReadJson<Partial<DocumentCounters>>(`${getPrefix(edition)}counters`);
  const defaultSeq = edition === 'demo' ? 102 : 1;
  return {
    invoice: Math.max(1, Math.floor(sanitizeNumber(raw?.invoice, defaultSeq))),
    quote: Math.max(1, Math.floor(sanitizeNumber(raw?.quote, defaultSeq))),
  };
}

export function saveCounters(counters: DocumentCounters, edition: AppEdition): void {
  safeWriteJson(`${getPrefix(edition)}counters`, counters);
}

export function loadDraftDocument(
  edition: AppEdition,
  identity: StoreIdentity,
): InvoiceDocument {
  const raw = safeReadJson<Partial<InvoiceDocument>>(`${getPrefix(edition)}draft`);
  if (!raw) {
    if (edition === 'demo') {
      return createDemoSampleDocument();
    }
    return createEmptyDocument('invoice', buildAutoDocNumber('invoice', 1), identity);
  }
  return sanitizeInvoiceDocument(raw, identity);
}

export function saveDraftDocument(doc: InvoiceDocument, edition: AppEdition): void {
  safeWriteJson(`${getPrefix(edition)}draft`, doc);
}

export function loadSavedDocuments(
  edition: AppEdition,
  identity: StoreIdentity,
): InvoiceDocument[] {
  const raw = safeReadJson<unknown[]>(`${getPrefix(edition)}saved`);
  if (!Array.isArray(raw)) return [];
  const sanitized = raw
    .filter((entry): entry is Partial<InvoiceDocument> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => sanitizeInvoiceDocument(entry, identity));
  if (edition === 'demo') {
    return sanitized.slice(0, DEMO_MAX_SAVED_DOCS);
  }
  return sanitized;
}

export function saveSavedDocuments(docs: InvoiceDocument[], edition: AppEdition): void {
  const payload = edition === 'demo' ? docs.slice(0, DEMO_MAX_SAVED_DOCS) : docs;
  safeWriteJson(`${getPrefix(edition)}saved`, payload);
}

export interface BackupPayload {
  app: 'InvoiceQuotePro';
  version: 1;
  exportedAt: string;
  identity: StoreIdentity;
  savedDocuments: InvoiceDocument[];
  counters: DocumentCounters;
}

export function buildBackupJson(
  identity: StoreIdentity,
  savedDocuments: InvoiceDocument[],
  counters: DocumentCounters,
): string {
  const payload: BackupPayload = {
    app: 'InvoiceQuotePro',
    version: 1,
    exportedAt: new Date().toISOString(),
    identity,
    savedDocuments,
    counters,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(jsonText: string): {
  identity: StoreIdentity;
  savedDocuments: InvoiceDocument[];
  counters: DocumentCounters;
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

  const record = parsed as Partial<BackupPayload>;
  if (record.app !== 'InvoiceQuotePro') {
    throw new Error('هذا الملف لا يتبع برنامج مولّد الفواتير وعروض الأسعار الاحترافي.');
  }

  const identity = sanitizeStoreIdentity(record.identity, 'pro');
  const savedDocuments = Array.isArray(record.savedDocuments)
    ? record.savedDocuments.map((d) => sanitizeInvoiceDocument(d, identity))
    : [];
  const counters: DocumentCounters = {
    invoice: Math.max(1, Math.floor(sanitizeNumber(record.counters?.invoice, 1))),
    quote: Math.max(1, Math.floor(sanitizeNumber(record.counters?.quote, 1))),
  };

  return { identity, savedDocuments, counters };
}
