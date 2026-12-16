import {
  ArrowRightLeft,
  BookmarkCheck,
  Copy,
  MessageCircle,
  Printer,
  Send,
} from 'lucide-react';
import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import { getDocumentWording } from '../utils/invoiceEngine';
import { DocumentSheet } from './DocumentSheet';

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
  onConvertQuoteToInvoice?: () => void;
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
  onConvertQuoteToInvoice,
}: InvoicePreviewProps) {
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);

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
            <span>{isPrinting ? 'جاري التجهيز...' : 'طباعة A4 / PDF'}</span>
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
            <span>واتساب</span>
          </button>

          {doc.docType === 'quote' && onConvertQuoteToInvoice && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onConvertQuoteToInvoice}
              title="تحويل عرض السعر إلى فاتورة مبيعات مباشرة"
            >
              <ArrowRightLeft size={15} />
              <span>تحويل لفاتورة</span>
            </button>
          )}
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
        <DocumentSheet
          edition={edition}
          identity={identity}
          doc={doc}
          totals={totals}
        />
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
          المعاينة الحية تطابق قالب الطباعة A4 وPDF وملخص الواتساب لحظياً وبلا اتصال إنترنت.
        </span>
      </div>
    </div>
  );
}
