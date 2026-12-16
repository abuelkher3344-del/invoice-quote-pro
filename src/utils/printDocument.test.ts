import { describe, expect, it } from 'vitest';
import {
  DEMO_STORE_IDENTITY,
  PRO_DEFAULT_STORE_IDENTITY,
  createEmptyDocument,
} from '../constants/defaults';
import { calculateInvoiceTotals } from './invoiceEngine';
import { buildPrintDocumentHtml, escapeHtml } from './printDocument';

describe('printDocument HTML generator', () => {
  it('escapes HTML/XSS payloads safely and renders official 3-column A4 RTL layout', () => {
    const identity = {
      ...PRO_DEFAULT_STORE_IDENTITY,
      storeName: 'متجر <script>alert(1)</script>',
      logoType: 'image' as const,
      logoImageDataUrl: 'javascript:alert(1)',
    };
    const doc = createEmptyDocument(
      'tax_invoice',
      'INV-2026-0001',
      identity,
      '2026-12-17',
      '15:40',
    );
    doc.customerName = 'عميل "تجريبي" & <tag>';
    doc.customerTaxNumber = '300123456700003';
    doc.customerPostalCode = '12345';
    doc.items = [
      {
        id: '1',
        itemCode: 'PRD-01',
        name: '<img src=x onerror=alert(1)>',
        quantity: 1,
        unitPrice: 100,
      },
    ];

    const totals = calculateInvoiceTotals(doc);
    const html = buildPrintDocumentHtml({
      edition: 'pro',
      identity,
      doc,
      totals,
    });

    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain('size: A4 portrait;');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('javascript:alert(1)');
    expect(html).toContain(escapeHtml('متجر <script>alert(1)</script>'));
    expect(html).toContain(escapeHtml('<img src=x onerror=alert(1)>'));
    expect(html).toContain('2026-12-17 | 03:40 PM');
    expect(html).toContain('الرقم الضريبي للعميل');
    expect(html).toContain('الرمز البريدي');
    expect(html).toContain('السعر بدون الضريبة');
    expect(html).toContain('السعر بالضريبة');
    expect(html).toContain('المبلغ مكتوباً بالحروف (التفقيط)');
  });

  it('renders valid base64 image logo in Pro and shows demo ribbon in Demo', () => {
    const validPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const proIdentity = {
      ...PRO_DEFAULT_STORE_IDENTITY,
      storeName: 'متجر السعادة',
      logoType: 'image' as const,
      logoImageDataUrl: validPng,
    };
    const doc = createEmptyDocument('quote', 'QT-2026-0005', proIdentity, '2026-12-17');
    const totals = calculateInvoiceTotals(doc);

    const proHtml = buildPrintDocumentHtml({
      edition: 'pro',
      identity: proIdentity,
      doc,
      totals,
    });
    expect(proHtml).toContain(`src="${validPng}"`);
    expect(proHtml).toContain('عرض سعر');

    const demoHtml = buildPrintDocumentHtml({
      edition: 'demo',
      identity: DEMO_STORE_IDENTITY,
      doc,
      totals,
    });
    expect(demoHtml).toContain('نسخة معاينة');
  });
});
