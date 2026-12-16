import { useMemo, useState, type FormEvent } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { createId } from '../constants/defaults';
import type { Customer } from '../types/invoice';

interface CustomersSectionProps {
  customers: Customer[];
  canManage: boolean;
  onAddCustomer: (customer: Customer) => void;
  onUpdateCustomer: (customer: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onStartDocumentForCustomer: (
    customer: Customer,
    docType: 'tax_invoice' | 'quote',
  ) => void;
  onNotify: (msg: string) => void;
}

function buildNextCustomerCode(customers: Customer[]): string {
  const num = customers.length + 1;
  return `CUST-${String(num).padStart(3, '0')}`;
}

export function CustomersSection({
  customers,
  canManage,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onStartDocumentForCustomer,
  onNotify,
}: CustomersSectionProps) {
  const [query, setQuery] = useState('');
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [code, setCode] = useState(() => buildNextCustomerCode(customers));
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  const resetForm = (nextListLength = customers.length) => {
    setEditingCustomerId(null);
    setCode(`CUST-${String(nextListLength + 1).padStart(3, '0')}`);
    setName('');
    setPhone('');
    setTaxNumber('');
    setAddress('');
    setPostalCode('');
    setNotes('');
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomerId(customer.id);
    setCode(customer.code);
    setName(customer.name);
    setPhone(customer.phone);
    setTaxNumber(customer.taxNumber);
    setAddress(customer.address);
    setPostalCode(customer.postalCode);
    setNotes(customer.notes);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) {
      onNotify('صلاحية تكويد العملاء مقفلة حالياً لهذا الحساب');
      return;
    }
    if (!name.trim()) {
      onNotify('يرجى إدخال اسم العميل أولاً');
      return;
    }

    const now = new Date().toISOString();
    if (editingCustomerId) {
      const existing = customers.find((c) => c.id === editingCustomerId);
      const updated: Customer = {
        id: editingCustomerId,
        code: code.trim() || existing?.code || buildNextCustomerCode(customers),
        name: name.trim(),
        phone: phone.trim(),
        taxNumber: taxNumber.trim(),
        address: address.trim(),
        postalCode: postalCode.trim(),
        notes: notes.trim(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      onUpdateCustomer(updated);
      resetForm(customers.length);
      onNotify(`تم تحديث بيانات العميل "${updated.name}"`);
      return;
    }

    const created: Customer = {
      id: createId('cust'),
      code: code.trim() || buildNextCustomerCode(customers),
      name: name.trim(),
      phone: phone.trim(),
      taxNumber: taxNumber.trim(),
      address: address.trim(),
      postalCode: postalCode.trim(),
      notes: notes.trim(),
      createdAt: now,
      updatedAt: now,
    };
    onAddCustomer(created);
    resetForm(customers.length + 1);
    onNotify(`تم تكويد العميل "${created.name}" بنجاح`);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.code, c.name, c.phone, c.taxNumber, c.address, c.postalCode]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [customers, query]);

  return (
    <div className="section-stack">
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <UserPlus size={18} />
            <span>
              {editingCustomerId
                ? 'تعديل بيانات العميل'
                : 'تكويد عميل جديد (بيانات العميل الشاملة)'}
            </span>
          </h2>
          {!canManage && (
            <span className="perm-locked-pill">
              <Lock size={13} />
              <span>الإضافة والتعديل مقفل حسب الصلاحيات</span>
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="form-grid-3">
          <div className="field">
            <label htmlFor="cust-code">كود العميل</label>
            <input
              id="cust-code"
              type="text"
              className="input ltr-input"
              disabled={!canManage}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CUST-001"
            />
          </div>

          <div className="field">
            <label htmlFor="cust-name">اسم العميل / المنشأة *</label>
            <input
              id="cust-name"
              type="text"
              className="input"
              disabled={!canManage}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="شركة / مؤسسة / اسم العميل"
            />
          </div>

          <div className="field">
            <label htmlFor="cust-phone">رقم الجوال / الهاتف</label>
            <input
              id="cust-phone"
              type="text"
              className="input ltr-input"
              disabled={!canManage}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="05XXXXXXXX"
            />
          </div>

          <div className="field">
            <label htmlFor="cust-tax">الرقم الضريبي للعميل</label>
            <input
              id="cust-tax"
              type="text"
              className="input ltr-input"
              disabled={!canManage}
              value={taxNumber}
              onChange={(e) => setTaxNumber(e.target.value)}
              placeholder="300XXXXXXXXXXXX"
            />
          </div>

          <div className="field">
            <label htmlFor="cust-address">العنوان الوطني / التفصيلي</label>
            <input
              id="cust-address"
              type="text"
              className="input"
              disabled={!canManage}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="المدينة — الحي — الشارع"
            />
          </div>

          <div className="field">
            <label htmlFor="cust-postal">الرمز البريدي</label>
            <input
              id="cust-postal"
              type="text"
              className="input ltr-input"
              disabled={!canManage}
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="12345"
            />
          </div>

          <div className="field field-full">
            <label htmlFor="cust-notes">ملاحظات العميل (اختياري)</label>
            <input
              id="cust-notes"
              type="text"
              className="input"
              disabled={!canManage}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="شروط التعامل أو الائتمان أو المندوب..."
            />
          </div>

          <div className="field field-full" style={{ flexDirection: 'row', gap: 10 }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!canManage}
            >
              <Plus size={16} />
              <span>{editingCustomerId ? 'حفظ التعديلات' : 'حفظ وتكويد العميل'}</span>
            </button>
            {editingCustomerId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => resetForm(customers.length)}
              >
                إلغاء التعديل
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Users size={18} />
            <span>دليل العملاء المكوّدين</span>
            <span className="items-meta-pill num">{customers.length}</span>
          </h2>
          <div className="search-box" style={{ maxWidth: 360 }}>
            <Search size={15} />
            <input
              type="text"
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث بالاسم، الكود، الهاتف أو الرقم الضريبي..."
              aria-label="بحث في العملاء"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            لا يوجد عملاء مطابقون للبحث. أضف أول عميل من النموذج أعلاه ليظهر هنا ويمكن استدعاؤه بضغطة زر في الفواتير وعروض الأسعار.
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الكود</th>
                  <th>اسم العميل</th>
                  <th>الهاتف</th>
                  <th>الرقم الضريبي</th>
                  <th>العنوان والرمز البريدي</th>
                  <th>إجراءات سريعة</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <span className="code-pill num">{customer.code}</span>
                    </td>
                    <td>
                      <strong>{customer.name}</strong>
                      {customer.notes && (
                        <div className="table-subtext">{customer.notes}</div>
                      )}
                    </td>
                    <td className="num">{customer.phone || '—'}</td>
                    <td className="num">{customer.taxNumber || '—'}</td>
                    <td>
                      <div>{customer.address || '—'}</div>
                      {customer.postalCode && (
                        <div className="table-subtext num">
                          الرمز البريدي: {customer.postalCode}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            onStartDocumentForCustomer(customer, 'tax_invoice')
                          }
                          title="إصدار فاتورة لهذا العميل"
                        >
                          <FileText size={13} />
                          <span>فاتورة</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            onStartDocumentForCustomer(customer, 'quote')
                          }
                          title="إصدار عرض سعر لهذا العميل"
                        >
                          <FileSpreadsheet size={13} />
                          <span>عرض سعر</span>
                        </button>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleEdit(customer)}
                              title="تعديل"
                            >
                              <Pencil size={13} />
                            </button>
                            {confirmDeleteId === customer.id ? (
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                onClick={() => {
                                  onDeleteCustomer(customer.id);
                                  setConfirmDeleteId(null);
                                }}
                              >
                                تأكيد
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                onClick={() => setConfirmDeleteId(customer.id)}
                                title="حذف"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
