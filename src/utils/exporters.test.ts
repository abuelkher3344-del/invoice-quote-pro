import { describe, expect, it } from 'vitest';
import {
  DEMO_STORE_IDENTITY,
  PRO_DEFAULT_STORE_IDENTITY,
  createEmptyDocument,
} from '../constants/defaults';
import {
  buildWhatsAppDirectUrl,
  buildWhatsAppSummary,
  normalizeWhatsAppPhone,
} from './exporters';
import { calculateInvoiceTotals } from './invoiceEngine';

describe('WhatsApp exporters', () => {
  it('formats a complete Arabic invoice summary with tafqeet and tax info', () => {
    const identity = {
      ...PRO_DEFAULT_STORE_IDENTITY,
      storeName: 'متجر الرواد',
      phone: '0551234567',
    };
    const doc = createEmptyDocument(
      'tax_invoice',
      'INV-2026-0015',
      identity,
      '2026-12-17',
      '14:30',
    );
    doc.customerName = 'خالد العتيبي';
    doc.customerPhone = '0509988776';
    doc.items = [
      { id: '1', itemCode: 'PRD-01', name: 'شاحن سريع', quantity: 2, unitPrice: 75 },
    ];
    doc.discountType = 'fixed';
    doc.discountValue = 10;
    doc.shippingFee = 20;
    doc.vatEnabled = true;
    doc.vatRate = 15;
    doc.notes = 'التسليم غداً مساءً';

    const totals = calculateInvoiceTotals(doc);
    const msg = buildWhatsAppSummary(doc, totals, identity, 'pro');

    expect(msg).toContain('*متجر الرواد*');
    expect(msg).toContain('فاتورة ضريبية');
    expect(msg).toContain('INV-2026-0015');
    expect(msg).toContain('2026-12-17 | 02:30 PM');
    expect(msg).toContain('خالد العتيبي');
    expect(msg).toContain('شاحن سريع');
    expect(msg).toContain('قيمة الضريبة (15%): 24.00 ر.س');
    expect(msg).toContain('*المجموع الكلي: 184.00 ر.س*');
    expect(msg).toContain('المبلغ كتابةً:');
    expect(msg).toContain('الفاتورة الذكية');
  });

  it('includes quote wording and demo notice in demo edition', () => {
    const doc = createEmptyDocument(
      'quote',
      'QT-2026-0009',
      DEMO_STORE_IDENTITY,
      '2026-12-17',
    );
    doc.items = [
      { id: '1', itemCode: 'SRV-1', name: 'باقة خدمات', quantity: 1, unitPrice: 500 },
    ];
    doc.vatEnabled = false;

    const totals = calculateInvoiceTotals(doc);
    const msg = buildWhatsAppSummary(doc, totals, DEMO_STORE_IDENTITY, 'demo');

    expect(msg).toContain('عرض سعر');
    expect(msg).toContain('المجموع الكلي للعرض: 500.00 ر.س');
    expect(msg).toContain('نسخة المعاينة');
  });

  it('normalizes local phone numbers and builds valid wa.me URLs', () => {
    expect(normalizeWhatsAppPhone('0551234567')).toBe('966551234567');
    expect(normalizeWhatsAppPhone('01012345678')).toBe('201012345678');
    expect(normalizeWhatsAppPhone('+971 50 123 4567')).toBe('971501234567');

    const url = buildWhatsAppDirectUrl('0551234567', 'مرحبا');
    expect(url).toContain('https://wa.me/966551234567?text=');
  });
});
