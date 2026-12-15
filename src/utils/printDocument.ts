import { ACCENT_OPTIONS, CURRENCIES } from '../constants/defaults';
import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import { formatDisplayDate, formatMoney, formatNumber } from './formatters';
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

function getAccentHex(identity: StoreIdentity): string {
  return ACCENT_OPTIONS.find((a) => a.id === identity.accent)?.hex ?? '#1e3a8a';
}

export function buildPrintDocumentHtml(payload: PrintDocumentPayload): string {
  const { edition, identity, doc, totals } = payload;
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const currencyMeta = CURRENCIES[doc.currency] ?? CURRENCIES.SAR;
  const accentHex = getAccentHex(identity);

  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

  const logoHtml = hasImageLogo
    ? `<img src="${identity.logoImageDataUrl}" alt="شعار المتجر" class="brand-logo-img" />`
    : `<span class="brand-logo-badge">${escapeHtml(identity.logoSymbol || '🧾')}</span>`;

  const visibleItems = totals.items.filter(
    (item) => item.name.trim().length > 0 || item.lineTotal > 0 || item.unitPrice > 0,
  );

  const itemsRowsHtml =
    visibleItems.length > 0
      ? visibleItems
          .map(
            (item, idx) => `
        <tr>
          <td class="col-idx">${bidiNum(String(idx + 1))}</td>
          <td class="col-name">${escapeHtml(item.name.trim() || `صنف ${idx + 1}`)}</td>
          <td class="col-qty">${bidiNum(formatNumber(item.quantity, 0, 3))}</td>
          <td class="col-price">${bidiNum(formatMoney(item.unitPrice, doc.currency))}</td>
          <td class="col-total"><strong>${bidiNum(formatMoney(item.lineTotal, doc.currency))}</strong></td>
        </tr>`,
          )
          .join('')
      : `
        <tr>
          <td colspan="5" class="empty-items">لا توجد أصناف مسجلة في هذا المستند.</td>
        </tr>`;

  const discountLabel =
    doc.discountType === 'percent'
      ? `الخصم (${formatNumber(Math.min(100, doc.discountValue), 0, 2)}%)`
      : 'الخصم';

  const footerHtml =
    edition === 'demo'
      ? 'نسخة معاينة تجريبية (Demo) — للطلب باسم وشعار متجرك تواصل مع البائع | InvoiceQuotePro'
      : `شكراً لتعاملكم مع ${escapeHtml(identity.storeName)}${identity.phone ? ` — للتواصل: ${escapeHtml(identity.phone)}` : ''}`;

  const storeMetaLines = [
    identity.tagline ? `<div class="store-tagline">${escapeHtml(identity.tagline)}</div>` : '',
    identity.phone ? `<div>الجوال: ${bidiNum(identity.phone)}</div>` : '',
    identity.address ? `<div>العنوان: ${escapeHtml(identity.address)}</div>` : '',
    identity.taxNumber ? `<div>الرقم الضريبي: ${bidiNum(identity.taxNumber)}</div>` : '',
  ]
    .filter(Boolean)
    .join('');

  const customerLines = [
    doc.customerName.trim()
      ? `<div><span class="muted">العميل:</span> <strong>${escapeHtml(doc.customerName.trim())}</strong></div>`
      : '<div><span class="muted">العميل:</span> <strong>عميل نقدي</strong></div>',
    doc.customerPhone.trim()
      ? `<div><span class="muted">الجوال:</span> ${bidiNum(doc.customerPhone.trim())}</div>`
      : '',
    doc.customerAddress.trim()
      ? `<div><span class="muted">العنوان:</span> ${escapeHtml(doc.customerAddress.trim())}</div>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const demoRibbonHtml =
    edition === 'demo'
      ? `<div class="demo-ribbon">نسخة معاينة تجريبية — المطبوعة النهائية في النسخة الكاملة تكون بهوية متجرك بالكامل دون أي علامة تجربة</div>`
      : '';

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(wording.badgeTitle)} - ${escapeHtml(doc.docNumber || 'مستند')}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm;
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
      font-size: 10pt;
      line-height: 1.5;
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
      height: 5px;
      background: ${accentHex};
      border-radius: 3px;
      margin-bottom: 12px;
    }
    .demo-ribbon {
      background: #fffbeb;
      border: 1px solid #fcd34d;
      color: #92400e;
      padding: 6px 10px;
      border-radius: 5px;
      font-size: 8.5pt;
      font-weight: 700;
      text-align: center;
      margin-bottom: 10px;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      border-bottom: 1.5px solid #cbd5e1;
      margin-bottom: 12px;
    }
    .header-table td {
      padding: 0 0 10px 0;
      vertical-align: top;
    }
    .brand-cell {
      width: 62%;
    }
    .brand-wrap {
      display: table;
      width: 100%;
    }
    .brand-logo-cell {
      display: table-cell;
      vertical-align: top;
      width: 60px;
      padding-left: 10px;
    }
    .brand-text-cell {
      display: table-cell;
      vertical-align: top;
    }
    .brand-logo-img {
      width: 54px;
      height: 54px;
      object-fit: contain;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      padding: 2px;
    }
    .brand-logo-badge {
      display: inline-block;
      width: 50px;
      height: 50px;
      line-height: 48px;
      text-align: center;
      font-size: 22pt;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
    }
    .store-name {
      margin: 0;
      font-size: 15pt;
      font-weight: 700;
      color: #0f172a;
    }
    .store-tagline {
      color: #475569;
      font-size: 9pt;
      margin-top: 2px;
    }
    .store-meta {
      font-size: 8.6pt;
      color: #334155;
      line-height: 1.45;
    }
    .doc-cell {
      width: 38%;
      text-align: left;
    }
    .doc-badge {
      display: inline-block;
      background: ${accentHex};
      color: #ffffff;
      padding: 5px 14px;
      border-radius: 6px;
      font-size: 11.5pt;
      font-weight: 700;
      margin-bottom: 6px;
    }
    .doc-meta-box {
      font-size: 8.8pt;
      color: #334155;
      line-height: 1.55;
    }
    .info-grid {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      margin-bottom: 14px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #f8fafc;
    }
    .info-grid td {
      padding: 8px 12px;
      vertical-align: top;
      font-size: 9.2pt;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 9.2pt;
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
      font-weight: 700;
      border: 1px solid #cbd5e1;
      padding: 7px 8px;
      text-align: right;
    }
    .items-table td {
      border: 1px solid #cbd5e1;
      padding: 7px 8px;
      text-align: right;
      background: #ffffff;
    }
    .col-idx {
      width: 38px;
      text-align: center !important;
      color: #475569;
    }
    .col-qty {
      width: 72px;
      text-align: center !important;
    }
    .col-price {
      width: 115px;
    }
    .col-total {
      width: 125px;
    }
    .empty-items {
      text-align: center !important;
      color: #64748b;
      padding: 16px !important;
    }
    .summary-layout {
      width: 100%;
      border-collapse: collapse;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .summary-layout td.notes-col {
      width: 54%;
      vertical-align: top;
      padding-left: 14px;
    }
    .summary-layout td.totals-col {
      width: 46%;
      vertical-align: top;
    }
    .notes-box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 9px 11px;
      background: #f8fafc;
      font-size: 8.8pt;
      color: #334155;
      min-height: 70px;
    }
    .notes-title {
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .totals-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.4pt;
    }
    .totals-table td {
      border: 1px solid #cbd5e1;
      padding: 6px 10px;
    }
    .totals-table td.val {
      text-align: left;
      font-weight: 600;
    }
    .totals-table tr.grand-row td {
      background: ${accentHex};
      color: #ffffff;
      font-weight: 700;
      font-size: 10.6pt;
      border-color: ${accentHex};
    }
    .footer {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1;
      text-align: center;
      font-size: 8.5pt;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="accent-bar"></div>
  ${demoRibbonHtml}
  <table class="header-table">
    <tbody>
      <tr>
        <td class="brand-cell">
          <div class="brand-wrap">
            <div class="brand-logo-cell">${logoHtml}</div>
            <div class="brand-text-cell">
              <h1 class="store-name">${escapeHtml(identity.storeName)}</h1>
              <div class="store-meta">${storeMetaLines}</div>
            </div>
          </div>
        </td>
        <td class="doc-cell">
          <div class="doc-badge">${escapeHtml(wording.badgeTitle)}</div>
          <div class="doc-meta-box">
            <div><span class="muted">${escapeHtml(wording.numberLabel)}:</span> <strong>${bidiNum(doc.docNumber.trim() || '—')}</strong></div>
            <div><span class="muted">${escapeHtml(wording.dateLabel)}:</span> ${bidiNum(formatDisplayDate(doc.issueDate))}</div>
            ${
              doc.secondaryDate.trim()
                ? `<div><span class="muted">${escapeHtml(wording.secondaryDateLabel)}:</span> ${bidiNum(formatDisplayDate(doc.secondaryDate))}</div>`
                : ''
            }
            <div><span class="muted">العملة:</span> ${escapeHtml(currencyMeta.nameAr)} (${escapeHtml(currencyMeta.code)})</div>
          </div>
        </td>
      </tr>
    </tbody>
  </table>

  <table class="info-grid">
    <tbody>
      <tr>
        <td>${customerLines}</td>
        <td style="text-align: left;">
          <div><span class="muted">عدد الأصناف:</span> <strong>${bidiNum(String(totals.validItemCount))}</strong></div>
          <div><span class="muted">إجمالي الكميات:</span> <strong>${bidiNum(formatNumber(totals.totalQuantity, 0, 3))}</strong></div>
        </td>
      </tr>
    </tbody>
  </table>

  <table class="items-table">
    <thead>
      <tr>
        <th class="col-idx">#</th>
        <th>الصنف / الخدمة</th>
        <th class="col-qty">الكمية</th>
        <th class="col-price">سعر الوحدة</th>
        <th class="col-total">الإجمالي</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRowsHtml}
    </tbody>
  </table>

  <table class="summary-layout">
    <tbody>
      <tr>
        <td class="notes-col">
          ${
            doc.notes.trim()
              ? `<div class="notes-box"><div class="notes-title">ملاحظات وشروط:</div><div>${escapeHtml(doc.notes.trim()).replace(/\n/g, '<br />')}</div></div>`
              : `<div class="notes-box"><div class="notes-title">ملاحظات:</div><div class="muted">لا توجد ملاحظات إضافية.</div></div>`
          }
        </td>
        <td class="totals-col">
          <table class="totals-table">
            <tbody>
              <tr>
                <td>المجموع الفرعي</td>
                <td class="val">${bidiNum(formatMoney(totals.subtotal, doc.currency))}</td>
              </tr>
              ${
                totals.discountAmount > 0
                  ? `<tr>
                      <td>${escapeHtml(discountLabel)}</td>
                      <td class="val">- ${bidiNum(formatMoney(totals.discountAmount, doc.currency))}</td>
                    </tr>`
                  : ''
              }
              ${
                totals.shippingAmount > 0
                  ? `<tr>
                      <td>رسوم الشحن والتوصيل</td>
                      <td class="val">${bidiNum(formatMoney(totals.shippingAmount, doc.currency))}</td>
                    </tr>`
                  : ''
              }
              ${
                doc.vatEnabled && doc.vatRate > 0
                  ? `<tr>
                      <td>ضريبة القيمة المضافة (${bidiNum(formatNumber(doc.vatRate, 0, 2))}%)</td>
                      <td class="val">${bidiNum(formatMoney(totals.vatAmount, doc.currency))}</td>
                    </tr>`
                  : ''
              }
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

  <div class="footer">${footerHtml}</div>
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
