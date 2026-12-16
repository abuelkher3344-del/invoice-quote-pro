import {
  ArrowRightLeft,
  Copy,
  FileText,
  Lock,
  PackageCheck,
  PackagePlus,
  Percent,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  UserRound,
} from 'lucide-react';
import {
  CURRENCY_LIST,
  QUICK_NOTES_INVOICE,
  QUICK_NOTES_QUOTE,
  QUICK_NOTES_RETURN,
  createEmptyLineItem,
  createId,
} from '../constants/defaults';
import type {
  CurrencyCode,
  Customer,
  InvoiceDocument,
  InvoiceTotals,
  LineItem,
  Product,
} from '../types/invoice';
import { formatMoney } from '../utils/formatters';
import { getDocumentWording, isInvoiceType } from '../utils/invoiceEngine';
import { NumericInput } from './NumericInput';

interface InvoiceEditorProps {
  doc: InvoiceDocument;
  totals: InvoiceTotals;
  customers: Customer[];
  products: Product[];
  canEditPrices: boolean;
  canApplyDiscount: boolean;
  onChange: (updater: (prev: InvoiceDocument) => InvoiceDocument) => void;
  onRegenerateNumber: () => void;
  onSwitchInvoiceSubtype?: (nextType: 'tax_invoice' | 'simplified_invoice') => void;
  onConvertQuoteToInvoice?: () => void;
  onNotify: (msg: string) => void;
}

export function InvoiceEditor({
  doc,
  totals,
  customers,
  products,
  canEditPrices,
  canApplyDiscount,
  onChange,
  onRegenerateNumber,
  onSwitchInvoiceSubtype,
  onConvertQuoteToInvoice,
  onNotify,
}: InvoiceEditorProps) {
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const quickNotes =
    doc.docType === 'quote'
      ? QUICK_NOTES_QUOTE
      : doc.docType === 'return'
        ? QUICK_NOTES_RETURN
        : QUICK_NOTES_INVOICE;

  const updateItem = (itemId: string, patch: Partial<LineItem>) => {
    onChange((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item,
      ),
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
      productId: item.productId,
      itemCode: item.itemCode,
      name: item.name,
      unit: item.unit,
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

  const handleSelectCustomer = (customerId: string) => {
    if (!customerId) return;
    const found = customers.find((c) => c.id === customerId);
    if (!found) return;
    onChange((prev) => ({
      ...prev,
      customerId: found.id,
      customerCode: found.code,
      customerName: found.name,
      customerPhone: found.phone,
      customerTaxNumber: found.taxNumber,
      customerAddress: found.address,
      customerPostalCode: found.postalCode,
    }));
    onNotify(`تم استدعاء بيانات العميل: ${found.name}`);
  };

  const handleAddProductFromCatalog = (productId: string) => {
    if (!productId) return;
    const found = products.find((p) => p.id === productId);
    if (!found) return;

    onChange((prev) => {
      const existingIdx = prev.items.findIndex(
        (i) => i.productId === found.id || (i.itemCode && i.itemCode === found.code),
      );
      if (existingIdx >= 0) {
        const nextItems = prev.items.map((item, idx) =>
          idx === existingIdx
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
        return { ...prev, items: nextItems };
      }

      const newItem: LineItem = {
        id: createId('item'),
        productId: found.id,
        itemCode: found.code,
        name: found.name,
        unit: found.unit,
        quantity: 1,
        unitPrice: found.salePriceExclVat,
      };

      const onlyOneBlank =
        prev.items.length === 1 &&
        !prev.items[0].name.trim() &&
        !prev.items[0].itemCode.trim() &&
        prev.items[0].unitPrice === 0;

      return {
        ...prev,
        items: onlyOneBlank ? [newItem] : [...prev.items, newItem],
      };
    });
    onNotify(`تمت إضافة المنتج "${found.name}" إلى المستند`);
  };

  const showInvoiceSubtypeSwitch =
    isInvoiceType(doc.docType) && typeof onSwitchInvoiceSubtype === 'function';

  return (
    <div className="editor-column">
      {/* Card 1: Document & Customer Metadata */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <UserRound size={18} />
            <span>بيانات {wording.title} والعميل</span>
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {showInvoiceSubtypeSwitch && (
              <div className="pill-switch" role="group" aria-label="نوع الفاتورة">
                <button
                  type="button"
                  className={doc.docType === 'tax_invoice' ? 'active' : ''}
                  onClick={() => onSwitchInvoiceSubtype?.('tax_invoice')}
                >
                  فاتورة ضريبية
                </button>
                <button
                  type="button"
                  className={doc.docType === 'simplified_invoice' ? 'active' : ''}
                  onClick={() => onSwitchInvoiceSubtype?.('simplified_invoice')}
                >
                  فاتورة مبسطة
                </button>
              </div>
            )}
            {doc.docType === 'quote' && onConvertQuoteToInvoice && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onConvertQuoteToInvoice}
              >
                <ArrowRightLeft size={14} />
                <span>تحويل عرض السعر لفاتورة</span>
              </button>
            )}
            <span className="items-meta-pill">حفظ تلقائي</span>
          </div>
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
            <label htmlFor="doc-issue-time">الوقت (24 ساعة)</label>
            <input
              id="doc-issue-time"
              type="time"
              className="input ltr-input"
              value={doc.issueTime}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, issueTime: e.target.value }))
              }
            />
          </div>

          <div className="field">
            <label htmlFor="doc-secondary-date">
              {wording.secondaryDateLabel} (اختياري)
            </label>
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
                  {cur.nameAr} ({cur.code} — {cur.symbol})
                </option>
              ))}
            </select>
          </div>

          {doc.docType === 'return' ? (
            <div className="field">
              <label htmlFor="doc-ref-number">مرجع الفاتورة الأصلية</label>
              <input
                id="doc-ref-number"
                type="text"
                className="input ltr-input"
                value={doc.referenceDocNumber ?? ''}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    referenceDocNumber: e.target.value,
                  }))
                }
                placeholder="INV-2026-0001"
              />
            </div>
          ) : (
            <div className="field">
              <label htmlFor="quick-customer-select">
                <span>
                  <UserPlus size={13} style={{ verticalAlign: 'middle', marginLeft: 4 }} />
                  استدعاء عميل مسجّل
                </span>
              </label>
              <select
                id="quick-customer-select"
                className="select"
                value=""
                onChange={(e) => handleSelectCustomer(e.target.value)}
              >
                <option value="">— اختر عميلاً من السجل ({customers.length}) —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name} ({c.phone || 'بدون هاتف'})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {doc.docType === 'return' && (
          <div className="form-grid" style={{ marginTop: 10 }}>
            <div className="field">
              <label htmlFor="return-reason">سبب المرتجع</label>
              <input
                id="return-reason"
                type="text"
                className="input"
                value={doc.returnReason ?? ''}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, returnReason: e.target.value }))
                }
                placeholder="مثال: استبدال أو تلف أو عدم مطابقة"
              />
            </div>
            <div className="field">
              <label htmlFor="quick-customer-select-ret">استدعاء عميل مسجّل</label>
              <select
                id="quick-customer-select-ret"
                className="select"
                value=""
                onChange={(e) => handleSelectCustomer(e.target.value)}
              >
                <option value="">— اختر عميلاً من السجل ({customers.length}) —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="form-grid-3" style={{ marginTop: 12 }}>
          <div className="field">
            <label htmlFor="customer-name">اسم العميل / المنشأة</label>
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
            <label htmlFor="customer-phone">رقم الهاتف / الجوال</label>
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
            <label htmlFor="customer-tax-number">الرقم الضريبي للعميل</label>
            <input
              id="customer-tax-number"
              type="text"
              className="input ltr-input"
              value={doc.customerTaxNumber}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  customerTaxNumber: e.target.value,
                }))
              }
              placeholder="300XXXXXXXXXXXX"
            />
          </div>

          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="customer-address">عنوان العميل</label>
            <input
              id="customer-address"
              type="text"
              className="input"
              value={doc.customerAddress}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, customerAddress: e.target.value }))
              }
              placeholder="المدينة، الحي، اسم الشارع"
            />
          </div>

          <div className="field">
            <label htmlFor="customer-postal-code">الرمز البريدي</label>
            <input
              id="customer-postal-code"
              type="text"
              className="input ltr-input"
              value={doc.customerPostalCode}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  customerPostalCode: e.target.value,
                }))
              }
              placeholder="12345"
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {!canEditPrices && (
              <span className="perm-locked-pill">
                <Lock size={12} />
                <span>تعديل الأسعار مقفل</span>
              </span>
            )}
            <span className="items-meta-pill">
              الأصناف: <strong className="num">{totals.items.length}</strong>
            </span>
          </div>
        </div>

        {/* Catalog Quick Product Picker */}
        <div className="catalog-picker-bar">
          <PackagePlus size={16} />
          <select
            className="select"
            aria-label="إضافة منتج من الكتالوج"
            value=""
            onChange={(e) => handleAddProductFromCatalog(e.target.value)}
          >
            <option value="">
              + إضافة منتج مباشرة من سجل المنتجات ({products.length} صنف متاح)...
            </option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.code}] {p.name} — قبل الضريبة: {formatMoney(p.salePriceExclVat, doc.currency)} | المخزون: {p.stockQuantity}
              </option>
            ))}
          </select>
        </div>

        <div className="items-list">
          <div className="items-head-v2">
            <span style={{ textAlign: 'center' }}>#</span>
            <span>كود الصنف</span>
            <span>اسم الصنف / الوصف</span>
            <span>العدد</span>
            <span>السعر بدون ضريبة</span>
            <span>شامل الضريبة</span>
            <span style={{ textAlign: 'left' }}>إجراء</span>
          </div>

          {totals.items.map((item, idx) => (
            <div key={item.id} className="item-row-v2">
              <div className="item-index num">{idx + 1}</div>

              <div>
                <span className="mobile-label">كود الصنف</span>
                <input
                  type="text"
                  className="input ltr-input"
                  value={item.itemCode}
                  onChange={(e) => updateItem(item.id, { itemCode: e.target.value })}
                  placeholder={`ITM-${String(idx + 1).padStart(3, '0')}`}
                  aria-label={`كود الصنف ${idx + 1}`}
                />
              </div>

              <div className="item-name-cell">
                <span className="mobile-label">اسم الصنف / الوصف</span>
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
                <span className="mobile-label">العدد</span>
                <NumericInput
                  value={item.quantity}
                  onChange={(val) => updateItem(item.id, { quantity: val })}
                  placeholder="1"
                  ariaLabel={`كمية الصنف ${idx + 1}`}
                />
              </div>

              <div>
                <span className="mobile-label">السعر بدون الضريبة</span>
                <NumericInput
                  value={item.unitPrice}
                  disabled={!canEditPrices}
                  onChange={(val) => updateItem(item.id, { unitPrice: val })}
                  placeholder="0.00"
                  ariaLabel={`السعر بدون الضريبة للصنف ${idx + 1}`}
                />
              </div>

              <div
                className="item-line-total"
                title={`إجمالي بالضريبة: ${formatMoney(item.lineTotalWithVat, doc.currency)}`}
              >
                <span className="mobile-label">الإجمالي بالضريبة</span>
                <span className="num">
                  {formatMoney(item.lineTotalWithVat, doc.currency)}
                </span>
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
            <span>إضافة صنف يدوي</span>
          </button>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.86rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              قبل الضريبة:{' '}
              <strong className="num">{formatMoney(totals.subtotal, doc.currency)}</strong>
            </span>
            <span style={{ color: 'var(--accent)' }}>
              الكلي شامل الضريبة:{' '}
              <strong className="num">{formatMoney(totals.grandTotal, doc.currency)}</strong>
            </span>
          </div>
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
              <span className="sub-panel-title">
                الخصم {!canApplyDiscount && <Lock size={12} />}
              </span>
              <div className="pill-switch" role="group" aria-label="نوع الخصم">
                <button
                  type="button"
                  disabled={!canApplyDiscount}
                  className={doc.discountType === 'fixed' ? 'active' : ''}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, discountType: 'fixed' }))
                  }
                >
                  مبلغ ثابت
                </button>
                <button
                  type="button"
                  disabled={!canApplyDiscount}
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
              disabled={!canApplyDiscount}
              max={doc.discountType === 'percent' ? 100 : undefined}
              onChange={(val) =>
                onChange((prev) => ({ ...prev, discountValue: val }))
              }
              placeholder={doc.discountType === 'percent' ? 'مثال: 10' : 'مثال: 50'}
              ariaLabel="قيمة الخصم"
            />

            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              الخصم المطبق:{' '}
              <strong className="num">
                {formatMoney(totals.discountAmount, doc.currency)}
              </strong>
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
              المجموع الخاضع للضريبة:{' '}
              <strong className="num">
                {formatMoney(totals.taxableAmount, doc.currency)}
              </strong>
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

              <span
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                  marginRight: 'auto',
                }}
              >
                قيمة الضريبة:{' '}
                <strong className="num">
                  {formatMoney(totals.vatAmount, doc.currency)}
                </strong>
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
