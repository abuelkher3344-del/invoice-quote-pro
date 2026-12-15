import { ACCENT_OPTIONS, CURRENCIES } from '../constants/defaults';
import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import { formatDisplayDate, formatMoney, formatNumber } from '../utils/formatters';
import { isValidLogoDataUrl } from '../utils/imageLogo';
import { getDocumentWording } from '../utils/invoiceEngine';

interface PrintDocumentProps {
  edition: AppEdition;
  identity: StoreIdentity;
  doc: InvoiceDocument;
  totals: InvoiceTotals;
}

export function PrintDocument({
  edition,
  identity,
  doc,
  totals,
}: PrintDocumentProps) {
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const currencyMeta = CURRENCIES[doc.currency] ?? CURRENCIES.SAR;
  const accentHex =
    ACCENT_OPTIONS.find((a) => a.id === identity.accent)?.hex ?? '#1e3a8a';
  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

  const visibleItems = totals.items.filter(
    (item) => item.name.trim().length > 0 || item.lineTotal > 0 || item.unitPrice > 0,
  );

  const discountLabel =
    doc.discountType === 'percent'
      ? `الخصم (${formatNumber(Math.min(100, doc.discountValue), 0, 2)}%)`
      : 'الخصم';

  return (
    <section className="print-only-document" aria-hidden="true">
      <div className="print-accent-bar" style={{ background: accentHex }} />

      {edition === 'demo' && (
        <div className="print-demo-ribbon">
          نسخة معاينة تجريبية — المطبوعة النهائية في النسخة الكاملة تكون بهوية متجرك بالكامل
        </div>
      )}

      <table className="print-header-table">
        <tbody>
          <tr>
            <td style={{ width: '62%' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                {hasImageLogo ? (
                  <img
                    src={identity.logoImageDataUrl!}
                    alt={identity.storeName}
                    style={{
                      width: 52,
                      height: 52,
                      objectFit: 'contain',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                    }}
                  />
                ) : (
                  <span style={{ fontSize: '20pt' }}>{identity.logoSymbol || '🧾'}</span>
                )}
                <div>
                  <h1 style={{ margin: 0, fontSize: '15pt' }}>{identity.storeName}</h1>
                  {identity.tagline && (
                    <div style={{ fontSize: '9pt', color: '#475569' }}>{identity.tagline}</div>
                  )}
                  {identity.phone && (
                    <div style={{ fontSize: '8.6pt' }}>الجوال: {identity.phone}</div>
                  )}
                  {identity.address && (
                    <div style={{ fontSize: '8.6pt' }}>العنوان: {identity.address}</div>
                  )}
                  {identity.taxNumber && (
                    <div style={{ fontSize: '8.6pt' }}>
                      الرقم الضريبي: {identity.taxNumber}
                    </div>
                  )}
                </div>
              </div>
            </td>
            <td style={{ width: '38%', textAlign: 'left' }}>
              <div
                style={{
                  display: 'inline-block',
                  background: accentHex,
                  color: '#ffffff',
                  padding: '4px 12px',
                  borderRadius: 6,
                  fontWeight: 700,
                  marginBottom: 6,
                }}
              >
                {wording.badgeTitle}
              </div>
              <div style={{ fontSize: '8.8pt' }}>
                <div>
                  {wording.numberLabel}: <strong>{doc.docNumber.trim() || '—'}</strong>
                </div>
                <div>
                  {wording.dateLabel}: {formatDisplayDate(doc.issueDate)}
                </div>
                {doc.secondaryDate.trim() && (
                  <div>
                    {wording.secondaryDateLabel}: {formatDisplayDate(doc.secondaryDate)}
                  </div>
                )}
                <div>
                  العملة: {currencyMeta.nameAr} ({currencyMeta.code})
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <div
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: 6,
          padding: '8px 10px',
          background: '#f8fafc',
          marginBottom: 12,
          fontSize: '9pt',
        }}
      >
        <div>
          العميل: <strong>{doc.customerName.trim() || 'عميل نقدي'}</strong>
        </div>
        {doc.customerPhone.trim() && <div>الجوال: {doc.customerPhone.trim()}</div>}
        {doc.customerAddress.trim() && <div>العنوان: {doc.customerAddress.trim()}</div>}
      </div>

      <table className="print-items-table">
        <thead>
          <tr>
            <th style={{ width: 34, textAlign: 'center' }}>#</th>
            <th>الصنف / الخدمة</th>
            <th style={{ width: 64, textAlign: 'center' }}>الكمية</th>
            <th style={{ width: 105 }}>سعر الوحدة</th>
            <th style={{ width: 115 }}>الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {visibleItems.map((item, idx) => (
            <tr key={item.id}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>{item.name.trim() || `صنف ${idx + 1}`}</td>
              <td style={{ textAlign: 'center' }}>{formatNumber(item.quantity, 0, 3)}</td>
              <td>{formatMoney(item.unitPrice, doc.currency)}</td>
              <td>
                <strong>{formatMoney(item.lineTotal, doc.currency)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <table className="print-summary-table">
        <tbody>
          <tr>
            <td style={{ width: '54%', paddingLeft: 12 }}>
              <div
                style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  padding: '8px 10px',
                  background: '#f8fafc',
                  fontSize: '8.8pt',
                }}
              >
                <strong>ملاحظات وشروط:</strong>
                <div style={{ marginTop: 4, whiteSpace: 'pre-line' }}>
                  {doc.notes.trim() || 'لا توجد ملاحظات إضافية.'}
                </div>
              </div>
            </td>
            <td style={{ width: '46%' }}>
              <table className="print-totals-table">
                <tbody>
                  <tr>
                    <td>المجموع الفرعي</td>
                    <td style={{ textAlign: 'left', fontWeight: 600 }}>
                      {formatMoney(totals.subtotal, doc.currency)}
                    </td>
                  </tr>
                  {totals.discountAmount > 0 && (
                    <tr>
                      <td>{discountLabel}</td>
                      <td style={{ textAlign: 'left', fontWeight: 600 }}>
                        - {formatMoney(totals.discountAmount, doc.currency)}
                      </td>
                    </tr>
                  )}
                  {totals.shippingAmount > 0 && (
                    <tr>
                      <td>الشحن والتوصيل</td>
                      <td style={{ textAlign: 'left', fontWeight: 600 }}>
                        {formatMoney(totals.shippingAmount, doc.currency)}
                      </td>
                    </tr>
                  )}
                  {doc.vatEnabled && doc.vatRate > 0 && (
                    <tr>
                      <td>ضريبة القيمة المضافة ({formatNumber(doc.vatRate, 0, 2)}%)</td>
                      <td style={{ textAlign: 'left', fontWeight: 600 }}>
                        {formatMoney(totals.vatAmount, doc.currency)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ background: accentHex, color: '#ffffff', fontWeight: 700 }}>
                      {wording.totalLabel}
                    </td>
                    <td
                      style={{
                        background: accentHex,
                        color: '#ffffff',
                        fontWeight: 700,
                        textAlign: 'left',
                      }}
                    >
                      {formatMoney(totals.grandTotal, doc.currency)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      <div className="print-footer">
        {edition === 'demo'
          ? 'نسخة معاينة تجريبية (Demo) — للطلب باسم وشعار متجرك تواصل مع البائع | InvoiceQuotePro'
          : `شكراً لتعاملكم مع ${identity.storeName}`}
      </div>
    </section>
  );
}
