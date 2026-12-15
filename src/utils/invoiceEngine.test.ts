import { describe, expect, it } from 'vitest';
import {
  PRO_DEFAULT_STORE_IDENTITY,
  buildAutoDocNumber,
  createEmptyDocument,
  swapDocNumberPrefix,
} from '../constants/defaults';
import { formatMoney, normalizeNumericInput, parseSafeNumber, roundCurrency } from './formatters';
import { calculateInvoiceTotals, getDocumentWording } from './invoiceEngine';

describe('formatters and Arabic digit normalization', () => {
  it('normalizes Arabic-Indic digits and Arabic decimal separators', () => {
    expect(normalizeNumericInput('١٢٥٫٥٠')).toBe('125.50');
    expect(normalizeNumericInput('۴۵۰.۲۵')).toBe('450.25');
    expect(parseSafeNumber('١,٢٠٠.٧٥')).toBe(1.20075);
    expect(parseSafeNumber('٢٥٠')).toBe(250);
    expect(parseSafeNumber(-50)).toBe(0);
    expect(parseSafeNumber('abc')).toBe(0);
  });

  it('rounds currency cleanly without floating-point artifacts', () => {
    expect(roundCurrency(19.99 * 3, 2)).toBe(59.97);
    expect(roundCurrency(0.1 + 0.2, 2)).toBe(0.3);
    expect(roundCurrency(-0, 2)).toBe(0);
    expect(formatMoney(1250.5, 'SAR')).toBe('1,250.50 ر.س');
    expect(formatMoney(12.345, 'KWD')).toBe('12.345 د.ك');
    expect(formatMoney(99, 'USD')).toBe('$99.00');
  });
});

describe('calculateInvoiceTotals', () => {
  it('calculates line totals, fixed discount, shipping, and 15% VAT accurately', () => {
    const doc = createEmptyDocument('invoice', 'INV-2026-0001', PRO_DEFAULT_STORE_IDENTITY, '2026-12-15');
    doc.items = [
      { id: '1', name: 'منتج أ', quantity: 3, unitPrice: 19.99 },
      { id: '2', name: 'منتج ب', quantity: 2, unitPrice: 120.015 },
    ];
    doc.discountType = 'fixed';
    doc.discountValue = 50;
    doc.shippingFee = 25;
    doc.vatEnabled = true;
    doc.vatRate = 15;

    const totals = calculateInvoiceTotals(doc);
    // 3 * 19.99 = 59.97, 2 * 120.015 = 240.03 => subtotal = 300.00
    expect(totals.items[0].lineTotal).toBe(59.97);
    expect(totals.items[1].lineTotal).toBe(240.03);
    expect(totals.subtotal).toBe(300);
    expect(totals.discountAmount).toBe(50);
    expect(totals.discountWasClamped).toBe(false);
    expect(totals.afterDiscount).toBe(250);
    expect(totals.shippingAmount).toBe(25);
    expect(totals.taxableAmount).toBe(275);
    expect(totals.vatAmount).toBe(41.25);
    expect(totals.grandTotal).toBe(316.25);
  });

  it('calculates percentage discount and clamps fixed discount above subtotal', () => {
    const doc = createEmptyDocument('quote', 'QT-2026-0001', PRO_DEFAULT_STORE_IDENTITY, '2026-12-15');
    doc.items = [{ id: '1', name: 'خدمة تصميم', quantity: 1, unitPrice: 1000 }];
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
    const doc = createEmptyDocument('invoice', 'INV-2026-0002', PRO_DEFAULT_STORE_IDENTITY, '2026-12-15');
    doc.currency = 'KWD';
    doc.vatEnabled = true;
    doc.vatRate = 0;
    doc.items = [
      { id: '1', name: 'صنف كويتي', quantity: 3, unitPrice: 1.125 },
      { id: '2', name: 'تالف', quantity: -4, unitPrice: Number.NaN },
    ];

    const totals = calculateInvoiceTotals(doc);
    expect(totals.items[0].lineTotal).toBe(3.375);
    expect(totals.items[1].lineTotal).toBe(0);
    expect(totals.grandTotal).toBe(3.375);
  });
});

describe('document wording and auto-numbering', () => {
  it('switches wording and prefixes cleanly between invoice and quote', () => {
    expect(buildAutoDocNumber('invoice', 7, 2026)).toBe('INV-2026-0007');
    expect(buildAutoDocNumber('quote', 12, 2026)).toBe('QT-2026-0012');
    expect(swapDocNumberPrefix('INV-2026-0007', 'quote')).toBe('QT-2026-0007');
    expect(swapDocNumberPrefix('QT-2026-0012', 'invoice')).toBe('INV-2026-0012');
    expect(swapDocNumberPrefix('CUSTOM-88', 'quote')).toBe('CUSTOM-88');

    const taxInv = getDocumentWording('invoice', true, 15);
    expect(taxInv.badgeTitle).toBe('فاتورة مبيعات ضريبية');

    const simpleInv = getDocumentWording('invoice', false, 15);
    expect(simpleInv.badgeTitle).toBe('فاتورة مبيعات');

    const quote = getDocumentWording('quote', true, 15);
    expect(quote.badgeTitle).toBe('عرض سعر رسمي');
    expect(quote.secondaryDateLabel).toBe('صالح حتى تاريخ');
  });
});
