import {
  BookmarkCheck,
  Copy,
  MessageCircle,
  Printer,
  Send,
} from 'lucide-react';
import { CURRENCIES } from '../constants/defaults';
import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import { formatDisplayDate, formatMoney, formatNumber } from '../utils/formatters';
import { isValidLogoDataUrl } from '../utils/imageLogo';
import { getDocumentWording } from '../utils/invoiceEngine';

interface InvoicePreviewProps {
  edition: AppEdition;
  identity: StoreIdentity;
  doc: InvoiceDocument;
  totals: InvoiceTotals;
  isEditingSaved: boolean;
  isPrinting: boolean;
  onPrint: () => void;
  onCopyWhatsApp: () => void;
  onOpenWhatsApp: () => void;
  onSaveDocument: () => void;
}

export function InvoicePreview({
  edition,
  identity,
  doc,
  totals,
  isEditingSaved,
  isPrinting,
  onPrint,
  onCopyWhatsApp,
  onOpenWhatsApp,
  onSaveDocument,
}: InvoicePreviewProps) {
  const isDemo = edition === 'demo';
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const currencyMeta = CURRENCIES[doc.currency] ?? CURRENCIES.SAR;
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
    <div className="preview-column">
      <div className="preview-toolbar no-print">
        <div className="preview-toolbar-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={isPrinting}
            onClick={onPrint}
          >
            <Printer size={16} />
            <span>{isPrinting ? 'جاري التجهيز...' : 'طباعة / حفظ PDF'}</span>
          </button>

          <button
            type="button"
            className="btn btn-whatsapp"
            onClick={onCopyWhatsApp}
          >
            <Copy size={16} />
            <span>نسخ للواتساب</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onOpenWhatsApp}
            title="فتح محادثة واتساب بالرسالة المنسقة"
          >
            <Send size={15} />
            <span>إرسال واتساب</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onSaveDocument}
        >
          <BookmarkCheck size={16} />
          <span>{isEditingSaved ? 'تحديث المحفوظ' : wording.saveButtonLabel}</span>
        </button>
      </div>

      {/* Live Paper Preview */}
      <article className="paper-sheet" aria-label="معاينة حية للمستند">
        <div className="paper-accent-bar" />

        {isDemo && (
          <div className="paper-demo-strip">
            معاينة تجريبية — عند الشراء تصدر الفاتورة باسم وشعار متجرك دون هذه العلامة
          </div>
        )}

        <div className="paper-header">
          <div className="paper-brand">
            <div className="paper-logo">
              {hasImageLogo ? (
                <img src={identity.logoImageDataUrl!} alt={identity.storeName} />
              ) : (
                <span>{identity.logoSymbol || '🧾'}</span>
              )}
            </div>
            <div>
              <h3 className="paper-store-name">{identity.storeName}</h3>
              <div className="paper-store-meta">
                {identity.tagline && <div>{identity.tagline}</div>}
                {identity.phone && (
                  <div>
                    الجوال: <span className="num">{identity.phone}</span>
                  </div>
                )}
                {identity.address && <div>{identity.address}</div>}
                {identity.taxNumber && (
                  <div>
                    الرقم الضريبي: <span className="num">{identity.taxNumber}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="paper-doc-meta">
            <div className="paper-doc-badge">{wording.badgeTitle}</div>
            <div>
              {wording.numberLabel}:{' '}
              <strong className="num">{doc.docNumber.trim() || '—'}</strong>
            </div>
            <div>
              {wording.dateLabel}:{' '}
              <span className="num">{formatDisplayDate(doc.issueDate)}</span>
            </div>
            {doc.secondaryDate.trim() && (
              <div>
                {wording.secondaryDateLabel}:{' '}
                <span className="num">{formatDisplayDate(doc.secondaryDate)}</span>
              </div>
            )}
            <div>
              العملة: {currencyMeta.nameAr} ({currencyMeta.code})
            </div>
          </div>
        </div>

        <div className="paper-customer-box">
          <div>
            <div>
              العميل:{' '}
              <strong>{doc.customerName.trim() || 'عميل نقدي'}</strong>
            </div>
            {doc.customerPhone.trim() && (
              <div>
                الجوال: <span className="num">{doc.customerPhone.trim()}</span>
              </div>
            )}
            {doc.customerAddress.trim() && (
              <div>العنوان: {doc.customerAddress.trim()}</div>
            )}
          </div>
          <div style={{ textAlign: 'left' }}>
            <div>
              عدد الأصناف: <strong className="num">{totals.validItemCount}</strong>
            </div>
            <div>
              إجمالي الكميات:{' '}
              <strong className="num">{formatNumber(totals.totalQuantity, 0, 3)}</strong>
            </div>
          </div>
        </div>

        <div className="paper-table-wrap">
          <table className="paper-table">
            <thead>
              <tr>
                <th style={{ width: 34, textAlign: 'center' }}>#</th>
                <th>الصنف / الخدمة</th>
                <th style={{ width: 58, textAlign: 'center' }}>الكمية</th>
                <th style={{ width: 96 }}>السعر</th>
                <th style={{ width: 102 }}>الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.length > 0 ? (
                visibleItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ textAlign: 'center' }} className="num">
                      {idx + 1}
                    </td>
                    <td>{item.name.trim() || `صنف ${idx + 1}`}</td>
                    <td style={{ textAlign: 'center' }} className="num">
                      {formatNumber(item.quantity, 0, 3)}
                    </td>
                    <td className="num">{formatMoney(item.unitPrice, doc.currency)}</td>
                    <td className="num">
                      <strong>{formatMoney(item.lineTotal, doc.currency)}</strong>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: 'center', color: '#64748b', padding: 14 }}
                  >
                    أضف الأصناف من اليمين لتظهر هنا مباشرة...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="paper-summary-grid">
          <div className="paper-notes">
            <strong>ملاحظات وشروط:</strong>
            <div style={{ marginTop: 4, whiteSpace: 'pre-line' }}>
              {doc.notes.trim() || 'لا توجد ملاحظات إضافية.'}
            </div>
          </div>

          <table className="paper-totals">
            <tbody>
              <tr>
                <td>المجموع الفرعي</td>
                <td className="num">{formatMoney(totals.subtotal, doc.currency)}</td>
              </tr>
              {totals.discountAmount > 0 && (
                <tr>
                  <td>{discountLabel}</td>
                  <td className="num">
                    - {formatMoney(totals.discountAmount, doc.currency)}
                  </td>
                </tr>
              )}
              {totals.shippingAmount > 0 && (
                <tr>
                  <td>الشحن والتوصيل</td>
                  <td className="num">
                    {formatMoney(totals.shippingAmount, doc.currency)}
                  </td>
                </tr>
              )}
              {doc.vatEnabled && doc.vatRate > 0 && (
                <tr>
                  <td>
                    الضريبة (<span className="num">{formatNumber(doc.vatRate, 0, 2)}%</span>)
                  </td>
                  <td className="num">{formatMoney(totals.vatAmount, doc.currency)}</td>
                </tr>
              )}
              <tr className="grand">
                <td>{wording.totalLabel}</td>
                <td className="num">{formatMoney(totals.grandTotal, doc.currency)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="paper-footer">
          {isDemo ? (
            <span>
              نسخة معاينة تجريبية (Demo) — للطلب باسم متجرك تواصل مع البائع | InvoiceQuotePro
            </span>
          ) : (
            <span>
              شكراً لتعاملكم مع {identity.storeName}
              {identity.phone ? ` — ${identity.phone}` : ''}
            </span>
          )}
        </div>
      </article>

      <div
        className="no-print"
        style={{
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          justifyContent: 'center',
        }}
      >
        <MessageCircle size={14} />
        <span>
          المعاينة الحية تطابق مقاس الطباعة A4 وملخص الواتساب لحظياً وبلا اتصال إنترنت.
        </span>
      </div>
    </div>
  );
}
