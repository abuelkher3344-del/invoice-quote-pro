import {
  Copy,
  FileText,
  PackageCheck,
  Percent,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
} from 'lucide-react';
import {
  CURRENCY_LIST,
  QUICK_NOTES_INVOICE,
  QUICK_NOTES_QUOTE,
  createEmptyLineItem,
} from '../constants/defaults';
import type {
  CurrencyCode,
  InvoiceDocument,
  InvoiceTotals,
  LineItem,
} from '../types/invoice';
import { formatMoney } from '../utils/formatters';
import { getDocumentWording } from '../utils/invoiceEngine';
import { NumericInput } from './NumericInput';

interface InvoiceEditorProps {
  doc: InvoiceDocument;
  totals: InvoiceTotals;
  onChange: (updater: (prev: InvoiceDocument) => InvoiceDocument) => void;
  onRegenerateNumber: () => void;
}

export function InvoiceEditor({
  doc,
  totals,
  onChange,
  onRegenerateNumber,
}: InvoiceEditorProps) {
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const quickNotes = doc.docType === 'quote' ? QUICK_NOTES_QUOTE : QUICK_NOTES_INVOICE;

  const updateItem = (itemId: string, patch: Partial<LineItem>) => {
    onChange((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    }));
  };

  const addItem = () => {
    onChange((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyLineItem()],
    }));
  };

  const duplicateItem = (item: LineItem) => {
    const copyItem: LineItem = {
      ...createEmptyLineItem(),
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    };
    onChange((prev) => {
      const idx = prev.items.findIndex((x) => x.id === item.id);
      const next = [...prev.items];
      next.splice(idx + 1, 0, copyItem);
      return { ...prev, items: next };
    });
  };

  const removeItem = (itemId: string) => {
    onChange((prev) => {
      if (prev.items.length <= 1) {
        return { ...prev, items: [createEmptyLineItem()] };
      }
      return {
        ...prev,
        items: prev.items.filter((item) => item.id !== itemId),
      };
    });
  };

  return (
    <div className="editor-column">
      {/* Card 1: Document & Customer Metadata */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <UserRound size={18} />
            <span>بيانات {wording.title} والعميل</span>
          </h2>
          <span className="items-meta-pill">حفظ تلقائي فوري</span>
        </div>

        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="doc-number-input">{wording.numberLabel}</label>
            <div className="input-with-action">
              <input
                id="doc-number-input"
                type="text"
                className="input ltr-input"
                value={doc.docNumber}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, docNumber: e.target.value }))
                }
                placeholder="INV-2026-0001"
              />
              <button
                type="button"
                className="btn btn-secondary icon-btn"
                onClick={onRegenerateNumber}
                title="توليد رقم تلقائي جديد"
                aria-label="توليد رقم تلقائي جديد"
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="doc-issue-date">{wording.dateLabel}</label>
            <input
              id="doc-issue-date"
              type="date"
              className="input ltr-input"
              value={doc.issueDate}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, issueDate: e.target.value }))
              }
            />
          </div>

          <div className="field">
            <label htmlFor="doc-secondary-date">{wording.secondaryDateLabel} (اختياري)</label>
            <input
              id="doc-secondary-date"
              type="date"
              className="input ltr-input"
              value={doc.secondaryDate}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, secondaryDate: e.target.value }))
              }
            />
          </div>
        </div>

        <div className="form-grid-3" style={{ marginTop: 12 }}>
          <div className="field">
            <label htmlFor="customer-name">اسم العميل / الجهة</label>
            <input
              id="customer-name"
              type="text"
              className="input"
              value={doc.customerName}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, customerName: e.target.value }))
              }
              placeholder="مثال: شركة النور التجارية"
            />
          </div>

          <div className="field">
            <label htmlFor="customer-phone">جوال العميل</label>
            <input
              id="customer-phone"
              type="text"
              className="input ltr-input"
              value={doc.customerPhone}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, customerPhone: e.target.value }))
              }
              placeholder="05XXXXXXXX"
            />
          </div>

          <div className="field">
            <label htmlFor="doc-currency">العملة</label>
            <select
              id="doc-currency"
              className="select"
              value={doc.currency}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  currency: e.target.value as CurrencyCode,
                }))
              }
            >
              {CURRENCY_LIST.map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.nameAr} ({cur.symbol})
                </option>
              ))}
            </select>
          </div>

          <div className="field field-full">
            <label htmlFor="customer-address">عنوان العميل (اختياري)</label>
            <input
              id="customer-address"
              type="text"
              className="input"
              value={doc.customerAddress}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, customerAddress: e.target.value }))
              }
              placeholder="المدينة، الحي، أو تفاصيل التوصيل"
            />
          </div>
        </div>
      </section>

      {/* Card 2: Dynamic Line Items */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <PackageCheck size={18} />
            <span>جدول الأصناف والخدمات</span>
          </h2>
          <span className="items-meta-pill">
            الأصناف: <strong className="num">{totals.items.length}</strong>
          </span>
        </div>

        <div className="items-list">
          <div className="items-head">
            <span style={{ textAlign: 'center' }}>#</span>
            <span>اسم الصنف أو الخدمة</span>
            <span>الكمية</span>
            <span>سعر الوحدة</span>
            <span>الإجمالي</span>
            <span style={{ textAlign: 'left' }}>إجراء</span>
          </div>

          {totals.items.map((item, idx) => (
            <div key={item.id} className="item-row">
              <div className="item-index num">{idx + 1}</div>

              <div className="item-name-cell">
                <span className="mobile-label">اسم الصنف أو الخدمة</span>
                <input
                  type="text"
                  className="input"
                  value={item.name}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  placeholder={`وصف الصنف رقم ${idx + 1}`}
                  aria-label={`اسم الصنف ${idx + 1}`}
                />
              </div>

              <div>
                <span className="mobile-label">الكمية</span>
                <NumericInput
                  value={item.quantity}
                  onChange={(val) => updateItem(item.id, { quantity: val })}
                  placeholder="1"
                  ariaLabel={`كمية الصنف ${idx + 1}`}
                />
              </div>

              <div>
                <span className="mobile-label">سعر الوحدة</span>
                <NumericInput
                  value={item.unitPrice}
                  onChange={(val) => updateItem(item.id, { unitPrice: val })}
                  placeholder="0.00"
                  ariaLabel={`سعر الوحدة للصنف ${idx + 1}`}
                />
              </div>

              <div className="item-line-total" title={formatMoney(item.lineTotal, doc.currency)}>
                <span className="mobile-label">إجمالي السطر</span>
                <span className="num">{formatMoney(item.lineTotal, doc.currency)}</span>
              </div>

              <div className="item-actions">
                <button
                  type="button"
                  className="btn btn-ghost icon-btn btn-sm"
                  onClick={() => duplicateItem(item)}
                  title="تكرار الصنف"
                  aria-label={`تكرار الصنف ${idx + 1}`}
                >
                  <Copy size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger-soft icon-btn btn-sm"
                  onClick={() => removeItem(item.id)}
                  title="حذف الصنف"
                  aria-label={`حذف الصنف ${idx + 1}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="add-item-bar">
          <button type="button" className="btn btn-primary" onClick={addItem}>
            <Plus size={16} />
            <span>إضافة صنف جديد</span>
          </button>

          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            المجموع الفرعي:{' '}
            <strong className="num">{formatMoney(totals.subtotal, doc.currency)}</strong>
          </span>
        </div>
      </section>

      {/* Card 3: Discount, Shipping, VAT & Notes */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Percent size={18} />
            <span>الخصم والشحن والضريبة والملاحظات</span>
          </h2>
        </div>

        <div className="adjustments-grid">
          {/* Discount */}
          <div className="sub-panel">
            <div className="sub-panel-head">
              <span className="sub-panel-title">الخصم (اختياري)</span>
              <div className="pill-switch" role="group" aria-label="نوع الخصم">
                <button
                  type="button"
                  className={doc.discountType === 'fixed' ? 'active' : ''}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, discountType: 'fixed' }))
                  }
                >
                  مبلغ ثابت
                </button>
                <button
                  type="button"
                  className={doc.discountType === 'percent' ? 'active' : ''}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, discountType: 'percent' }))
                  }
                >
                  نسبة %
                </button>
              </div>
            </div>

            <NumericInput
              value={doc.discountValue}
              max={doc.discountType === 'percent' ? 100 : undefined}
              onChange={(val) =>
                onChange((prev) => ({ ...prev, discountValue: val }))
              }
              placeholder={doc.discountType === 'percent' ? 'مثال: 10' : 'مثال: 50'}
              ariaLabel="قيمة الخصم"
            />

            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              قيمة الخصم المطبقة:{' '}
              <strong className="num">{formatMoney(totals.discountAmount, doc.currency)}</strong>
            </div>

            {totals.discountWasClamped && (
              <div className="helper-warn">
                تم ضبط الخصم تلقائياً لعدم تجاوز المجموع الفرعي.
              </div>
            )}
          </div>

          {/* Shipping */}
          <div className="sub-panel">
            <div className="sub-panel-head">
              <span className="sub-panel-title">رسوم الشحن / التوصيل (اختياري)</span>
            </div>

            <NumericInput
              value={doc.shippingFee}
              onChange={(val) =>
                onChange((prev) => ({ ...prev, shippingFee: val }))
              }
              placeholder="0.00"
              ariaLabel="رسوم الشحن أو التوصيل"
            />

            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              المبلغ الخاضع للضريبة بعد الخصم والشحن:{' '}
              <strong className="num">{formatMoney(totals.taxableAmount, doc.currency)}</strong>
            </div>
          </div>

          {/* VAT */}
          <div className="sub-panel" style={{ gridColumn: '1 / -1' }}>
            <div className="sub-panel-head">
              <span className="sub-panel-title">ضريبة القيمة المضافة (VAT)</span>
              <button
                type="button"
                className={`toggle-btn ${doc.vatEnabled ? 'on' : ''}`}
                onClick={() =>
                  onChange((prev) => ({ ...prev, vatEnabled: !prev.vatEnabled }))
                }
              >
                {doc.vatEnabled ? 'مفعلة ✓' : 'موقفة'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ width: 130 }}>
                <NumericInput
                  value={doc.vatRate}
                  max={100}
                  disabled={!doc.vatEnabled}
                  onChange={(val) => onChange((prev) => ({ ...prev, vatRate: val }))}
                  placeholder="15"
                  ariaLabel="نسبة ضريبة القيمة المضافة"
                />
              </div>

              <div className="chip-row" style={{ marginTop: 0 }}>
                {[15, 14, 5, 0].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    className={`chip-btn ${
                      doc.vatEnabled && doc.vatRate === rate ? 'active' : ''
                    }`}
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        vatEnabled: rate > 0,
                        vatRate: rate,
                      }))
                    }
                  >
                    <span className="num">{rate}%</span>
                  </button>
                ))}
              </div>

              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginRight: 'auto' }}>
                قيمة الضريبة:{' '}
                <strong className="num">{formatMoney(totals.vatAmount, doc.currency)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="doc-notes">
            <span>
              <FileText size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} />
              {wording.notesLabel}
            </span>
          </label>
          <textarea
            id="doc-notes"
            className="textarea"
            value={doc.notes}
            onChange={(e) => onChange((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder={wording.notesPlaceholder}
          />
          <div className="chip-row">
            {quickNotes.map((note) => (
              <button
                key={note}
                type="button"
                className="chip-btn"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    notes: prev.notes.trim() ? `${prev.notes.trim()}\n${note}` : note,
                  }))
                }
              >
                + {note}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
