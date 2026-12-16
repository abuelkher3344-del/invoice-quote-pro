import { ACCENT_OPTIONS, CURRENCIES } from '../constants/defaults';
import type {
  AppEdition,
  DocumentType,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import {
  formatEnglishDateTime,
  formatMoney,
  formatNumber,
} from './formatters';
import { isValidLogoDataUrl } from './imageLogo';
import { getDocumentWording } from './invoiceEngine';

export interface PrintDocumentPayload {
  edition: AppEdition;
  identity: StoreIdentity;
  doc: InvoiceDocument;
  totals: InvoiceTotals;
}

const PRINT_FRAME_ID = 'iqp-print-frame';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

function bidiNum(value: string): string {
  return `<bdi dir="ltr" class="num">${escapeHtml(value)}</bdi>`;
}

export function getDocAccentHex(
  docType: DocumentType,
  identity: StoreIdentity,
): string {
  if (docType === 'return') return '#b91c1c';
  return ACCENT_OPTIONS.find((a) => a.id === identity.accent)?.hex ?? '#1e3a8a';
}

export function buildDefaultLogoSvgDataUri(accentHex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${accentHex}"/><path d="M19 15h19l7 7v27a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3z" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round"/><path d="M23 28h18M23 36h18M23 44h11" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildPrintDocumentHtml(payload: PrintDocumentPayload): string {
  const { edition, identity, doc, totals } = payload;
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const currencyMeta = CURRENCIES[doc.currency] ?? CURRENCIES.SAR;
  const accentHex = getDocAccentHex(doc.docType, identity);

  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

  const logoHtml = hasImageLogo
    ? `<img src="${identity.logoImageDataUrl}" alt="شعار المؤسسة" class="center-logo-img" />`
    : `<div class="center-logo-fallback">
         <img src="${buildDefaultLogoSvgDataUri(accentHex)}" alt="الفاتورة الذكية" class="center-logo-svg" />
         <div class="center-logo-symbol">${escapeHtml(identity.logoSymbol || '🧾')}</div>
       </div>`;

  const visibleItems = totals.items.filter(
    (item) =>
      item.name.trim().length > 0 ||
      item.itemCode.trim().length > 0 ||
      item.lineTotalWithVat > 0 ||
      item.unitPrice > 0,
  );

  const itemsRowsHtml =
    visibleItems.length > 0
      ? visibleItems
          .map(
            (item, idx) => `
        <tr>
          <td class="col-idx"><span class="cell-box idx-box">${bidiNum(String(idx + 1))}</span></td>
          <td class="col-code"><span class="cell-box code-box">${escapeHtml(item.itemCode.trim() || `ITM-${String(idx + 1).padStart(3, '0')}`)}</span></td>
          <td class="col-name">
            <div class="item-title">${escapeHtml(item.name.trim() || `صنف ${idx + 1}`)}</div>
            ${item.unit ? `<div class="item-unit">الوحدة: ${escapeHtml(item.unit)}</div>` : ''}
          </td>
          <td class="col-qty"><span class="cell-box qty-box">${bidiNum(formatNumber(item.quantity, 0, 3))}</span></td>
          <td class="col-exvat">
            <div class="cell-box price-box">${bidiNum(formatMoney(item.lineSubtotal, doc.currency))}</div>
            ${item.quantity !== 1 ? `<div class="sub-unit-price">سعر الوحدة: ${bidiNum(formatMoney(item.unitPrice, doc.currency))}</div>` : ''}
          </td>
          <td class="col-incvat">
            <div class="cell-box price-box price-box-strong">${bidiNum(formatMoney(item.lineTotalWithVat, doc.currency))}</div>
            ${item.quantity !== 1 ? `<div class="sub-unit-price">شامل للوحدة: ${bidiNum(formatMoney(item.unitPriceInclVat, doc.currency))}</div>` : ''}
          </td>
        </tr>`,
          )
          .join('')
      : `
        <tr>
          <td colspan="6" class="empty-items">لا توجد أصناف مسجلة في هذا المستند.</td>
        </tr>`;

  const discountLabel =
    doc.discountType === 'percent'
      ? `الخصم (${formatNumber(Math.min(100, doc.discountValue), 0, 2)}%)`
      : 'الخصم';

  const dateTimeStr = formatEnglishDateTime(doc.issueDate, doc.issueTime);
  const quoteOrReturnExtra =
    doc.docType === 'quote' && doc.secondaryDate.trim()
      ? `<div class="meta-line"><span class="muted">صالح حتى:</span> ${bidiNum(formatEnglishDateTime(doc.secondaryDate))}</div>`
      : doc.docType === 'return' && doc.referenceDocNumber?.trim()
        ? `<div class="meta-line"><span class="muted">مرجع الفاتورة:</span> <strong>${bidiNum(doc.referenceDocNumber.trim())}</strong></div>`
        : doc.secondaryDate.trim()
          ? `<div class="meta-line"><span class="muted">${escapeHtml(wording.secondaryDateLabel)}:</span> ${bidiNum(formatEnglishDateTime(doc.secondaryDate))}</div>`
          : '';

  const demoRibbonHtml =
    edition === 'demo'
      ? `<div class="demo-ribbon">نسخة معاينة — الفاتورة الذكية | يمكن تخصيص اسم وشعار وبيانات مؤسستك بالكامل من قسم الإعدادات</div>`
      : '';

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(wording.badgeTitle)} - ${escapeHtml(doc.docNumber || 'مستند')}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 11mm;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      color-scheme: light;
      font-family: 'Segoe UI', 'Geeza Pro', 'Noto Sans Arabic', Tahoma, Arial, sans-serif;
      font-size: 9.8pt;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .num {
      font-variant-numeric: tabular-nums;
      unicode-bidi: isolate;
      display: inline-block;
    }
    .muted {
      color: #475569;
    }
    .accent-bar {
      height: 6px;
      background: ${accentHex};
      border-radius: 4px;
      margin-bottom: 10px;
    }
    .demo-ribbon {
      background: #fffbeb;
      border: 1px solid #fcd34d;
      color: #92400e;
      padding: 5px 10px;
      border-radius: 6px;
      font-size: 8.3pt;
      font-weight: 700;
      text-align: center;
      margin-bottom: 10px;
    }
    /* 3-Column Official Header */
    .header-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 8px 0;
      margin: 0 -8px 12px;
    }
    .header-table td {
      vertical-align: stretch;
      padding: 0;
    }
    .org-col {
      width: 36%;
    }
    .logo-col {
      width: 24%;
      text-align: center;
    }
    .meta-col {
      width: 40%;
    }
    .org-box {
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      padding: 10px 12px;
      height: 100%;
    }
    .store-name {
      margin: 0 0 4px 0;
      font-size: 13pt;
      font-weight: 800;
      color: #0f172a;
    }
    .store-tagline {
      font-size: 8.5pt;
      color: #475569;
      margin-bottom: 4px;
    }
    .org-badge {
      display: inline-block;
      font-size: 7.8pt;
      font-weight: 700;
      color: ${accentHex};
      background: #ffffff;
      border: 1px solid #cbd5e1;
      padding: 2px 7px;
      border-radius: 999px;
      margin-top: 2px;
    }
    .logo-box {
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
      padding: 8px;
      height: 100%;
      text-align: center;
    }
    .center-logo-img {
      max-width: 82px;
      max-height: 76px;
      object-fit: contain;
      display: block;
      margin: 0 auto;
    }
    .center-logo-fallback {
      position: relative;
      display: inline-block;
    }
    .center-logo-svg {
      width: 58px;
      height: 58px;
      display: block;
      margin: 0 auto;
    }
    .center-logo-symbol {
      font-size: 10pt;
      margin-top: 2px;
      color: #475569;
      font-weight: 700;
    }
    .meta-card {
      border: 1.5px solid ${accentHex};
      border-radius: 8px;
      background: #ffffff;
      padding: 9px 11px;
      height: 100%;
      text-align: left;
    }
    .doc-badge {
      display: inline-block;
      background: ${accentHex};
      color: #ffffff;
      padding: 4px 12px;
      border-radius: 6px;
      font-size: 10.5pt;
      font-weight: 700;
      margin-bottom: 6px;
    }
    .meta-line {
      font-size: 8.6pt;
      color: #1e293b;
      line-height: 1.5;
    }
    /* Customer 5-field Grid */
    .customer-box {
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      padding: 8px 10px;
      margin-bottom: 12px;
    }
    .customer-box-title {
      font-size: 8.6pt;
      font-weight: 800;
      color: ${accentHex};
      margin-bottom: 6px;
    }
    .customer-grid {
      width: 100%;
      border-collapse: separate;
      border-spacing: 6px 5px;
      margin: 0 -6px;
    }
    .customer-grid td {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 5px 8px;
      font-size: 8.6pt;
      vertical-align: top;
    }
    .field-lbl {
      display: block;
      font-size: 7.5pt;
      color: #64748b;
      font-weight: 700;
      margin-bottom: 2px;
    }
    .field-val {
      font-weight: 700;
      color: #0f172a;
    }
    /* Framed Items Table */
    .items-frame {
      border: 1.5px solid #94a3b8;
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 12px;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.8pt;
    }
    .items-table thead {
      display: table-header-group;
    }
    .items-table tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .items-table th {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 800;
      border-bottom: 1.5px solid #cbd5e1;
      border-left: 1px solid #cbd5e1;
      padding: 7px 6px;
      text-align: right;
    }
    .items-table th:last-child {
      border-left: 0;
    }
    .items-table td {
      border-bottom: 1px solid #e2e8f0;
      border-left: 1px solid #e2e8f0;
      padding: 6px;
      text-align: right;
      vertical-align: middle;
      background: #ffffff;
    }
    .items-table td:last-child {
      border-left: 0;
    }
    .items-table tbody tr:last-child td {
      border-bottom: 0;
    }
    .col-idx { width: 38px; text-align: center !important; }
    .col-code { width: 88px; text-align: center !important; }
    .col-qty { width: 64px; text-align: center !important; }
    .col-exvat { width: 118px; text-align: center !important; }
    .col-incvat { width: 122px; text-align: center !important; }
    .cell-box {
      display: inline-block;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 3px 6px;
      background: #f8fafc;
      font-weight: 700;
      font-size: 8.5pt;
    }
    .idx-box { min-width: 24px; text-align: center; }
    .code-box { font-size: 8pt; color: #334155; }
    .qty-box { min-width: 38px; text-align: center; }
    .price-box { display: block; text-align: center; }
    .price-box-strong {
      background: #eff6ff;
      border-color: #93c5fd;
      color: #0f172a;
    }
    .item-title {
      font-weight: 700;
      color: #0f172a;
    }
    .item-unit {
      font-size: 7.6pt;
      color: #64748b;
    }
    .sub-unit-price {
      font-size: 7.2pt;
      color: #64748b;
      margin-top: 2px;
      text-align: center;
    }
    .empty-items {
      text-align: center !important;
      color: #64748b;
      padding: 16px !important;
    }
    /* Summary & Tafqeet */
    .summary-layout {
      width: 100%;
      border-collapse: collapse;
      break-inside: avoid;
      page-break-inside: avoid;
      margin-bottom: 10px;
    }
    .summary-layout td.notes-col {
      width: 48%;
      vertical-align: top;
      padding-left: 12px;
    }
    .summary-layout td.totals-col {
      width: 52%;
      vertical-align: top;
    }
    .notes-box {
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      padding: 9px 11px;
      background: #f8fafc;
      font-size: 8.5pt;
      color: #334155;
      min-height: 105px;
    }
    .notes-title {
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .totals-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9pt;
    }
    .totals-table td {
      border: 1px solid #cbd5e1;
      padding: 5px 9px;
    }
    .totals-table td.val {
      text-align: left;
      font-weight: 700;
    }
    .totals-table tr.grand-row td {
      background: ${accentHex};
      color: #ffffff;
      font-weight: 800;
      font-size: 10.2pt;
      border-color: ${accentHex};
    }
    .tafqeet-box {
      border: 1.5px solid ${accentHex};
      border-radius: 8px;
      background: #f8fafc;
      padding: 7px 11px;
      font-size: 8.9pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 12px;
      break-inside: avoid;
    }
    .tafqeet-label {
      color: ${accentHex};
      margin-left: 6px;
    }
    /* Official Footer Rectangle */
    .footer-rect {
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      padding: 8px 12px;
      font-size: 8.2pt;
      color: #334155;
      break-inside: avoid;
    }
    .footer-grid {
      width: 100%;
      border-collapse: collapse;
    }
    .footer-grid td {
      padding: 2px 6px;
      vertical-align: top;
    }
    .footer-note {
      margin-top: 5px;
      padding-top: 5px;
      border-top: 1px dashed #cbd5e1;
      text-align: center;
      font-weight: 700;
      color: #475569;
    }
  </style>
</head>
<body>
  <div class="accent-bar"></div>
  ${demoRibbonHtml}

  <table class="header-table">
    <tbody>
      <tr>
        <td class="org-col">
          <div class="org-box">
            <h1 class="store-name">${escapeHtml(identity.storeName)}</h1>
            ${identity.tagline ? `<div class="store-tagline">${escapeHtml(identity.tagline)}</div>` : ''}
            ${identity.taxNumber ? `<div class="org-badge">الرقم الضريبي: ${bidiNum(identity.taxNumber)}</div>` : ''}
          </div>
        </td>
        <td class="logo-col">
          <div class="logo-box">${logoHtml}</div>
        </td>
        <td class="meta-col">
          <div class="meta-card">
            <div class="doc-badge">${escapeHtml(wording.badgeTitle)}</div>
            <div class="meta-line"><span class="muted">${escapeHtml(wording.numberLabel)}:</span> <strong>${bidiNum(doc.docNumber.trim() || '—')}</strong></div>
            <div class="meta-line"><span class="muted">التاريخ والوقت:</span> ${bidiNum(dateTimeStr)}</div>
            <div class="meta-line"><span class="muted">العملة:</span> ${escapeHtml(currencyMeta.nameAr)} (${escapeHtml(currencyMeta.code)} / ${escapeHtml(currencyMeta.symbol)})</div>
            ${quoteOrReturnExtra}
          </div>
        </td>
      </tr>
    </tbody>
  </table>

  <div class="customer-box">
    <div class="customer-box-title">بيانات العميل</div>
    <table class="customer-grid">
      <tbody>
        <tr>
          <td style="width: 38%;">
            <span class="field-lbl">اسم العميل</span>
            <span class="field-val">${escapeHtml(doc.customerName.trim() || 'عميل نقدي')}</span>
          </td>
          <td style="width: 30%;">
            <span class="field-lbl">رقم الهاتف</span>
            <span class="field-val">${doc.customerPhone.trim() ? bidiNum(doc.customerPhone.trim()) : '—'}</span>
          </td>
          <td style="width: 32%;">
            <span class="field-lbl">الرقم الضريبي للعميل</span>
            <span class="field-val">${doc.customerTaxNumber.trim() ? bidiNum(doc.customerTaxNumber.trim()) : '—'}</span>
          </td>
        </tr>
        <tr>
          <td colspan="2">
            <span class="field-lbl">العنوان</span>
            <span class="field-val">${escapeHtml(doc.customerAddress.trim() || '—')}</span>
          </td>
          <td>
            <span class="field-lbl">الرمز البريدي</span>
            <span class="field-val">${doc.customerPostalCode.trim() ? bidiNum(doc.customerPostalCode.trim()) : '—'}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="items-frame">
    <table class="items-table">
      <thead>
        <tr>
          <th class="col-idx">#</th>
          <th class="col-code">كود الصنف</th>
          <th>اسم الصنف / الوصف</th>
          <th class="col-qty">العدد</th>
          <th class="col-exvat">السعر بدون الضريبة</th>
          <th class="col-incvat">السعر بالضريبة</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRowsHtml}
      </tbody>
    </table>
  </div>

  <table class="summary-layout">
    <tbody>
      <tr>
        <td class="notes-col">
          <div class="notes-box">
            <div class="notes-title">${escapeHtml(wording.notesLabel)}:</div>
            <div>${
              doc.notes.trim()
                ? escapeHtml(doc.notes.trim()).replace(/\n/g, '<br />')
                : '<span class="muted">لا توجد ملاحظات إضافية.</span>'
            }</div>
            ${
              doc.docType === 'return' && doc.returnReason?.trim()
                ? `<div style="margin-top:6px;"><strong>سبب المرتجع:</strong> ${escapeHtml(doc.returnReason.trim())}</div>`
                : ''
            }
          </div>
        </td>
        <td class="totals-col">
          <table class="totals-table">
            <tbody>
              <tr>
                <td>المجموع بدون الضريبة</td>
                <td class="val">${bidiNum(formatMoney(totals.subtotal, doc.currency))}</td>
              </tr>
              <tr>
                <td>${escapeHtml(discountLabel)}</td>
                <td class="val">${totals.discountAmount > 0 ? `- ${bidiNum(formatMoney(totals.discountAmount, doc.currency))}` : bidiNum(formatMoney(0, doc.currency))}</td>
              </tr>
              <tr>
                <td>المجموع بعد الخصم (قبل الضريبة)</td>
                <td class="val">${bidiNum(formatMoney(totals.afterDiscount, doc.currency))}</td>
              </tr>
              ${
                totals.shippingAmount > 0
                  ? `<tr>
                      <td>الشحن والتوصيل</td>
                      <td class="val">${bidiNum(formatMoney(totals.shippingAmount, doc.currency))}</td>
                    </tr>`
                  : ''
              }
              <tr>
                <td>قيمة الضريبة (${doc.vatEnabled ? bidiNum(`${formatNumber(doc.vatRate, 0, 2)}%`) : '0%'})</td>
                <td class="val">${bidiNum(formatMoney(totals.vatAmount, doc.currency))}</td>
              </tr>
              <tr class="grand-row">
                <td>${escapeHtml(wording.totalLabel)}</td>
                <td class="val">${bidiNum(formatMoney(totals.grandTotal, doc.currency))}</td>
              </tr>
            </tbody>
          </table>
        </td>
      </tr>
    </tbody>
  </table>

  <div class="tafqeet-box">
    <span class="tafqeet-label">المبلغ مكتوباً بالحروف (التفقيط):</span>
    <span>${escapeHtml(totals.amountInWords)}</span>
  </div>

  <div class="footer-rect">
    <table class="footer-grid">
      <tbody>
        <tr>
          <td><strong>السجل التجاري:</strong> ${identity.commercialRegister.trim() ? bidiNum(identity.commercialRegister.trim()) : '—'}</td>
          <td><strong>الرقم الضريبي:</strong> ${identity.taxNumber.trim() ? bidiNum(identity.taxNumber.trim()) : '—'}</td>
          <td><strong>الهاتف / الواتساب:</strong> ${identity.phone.trim() ? bidiNum(identity.phone.trim()) : '—'}${identity.whatsapp.trim() ? ` / ${bidiNum(identity.whatsapp.trim())}` : ''}</td>
        </tr>
        <tr>
          <td colspan="2"><strong>العنوان:</strong> ${escapeHtml(identity.address.trim() || '—')}</td>
          <td><strong>البريد:</strong> ${escapeHtml(identity.email.trim() || '—')}</td>
        </tr>
      </tbody>
    </table>
    <div class="footer-note">
      ${escapeHtml(identity.footerNote.trim() || `شكراً لتعاملكم مع ${identity.storeName} — الفاتورة الذكية`)}
    </div>
  </div>
</body>
</html>`;
}

function getOrCreatePrintFrame(): HTMLIFrameElement {
  const existing = document.getElementById(PRINT_FRAME_ID);
  if (existing instanceof HTMLIFrameElement) {
    return existing;
  }

  const iframe = document.createElement('iframe');
  iframe.id = PRINT_FRAME_ID;
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);
  return iframe;
}

export function triggerIsolatedPrint(
  payload: PrintDocumentPayload,
  onDone?: () => void,
): boolean {
  let completed = false;
  const finish = () => {
    if (completed) return;
    completed = true;
    onDone?.();
  };

  try {
    const html = buildPrintDocumentHtml(payload);
    const iframe = getOrCreatePrintFrame();
    const frameDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
    const frameWin = iframe.contentWindow;

    if (!frameDoc || !frameWin) {
      throw new Error('Isolated print iframe unavailable');
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        try {
          const safetyTimer = window.setTimeout(finish, 1800);
          frameWin.addEventListener(
            'afterprint',
            () => {
              window.clearTimeout(safetyTimer);
              finish();
            },
            { once: true },
          );
          frameWin.focus();
          frameWin.print();
        } catch {
          finish();
        }
      }, 80);
    });

    return true;
  } catch {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        try {
          window.print();
        } finally {
          finish();
        }
      }, 80);
    });
    return false;
  }
}
