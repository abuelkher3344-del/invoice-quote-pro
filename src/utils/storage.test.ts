import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEMO_MAX_SAVED_DOCS,
  PRO_DEFAULT_STORE_IDENTITY,
  createEmptyDocument,
} from '../constants/defaults';
import {
  buildBackupJson,
  loadCounters,
  loadSavedDocuments,
  loadStoreIdentity,
  parseBackupJson,
  saveCounters,
  saveSavedDocuments,
  saveStoreIdentity,
} from './storage';

function createMockStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('storage and backup serialization', () => {
  beforeEach(() => {
    const mockStorage = createMockStorage();
    (globalThis as unknown as { window: { localStorage: Storage } }).window = {
      localStorage: mockStorage,
    };
  });

  it('isolates pro and demo namespaces and enforces demo saved limit', () => {
    const proIdentity = {
      ...PRO_DEFAULT_STORE_IDENTITY,
      storeName: 'متجر النجاح',
      phone: '0555555555',
    };
    saveStoreIdentity(proIdentity, 'pro');
    expect(loadStoreIdentity('pro').storeName).toBe('متجر النجاح');
    expect(loadStoreIdentity('demo').storeName).toContain('الفاتورة الذكية');

    const docs = Array.from({ length: 14 }, (_, idx) =>
      createEmptyDocument(
        'tax_invoice',
        `INV-2026-${String(idx + 1).padStart(4, '0')}`,
        proIdentity,
        '2026-12-17',
      ),
    );
    saveSavedDocuments(docs, 'pro');
    saveSavedDocuments(docs, 'demo');

    expect(loadSavedDocuments('pro', proIdentity)).toHaveLength(14);
    expect(loadSavedDocuments('demo', loadStoreIdentity('demo'))).toHaveLength(
      DEMO_MAX_SAVED_DOCS,
    );
  });

  it('recovers cleanly from corrupted JSON and supports v2 & legacy v1 backups', () => {
    window.localStorage.setItem('iqp_pro_identity', '{broken-json');
    window.localStorage.setItem('iqp_pro_saved', 'not-an-array');

    const fallback = loadStoreIdentity('pro');
    expect(fallback.storeName).toBe(PRO_DEFAULT_STORE_IDENTITY.storeName);
    expect(loadSavedDocuments('pro', fallback)).toEqual([]);

    const customIdentity = { ...PRO_DEFAULT_STORE_IDENTITY, storeName: 'مؤسسة القمة' };
    const doc = createEmptyDocument('quote', 'QT-2026-0099', customIdentity, '2026-12-17');
    saveCounters({ tax_invoice: 12, simplified_invoice: 4, quote: 100, return: 2 }, 'pro');

    const backup = buildBackupJson(customIdentity, [doc], loadCounters('pro'));
    const restored = parseBackupJson(backup);

    expect(restored.identity.storeName).toBe('مؤسسة القمة');
    expect(restored.savedDocuments).toHaveLength(1);
    expect(restored.savedDocuments[0].docNumber).toBe('QT-2026-0099');
    expect(restored.counters).toEqual({
      tax_invoice: 12,
      simplified_invoice: 4,
      quote: 100,
      return: 2,
    });

    // Legacy v1 InvoiceQuotePro backup migration
    const v1Legacy = JSON.stringify({
      app: 'InvoiceQuotePro',
      version: 1,
      identity: customIdentity,
      savedDocuments: [
        {
          id: 'old_1',
          docType: 'invoice',
          docNumber: 'INV-2025-0001',
          issueDate: '2025-11-01',
          customerName: 'عميل قديم',
          items: [{ id: 'x', name: 'بند', quantity: 1, unitPrice: 100 }],
          vatEnabled: true,
          vatRate: 15,
          currency: 'SAR',
        },
      ],
      counters: { invoice: 9, quote: 3 },
    });
    const migrated = parseBackupJson(v1Legacy);
    expect(migrated.savedDocuments[0].docType).toBe('tax_invoice');
    expect(migrated.counters.tax_invoice).toBe(9);

    expect(() => parseBackupJson('{"app":"OtherApp"}')).toThrow();
  });
});
