import { describe, expect, it } from 'vitest';
import {
  PRO_DEFAULT_STORE_IDENTITY,
  buildAutoDocNumber,
  createEmptyDocument,
  swapDocNumberPrefix,
} from '../constants/defaults';
import {
  formatEnglishDateTime,
  formatMoney,
  normalizeNumericInput,
  parseSafeNumber,
  roundCurrency,
} from './formatters';
import {
  calculateInvoiceTotals,
  convertQuoteToInvoice,
  createReturnFromInvoice,
  getDocumentWording,
} from './invoiceEngine';

describe('formatters and Arabic digit normalization', () => {
  it('normalizes Arabic-Indic digits and Arabic decimal separators', () => {
    expect(normalizeNumericInput('١٢٥٫٥٠')).toBe('125.50');
    expect(normalizeNumericInput('۴۵۰.۲۵')).toBe('450.25');
    expect(parseSafeNumber('١,٢٠٠.٧٥')).toBe(1.20075);
    expect(parseSafeNumber('٢٥٠')).toBe(250);
    expect(parseSafeNumber(-50)).toBe(0);
    expect(parseSafeNumber('abc')).toBe(0);
  });

  it('rounds currency cleanly and formats English date/time', () => {
    expect(roundCurrency(19.99 * 3, 2)).toBe(59.97);
    expect(roundCurrency(0.1 + 0.2, 2)).toBe(0.3);
    expect(roundCurrency(-0, 2)).toBe(0);
    expect(formatMoney(1250.5, 'SAR')).toBe('1,250.50 ر.س');
    expect(formatMoney(12.345, 'KWD')).toBe('12.345 د.ك');
    expect(formatMoney(99, 'USD')).toBe('$99.00');
    expect(formatEnglishDateTime('2026-12-17', '14:05')).toBe(
      '2026-12-17 | 02:05 PM',
    );
  });
});

describe('calculateInvoiceTotals', () => {
  it('calculates ex-VAT, incl-VAT, fixed discount, shipping, 15% VAT, and tafqeet', () => {
    const doc = createEmptyDocument(
      'tax_invoice',
      'INV-2026-0001',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-15',
      '10:00',
    );
    doc.items = [
      { id: '1', itemCode: 'P-01', name: 'منتج أ', quantity: 3, unitPrice: 19.99 },
      { id: '2', itemCode: 'P-02', name: 'منتج ب', quantity: 2, unitPrice: 120.015 },
    ];
    doc.discountType = 'fixed';
    doc.discountValue = 50;
    doc.shippingFee = 25;
    doc.vatEnabled = true;
    doc.vatRate = 15;

    const totals = calculateInvoiceTotals(doc);
    expect(totals.items[0].lineSubtotal).toBe(59.97);
    expect(totals.items[0].lineTotalWithVat).toBe(68.97);
    expect(totals.items[1].lineSubtotal).toBe(240.03);
    expect(totals.subtotal).toBe(300);
    expect(totals.discountAmount).toBe(50);
    expect(totals.discountWasClamped).toBe(false);
    expect(totals.afterDiscount).toBe(250);
    expect(totals.shippingAmount).toBe(25);
    expect(totals.taxableAmount).toBe(275);
    expect(totals.vatAmount).toBe(41.25);
    expect(totals.grandTotal).toBe(316.25);
    expect(totals.amountInWords).toContain('ريالاً سعودياً');
  });

  it('calculates percentage discount and clamps fixed discount above subtotal', () => {
    const doc = createEmptyDocument(
      'quote',
      'QT-2026-0001',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-15',
    );
    doc.items = [
      { id: '1', itemCode: 'SRV-1', name: 'خدمة تصميم', quantity: 1, unitPrice: 1000 },
    ];
    doc.discountType = 'percent';
    doc.discountValue = 12.5;
    doc.vatEnabled = false;
    doc.vatRate = 15;

    const pctTotals = calculateInvoiceTotals(doc);
    expect(pctTotals.discountAmount).toBe(125);
    expect(pctTotals.afterDiscount).toBe(875);
    expect(pctTotals.vatAmount).toBe(0);
    expect(pctTotals.grandTotal).toBe(875);

    doc.discountType = 'fixed';
    doc.discountValue = 5000;
    const clampedTotals = calculateInvoiceTotals(doc);
    expect(clampedTotals.discountWasClamped).toBe(true);
    expect(clampedTotals.discountAmount).toBe(1000);
    expect(clampedTotals.afterDiscount).toBe(0);
    expect(clampedTotals.grandTotal).toBe(0);
  });

  it('respects 3 decimals for KWD and sanitizes negative/NaN numbers', () => {
    const doc = createEmptyDocument(
      'simplified_invoice',
      'SINV-2026-0002',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-15',
    );
    doc.currency = 'KWD';
    doc.vatEnabled = true;
    doc.vatRate = 0;
    doc.items = [
      { id: '1', itemCode: 'K-1', name: 'صنف كويتي', quantity: 3, unitPrice: 1.125 },
      { id: '2', itemCode: 'K-2', name: 'تالف', quantity: -4, unitPrice: Number.NaN },
    ];

    const totals = calculateInvoiceTotals(doc);
    expect(totals.items[0].lineTotal).toBe(3.375);
    expect(totals.items[1].lineTotal).toBe(0);
    expect(totals.grandTotal).toBe(3.375);
  });
});

describe('document wording, conversions, and auto-numbering', () => {
  it('switches wording and prefixes cleanly across all 4 document types', () => {
    expect(buildAutoDocNumber('tax_invoice', 7, 2026)).toBe('INV-2026-0007');
    expect(buildAutoDocNumber('simplified_invoice', 3, 2026)).toBe('SINV-2026-0003');
    expect(buildAutoDocNumber('quote', 12, 2026)).toBe('QT-2026-0012');
    expect(buildAutoDocNumber('return', 5, 2026)).toBe('RET-2026-0005');

    expect(swapDocNumberPrefix('INV-2026-0007', 'quote')).toBe('QT-2026-0007');
    expect(swapDocNumberPrefix('QT-2026-0012', 'tax_invoice')).toBe('INV-2026-0012');
    expect(swapDocNumberPrefix('INV-2026-0007', 'simplified_invoice')).toBe('SINV-2026-0007');
    expect(swapDocNumberPrefix('CUSTOM-88', 'quote')).toBe('CUSTOM-88');

    expect(getDocumentWording('tax_invoice', true, 15).badgeTitle).toBe('فاتورة ضريبية');
    expect(getDocumentWording('simplified_invoice', false, 15).badgeTitle).toBe('فاتورة مبسطة');
    expect(getDocumentWording('quote', true, 15).badgeTitle).toBe('عرض سعر');
    expect(getDocumentWording('return', true, 15).badgeTitle).toBe('إشعار مرتجع');
  });

  it('converts quotes to invoices and creates returns from invoices cleanly', () => {
    const quote = createEmptyDocument(
      'quote',
      'QT-2026-0008',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-15',
    );
    quote.customerName = 'مؤسسة البدر';
    quote.items = [{ id: 'q1', itemCode: 'P-1', name: 'طابعة', quantity: 2, unitPrice: 500 }];

    const converted = convertQuoteToInvoice(
      quote,
      'INV-2026-0020',
      'tax_invoice',
      '2026-12-17',
      '12:00',
    );
    expect(converted.docType).toBe('tax_invoice');
    expect(converted.docNumber).toBe('INV-2026-0020');
    expect(converted.referenceDocNumber).toBe('QT-2026-0008');

    const ret = createReturnFromInvoice(converted, 'RET-2026-0001', '2026-12-17', '12:30');
    expect(ret.docType).toBe('return');
    expect(ret.docNumber).toBe('RET-2026-0001');
    expect(ret.referenceDocNumber).toBe('INV-2026-0020');
  });
});
