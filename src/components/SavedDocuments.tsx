import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Copy,
  FolderOpen,
  History,
  MessageCircle,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { DEMO_MAX_SAVED_DOCS } from '../constants/defaults';
import type { AppEdition, DocumentType, InvoiceDocument } from '../types/invoice';
import { formatEnglishDateTime, formatMoney } from '../utils/formatters';
import {
  calculateInvoiceTotals,
  getDocumentWording,
  isInvoiceType,
} from '../utils/invoiceEngine';

interface SavedDocumentsProps {
  edition: AppEdition;
  documents: InvoiceDocument[];
  editingId: string | null;
  defaultFilter?: 'all' | 'invoices' | DocumentType;
  canManageReturns: boolean;
  canDeleteDocuments: boolean;
  onLoadDocument: (doc: InvoiceDocument) => void;
  onDuplicateDocument: (doc: InvoiceDocument) => void;
  onPrintDocument: (doc: InvoiceDocument) => void;
  onCopyDocumentWhatsApp: (doc: InvoiceDocument) => void;
  onConvertQuoteToInvoice?: (quote: InvoiceDocument) => void;
  onCreateReturnFromInvoice?: (invoice: InvoiceDocument) => void;
  onDeleteDocument: (id: string) => void;
}

export function SavedDocuments({
  edition,
  documents,
  editingId,
  defaultFilter = 'all',
  canManageReturns,
  canDeleteDocuments,
  onLoadDocument,
  onDuplicateDocument,
  onPrintDocument,
  onCopyDocumentWhatsApp,
  onConvertQuoteToInvoice,
  onCreateReturnFromInvoice,
  onDeleteDocument,
}: SavedDocumentsProps) {
  const isDemo = edition === 'demo';
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'invoices' | DocumentType>(
    defaultFilter,
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (typeFilter === 'invoices') {
        if (!isInvoiceType(doc.docType)) return false;
      } else if (typeFilter !== 'all' && doc.docType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        doc.docNumber,
        doc.customerName,
        doc.customerPhone,
        doc.customerTaxNumber,
        doc.referenceDocNumber ?? '',
        ...doc.items.map((i) => `${i.itemCode} ${i.name}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [documents, query, typeFilter]);

  return (
    <section className="card history-section no-print">
      <div className="card-header">
        <h2 className="card-title">
          <History size={18} />
          <span>السجل المحفوظ (الفواتير، عروض الأسعار، والمرتجعات)</span>
          <span className="items-meta-pill num">
            {isDemo
              ? `${documents.length} / ${DEMO_MAX_SAVED_DOCS}`
              : `${documents.length}`}
          </span>
        </h2>

        <div className="history-controls">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث برقم المستند، العميل، الهاتف أو كود الصنف..."
              aria-label="بحث في سجل المستندات"
            />
          </div>

          <div className="pill-switch" role="group" aria-label="تصفية السجل">
            <button
              type="button"
              className={typeFilter === 'all' ? 'active' : ''}
              onClick={() => setTypeFilter('all')}
            >
              الكل
            </button>
            <button
              type="button"
              className={typeFilter === 'invoices' ? 'active' : ''}
              onClick={() => setTypeFilter('invoices')}
            >
              الفواتير
            </button>
            <button
              type="button"
              className={typeFilter === 'quote' ? 'active' : ''}
              onClick={() => setTypeFilter('quote')}
            >
              عروض السعر
            </button>
            <button
              type="button"
              className={typeFilter === 'return' ? 'active' : ''}
              onClick={() => setTypeFilter('return')}
            >
              المرتجعات
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          {documents.length === 0
            ? 'لا توجد مستندات محفوظة بعد. اضغط "حفظ" من المعاينة لحفظ الفواتير وعروض الأسعار والمرتجعات محلياً.'
            : 'لم يتم العثور على نتائج مطابقة لخيارات البحث.'}
        </div>
      ) : (
        <div className="saved-grid">
          {filtered.map((doc) => {
            const totals = calculateInvoiceTotals(doc);
            const wording = getDocumentWording(
              doc.docType,
              doc.vatEnabled,
              doc.vatRate,
            );
            const isConfirming = confirmDeleteId === doc.id;
            const isEditing = editingId === doc.id;

            return (
              <article
                key={doc.id}
                className={`saved-card ${isEditing ? 'editing' : ''}`}
              >
                <div className="saved-card-top">
                  <div>
                    <span className={`saved-badge ${doc.docType}`}>
                      {wording.badgeTitle}
                    </span>
                    <div
                      style={{
                        fontWeight: 700,
                        marginTop: 5,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {doc.customerName.trim() || 'عميل نقدي'}
                    </div>
                  </div>

                  <div className="saved-total num">
                    {formatMoney(totals.grandTotal, doc.currency)}
                  </div>
                </div>

                <div className="saved-meta">
                  <div>
                    الرقم: <strong className="num">{doc.docNumber || '—'}</strong> •{' '}
                    <span className="num" dir="ltr">
                      {formatEnglishDateTime(doc.issueDate, doc.issueTime)}
                    </span>
                  </div>
                  <div>
                    الأصناف: <span className="num">{totals.validItemCount}</span>
                    {doc.customerPhone.trim() && (
                      <>
                        {' '}
                        • الهاتف: <span className="num">{doc.customerPhone.trim()}</span>
                      </>
                    )}
                    {doc.referenceDocNumber?.trim() && (
                      <>
                        {' '}
                        • مرجع: <span className="num">{doc.referenceDocNumber}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="saved-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onLoadDocument(doc)}
                  >
                    <FolderOpen size={14} />
                    <span>{isEditing ? 'قيد التعديل' : 'فتح'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onPrintDocument(doc)}
                    title="طباعة المستند مباشرة"
                  >
                    <Printer size={14} />
                    <span>طباعة</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onCopyDocumentWhatsApp(doc)}
                    title="نسخ ملخص الواتساب"
                  >
                    <MessageCircle size={14} />
                    <span>واتساب</span>
                  </button>

                  {doc.docType === 'quote' && onConvertQuoteToInvoice && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onConvertQuoteToInvoice(doc)}
                      title="تحويل عرض السعر إلى فاتورة مبيعات"
                    >
                      <ArrowRightLeft size={14} />
                      <span>تحويل لفاتورة</span>
                    </button>
                  )}

                  {isInvoiceType(doc.docType) &&
                    canManageReturns &&
                    onCreateReturnFromInvoice && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onCreateReturnFromInvoice(doc)}
                        title="إنشاء إشعار مرتجع لهذه الفاتورة"
                      >
                        <RotateCcw size={14} />
                        <span>مرتجع</span>
                      </button>
                    )}

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onDuplicateDocument(doc)}
                    title="تكرار المستند"
                  >
                    <Copy size={14} />
                  </button>

                  {canDeleteDocuments &&
                    (isConfirming ? (
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={() => {
                          onDeleteDocument(doc.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        تأكيد
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={() => setConfirmDeleteId(doc.id)}
                        title="حذف من السجل"
                        aria-label="حذف من السجل"
                      >
                        <Trash2 size={14} />
                      </button>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
