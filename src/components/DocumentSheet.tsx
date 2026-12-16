import { CURRENCIES } from '../constants/defaults';
import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import {
  formatEnglishDateTime,
  formatMoney,
  formatNumber,
} from '../utils/formatters';
import { isValidLogoDataUrl } from '../utils/imageLogo';
import { getDocumentWording } from '../utils/invoiceEngine';
import {
  buildDefaultLogoSvgDataUri,
  getDocAccentHex,
} from '../utils/printDocument';

interface DocumentSheetProps {
  edition: AppEdition;
  identity: StoreIdentity;
  doc: InvoiceDocument;
  totals: InvoiceTotals;
}

export function DocumentSheet({
  edition,
  identity,
  doc,
  totals,
}: DocumentSheetProps) {
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const currencyMeta = CURRENCIES[doc.currency] ?? CURRENCIES.SAR;
  const accentHex = getDocAccentHex(doc.docType, identity);
  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

  const visibleItems = totals.items.filter(
    (item) =>
      item.name.trim().length > 0 ||
      item.itemCode.trim().length > 0 ||
      item.lineTotalWithVat > 0 ||
      item.unitPrice > 0,
  );

  const discountLabel =
    doc.discountType === 'percent'
      ? `الخصم (${formatNumber(Math.min(100, doc.discountValue), 0, 2)}%)`
      : 'الخصم';

  return (
    <div className="official-doc-sheet">
      <div className="paper-accent-bar" style={{ background: accentHex }} />

      {edition === 'demo' && (
        <div className="paper-demo-strip">
          نسخة معاينة — الفاتورة الذكية • يمكن تخصيص اسم وشعار وبيانات مؤسستك بالكامل من الإعدادات
        </div>
      )}

      {/* 3-Column Header */}
      <div className="paper-header-3col">
        {/* Top Right: Store / Organization Box */}
        <div className="paper-org-box">
          <h3 className="paper-store-name">{identity.storeName}</h3>
          {identity.tagline && (
            <div className="paper-store-tagline">{identity.tagline}</div>
          )}
          {identity.taxNumber && (
            <div className="paper-org-badge" style={{ color: accentHex }}>
              الرقم الضريبي: <span className="num">{identity.taxNumber}</span>
            </div>
          )}
        </div>

        {/* Center: Logo */}
        <div className="paper-logo-center">
          {hasImageLogo ? (
            <img src={identity.logoImageDataUrl!} alt={identity.storeName} />
          ) : (
            <div className="paper-logo-default">
              <img
                src={buildDefaultLogoSvgDataUri(accentHex)}
                alt="الفاتورة الذكية"
              />
              <span>{identity.logoSymbol || '🧾'}</span>
            </div>
          )}
        </div>

        {/* Top Left: Document Meta Card */}
        <div className="paper-meta-card" style={{ borderColor: accentHex }}>
          <div className="paper-doc-badge" style={{ background: accentHex }}>
            {wording.badgeTitle}
          </div>
          <div className="paper-meta-row">
            <span>{wording.numberLabel}:</span>{' '}
            <strong className="num">{doc.docNumber.trim() || '—'}</strong>
          </div>
          <div className="paper-meta-row">
            <span>التاريخ والوقت:</span>{' '}
            <span className="num" dir="ltr">
              {formatEnglishDateTime(doc.issueDate, doc.issueTime)}
            </span>
          </div>
          <div className="paper-meta-row">
            <span>العملة:</span> {currencyMeta.nameAr} ({currencyMeta.code} /{' '}
            {currencyMeta.symbol})
          </div>
          {doc.docType === 'quote' && doc.secondaryDate.trim() && (
            <div className="paper-meta-row">
              <span>صالح حتى:</span>{' '}
              <span className="num" dir="ltr">
                {formatEnglishDateTime(doc.secondaryDate)}
              </span>
            </div>
          )}
          {doc.docType === 'return' && doc.referenceDocNumber?.trim() && (
            <div className="paper-meta-row">
              <span>مرجع الفاتورة:</span>{' '}
              <strong className="num">{doc.referenceDocNumber.trim()}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Customer 5-Field Box */}
      <div className="paper-customer-panel">
        <div className="paper-customer-title" style={{ color: accentHex }}>
          بيانات العميل
        </div>
        <div className="paper-customer-grid">
          <div className="paper-cust-cell paper-cust-wide">
            <span className="paper-cust-lbl">اسم العميل</span>
            <span className="paper-cust-val">
              {doc.customerName.trim() || 'عميل نقدي'}
            </span>
          </div>
          <div className="paper-cust-cell">
            <span className="paper-cust-lbl">رقم الهاتف</span>
            <span className="paper-cust-val num">
              {doc.customerPhone.trim() || '—'}
            </span>
          </div>
          <div className="paper-cust-cell">
            <span className="paper-cust-lbl">الرقم الضريبي للعميل</span>
            <span className="paper-cust-val num">
              {doc.customerTaxNumber.trim() || '—'}
            </span>
          </div>
          <div className="paper-cust-cell paper-cust-addr">
            <span className="paper-cust-lbl">العنوان</span>
            <span className="paper-cust-val">
              {doc.customerAddress.trim() || '—'}
            </span>
          </div>
          <div className="paper-cust-cell">
            <span className="paper-cust-lbl">الرمز البريدي</span>
            <span className="paper-cust-val num">
              {doc.customerPostalCode.trim() || '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Framed Items Table */}
      <div className="paper-table-frame">
        <table className="paper-table">
          <thead>
            <tr>
              <th style={{ width: 38, textAlign: 'center' }}>#</th>
              <th style={{ width: 82, textAlign: 'center' }}>كود الصنف</th>
              <th>اسم الصنف / الوصف</th>
              <th style={{ width: 58, textAlign: 'center' }}>العدد</th>
              <th style={{ width: 108, textAlign: 'center' }}>السعر بدون الضريبة</th>
              <th style={{ width: 112, textAlign: 'center' }}>السعر بالضريبة</th>
            </tr>
          </thead>
          <tbody>
            {visibleItems.length > 0 ? (
              visibleItems.map((item, idx) => (
                <tr key={item.id}>
                  <td style={{ textAlign: 'center' }}>
                    <span className="paper-cell-box num">{idx + 1}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="paper-cell-box code num">
                      {item.itemCode.trim() ||
                        `ITM-${String(idx + 1).padStart(3, '0')}`}
                    </span>
                  </td>
                  <td>
                    <div className="paper-item-name">
                      {item.name.trim() || `صنف ${idx + 1}`}
                    </div>
                    {item.unit && (
                      <div className="paper-item-unit">الوحدة: {item.unit}</div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="paper-cell-box num">
                      {formatNumber(item.quantity, 0, 3)}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div className="paper-cell-box price num">
                      {formatMoney(item.lineSubtotal, doc.currency)}
                    </div>
                    {item.quantity !== 1 && (
                      <div className="paper-sub-unit num">
                        للوحدة: {formatMoney(item.unitPrice, doc.currency)}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div className="paper-cell-box price strong num">
                      {formatMoney(item.lineTotalWithVat, doc.currency)}
                    </div>
                    {item.quantity !== 1 && (
                      <div className="paper-sub-unit num">
                        للوحدة: {formatMoney(item.unitPriceInclVat, doc.currency)}
                      </div>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={6}
                  style={{ textAlign: 'center', color: '#64748b', padding: 14 }}
                >
                  أضف الأصناف من اليمين لتظهر هنا مباشرة...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Summary & Totals */}
      <div className="paper-summary-grid">
        <div className="paper-notes">
          <strong>{wording.notesLabel}:</strong>
          <div style={{ marginTop: 4, whiteSpace: 'pre-line' }}>
            {doc.notes.trim() || 'لا توجد ملاحظات إضافية.'}
          </div>
          {doc.docType === 'return' && doc.returnReason?.trim() && (
            <div style={{ marginTop: 6 }}>
              <strong>سبب المرتجع:</strong> {doc.returnReason.trim()}
            </div>
          )}
        </div>

        <table className="paper-totals">
          <tbody>
            <tr>
              <td>المجموع بدون الضريبة</td>
              <td className="num">{formatMoney(totals.subtotal, doc.currency)}</td>
            </tr>
            <tr>
              <td>{discountLabel}</td>
              <td className="num">
                {totals.discountAmount > 0
                  ? `- ${formatMoney(totals.discountAmount, doc.currency)}`
                  : formatMoney(0, doc.currency)}
              </td>
            </tr>
            <tr>
              <td>المجموع بعد الخصم (قبل الضريبة)</td>
              <td className="num">
                {formatMoney(totals.afterDiscount, doc.currency)}
              </td>
            </tr>
            {totals.shippingAmount > 0 && (
              <tr>
                <td>الشحن والتوصيل</td>
                <td className="num">
                  {formatMoney(totals.shippingAmount, doc.currency)}
                </td>
              </tr>
            )}
            <tr>
              <td>
                قيمة الضريبة (
                <span className="num">
                  {doc.vatEnabled ? formatNumber(doc.vatRate, 0, 2) : 0}%
                </span>
                )
              </td>
              <td className="num">{formatMoney(totals.vatAmount, doc.currency)}</td>
            </tr>
            <tr className="grand" style={{ background: accentHex }}>
              <td style={{ background: accentHex, borderColor: accentHex }}>
                {wording.totalLabel}
              </td>
              <td
                className="num"
                style={{ background: accentHex, borderColor: accentHex }}
              >
                {formatMoney(totals.grandTotal, doc.currency)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Tafqeet Box */}
      <div className="paper-tafqeet-box" style={{ borderColor: accentHex }}>
        <span style={{ color: accentHex, fontWeight: 800 }}>
          المبلغ مكتوباً بالحروف (التفقيط):
        </span>{' '}
        <span>{totals.amountInWords}</span>
      </div>

      {/* Official Store Footer */}
      <div className="paper-footer-rect">
        <div className="paper-footer-cols">
          <div>
            <strong>السجل التجاري:</strong>{' '}
            <span className="num">
              {identity.commercialRegister.trim() || '—'}
            </span>
          </div>
          <div>
            <strong>الرقم الضريبي:</strong>{' '}
            <span className="num">{identity.taxNumber.trim() || '—'}</span>
          </div>
          <div>
            <strong>الهاتف / الواتساب:</strong>{' '}
            <span className="num">{identity.phone.trim() || '—'}</span>
            {identity.whatsapp.trim() && (
              <>
                {' / '}
                <span className="num">{identity.whatsapp.trim()}</span>
              </>
            )}
          </div>
          <div>
            <strong>العنوان:</strong> {identity.address.trim() || '—'}
          </div>
          <div>
            <strong>البريد:</strong> {identity.email.trim() || '—'}
          </div>
        </div>
        <div className="paper-footer-note">
          {identity.footerNote.trim() ||
            `شكراً لتعاملكم مع ${identity.storeName} — الفاتورة الذكية`}
        </div>
      </div>
    </div>
  );
}
