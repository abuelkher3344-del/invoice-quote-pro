import { useMemo, useState } from 'react';
import {
  Copy,
  FolderOpen,
  History,
  MessageCircle,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { DEMO_MAX_SAVED_DOCS } from '../constants/defaults';
import type { AppEdition, DocumentType, InvoiceDocument } from '../types/invoice';
import { formatDisplayDate, formatMoney } from '../utils/formatters';
import { calculateInvoiceTotals } from '../utils/invoiceEngine';

interface SavedDocumentsProps {
  edition: AppEdition;
  documents: InvoiceDocument[];
  editingId: string | null;
  onLoadDocument: (doc: InvoiceDocument) => void;
  onDuplicateDocument: (doc: InvoiceDocument) => void;
  onPrintDocument: (doc: InvoiceDocument) => void;
  onCopyDocumentWhatsApp: (doc: InvoiceDocument) => void;
  onDeleteDocument: (id: string) => void;
}

export function SavedDocuments({
  edition,
  documents,
  editingId,
  onLoadDocument,
  onDuplicateDocument,
  onPrintDocument,
  onCopyDocumentWhatsApp,
  onDeleteDocument,
}: SavedDocumentsProps) {
  const isDemo = edition === 'demo';
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentType>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (typeFilter !== 'all' && doc.docType !== typeFilter) return false;
      if (!q) return true;
      const haystack = [
        doc.docNumber,
        doc.customerName,
        doc.customerPhone,
        ...doc.items.map((i) => i.name),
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
          <span>سجل الفواتير وعروض الأسعار المحفوظة</span>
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
              placeholder="بحث برقم الفاتورة، العميل، الجوال أو الصنف..."
              aria-label="بحث في سجل الفواتير"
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
              className={typeFilter === 'invoice' ? 'active' : ''}
              onClick={() => setTypeFilter('invoice')}
            >
              فواتير
            </button>
            <button
              type="button"
              className={typeFilter === 'quote' ? 'active' : ''}
              onClick={() => setTypeFilter('quote')}
            >
              عروض أسعار
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          {documents.length === 0
            ? 'لا توجد فواتير أو عروض أسعار محفوظة بعد. اضغط "حفظ الفاتورة" أو "حفظ عرض السعر" لحفظها هنا والوصول إليها في أي وقت بدون إنترنت.'
            : 'لم يتم العثور على نتائج مطابقة لعبارة البحث.'}
        </div>
      ) : (
        <div className="saved-grid">
          {filtered.map((doc) => {
            const totals = calculateInvoiceTotals(doc);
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
                      {doc.docType === 'quote' ? 'عرض سعر' : 'فاتورة مبيعات'}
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
                    رقم المستند: <strong className="num">{doc.docNumber || '—'}</strong> •
                    التاريخ: <span className="num">{formatDisplayDate(doc.issueDate)}</span>
                  </div>
                  <div>
                    الأصناف: <span className="num">{totals.validItemCount}</span>
                    {doc.customerPhone.trim() && (
                      <>
                        {' '}
                        • الجوال: <span className="num">{doc.customerPhone.trim()}</span>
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
                    <span>{isEditing ? 'قيد التعديل' : 'فتح للتعديل'}</span>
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

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onDuplicateDocument(doc)}
                    title="إنشاء نسخة جديدة من هذا المستند"
                  >
                    <Copy size={14} />
                  </button>

                  {isConfirming ? (
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={() => {
                        onDeleteDocument(doc.id);
                        setConfirmDeleteId(null);
                      }}
                    >
                      تأكيد الحذف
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
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
