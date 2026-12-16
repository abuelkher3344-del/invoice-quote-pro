import { useMemo, useState, type FormEvent } from 'react';
import {
  Lock,
  PackagePlus,
  PackageSearch,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  createId,
} from '../constants/defaults';
import type { CurrencyCode, Product } from '../types/invoice';
import { formatMoney, roundCurrency } from '../utils/formatters';
import { NumericInput } from './NumericInput';

interface ProductsSectionProps {
  products: Product[];
  defaultCurrency: CurrencyCode;
  defaultVatRate: number;
  canManage: boolean;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onNotify: (msg: string) => void;
}

function nextProductCode(products: Product[]): string {
  return `PRD-${String(101 + products.length).padStart(3, '0')}`;
}

export function ProductsSection({
  products,
  defaultCurrency,
  defaultVatRate,
  canManage,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onNotify,
}: ProductsSectionProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [code, setCode] = useState(() => nextProductCode(products));
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(PRODUCT_CATEGORIES[0]);
  const [unit, setUnit] = useState(PRODUCT_UNITS[0]);
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [vatRate, setVatRate] = useState(defaultVatRate);
  const [salePriceExclVat, setSalePriceExclVat] = useState(0);
  const [salePriceInclVat, setSalePriceInclVat] = useState(0);
  const [stockQuantity, setStockQuantity] = useState(10);
  const [minStockAlert, setMinStockAlert] = useState(5);
  const [description, setDescription] = useState('');

  const resetForm = (count = products.length) => {
    setEditingId(null);
    setCode(`PRD-${String(101 + count).padStart(3, '0')}`);
    setBarcode('');
    setName('');
    setCategory(PRODUCT_CATEGORIES[0]);
    setUnit(PRODUCT_UNITS[0]);
    setPurchasePrice(0);
    setVatRate(defaultVatRate);
    setSalePriceExclVat(0);
    setSalePriceInclVat(0);
    setStockQuantity(10);
    setMinStockAlert(5);
    setDescription('');
  };

  const handleExclChange = (excl: number) => {
    setSalePriceExclVat(excl);
    setSalePriceInclVat(roundCurrency(excl * (1 + vatRate / 100), 2));
  };

  const handleInclChange = (incl: number) => {
    setSalePriceInclVat(incl);
    const divisor = 1 + vatRate / 100;
    setSalePriceExclVat(divisor > 0 ? roundCurrency(incl / divisor, 2) : incl);
  };

  const handleVatRateChange = (nextVat: number) => {
    const safe = Math.min(100, Math.max(0, nextVat));
    setVatRate(safe);
    setSalePriceInclVat(roundCurrency(salePriceExclVat * (1 + safe / 100), 2));
  };

  const handleEdit = (p: Product) => {
    setEditingId(p.id);
    setCode(p.code);
    setBarcode(p.barcode);
    setName(p.name);
    setCategory(p.category);
    setUnit(p.unit);
    setPurchasePrice(p.purchasePrice);
    setVatRate(p.vatRate);
    setSalePriceExclVat(p.salePriceExclVat);
    setSalePriceInclVat(p.salePriceInclVat);
    setStockQuantity(p.stockQuantity);
    setMinStockAlert(p.minStockAlert);
    setDescription(p.description);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) {
      onNotify('صلاحية تكويد المنتجات مقفلة حالياً');
      return;
    }
    if (!name.trim()) {
      onNotify('يرجى إدخال اسم المنتج أو الخدمة');
      return;
    }

    const now = new Date().toISOString();
    const record: Product = {
      id: editingId ?? createId('prd'),
      code: code.trim() || nextProductCode(products),
      barcode: barcode.trim(),
      name: name.trim(),
      category,
      unit,
      purchasePrice,
      salePriceExclVat,
      vatRate,
      salePriceInclVat,
      stockQuantity,
      minStockAlert,
      description: description.trim(),
      updatedAt: now,
    };

    if (editingId) {
      onUpdateProduct(record);
      resetForm(products.length);
      onNotify(`تم تحديث بيانات المنتج "${record.name}"`);
    } else {
      onAddProduct(record);
      resetForm(products.length + 1);
      onNotify(`تم تكويد المنتج "${record.name}" وإضافته للمخزون`);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'الكل' && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return [p.code, p.barcode, p.name, p.category, p.description]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [products, query, categoryFilter]);

  const profitAmount = roundCurrency(salePriceExclVat - purchasePrice, 2);

  return (
    <div className="section-stack">
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <PackagePlus size={18} />
            <span>
              {editingId
                ? 'تعديل بيانات المنتج'
                : 'تكويد منتج جديد (الأسعار، الضريبة، والرصيد)'}
            </span>
          </h2>
          {!canManage && (
            <span className="perm-locked-pill">
              <Lock size={13} />
              <span>تكويد المنتجات مقفل حسب الصلاحيات</span>
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="form-grid-3">
          <div className="field">
            <label htmlFor="prd-code">كود / رقم المنتج</label>
            <input
              id="prd-code"
              type="text"
              className="input ltr-input"
              disabled={!canManage}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="PRD-101"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-barcode">الباركود (اختياري)</label>
            <input
              id="prd-barcode"
              type="text"
              className="input ltr-input"
              disabled={!canManage}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="6281000001015"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-name">اسم المنتج / الصنف *</label>
            <input
              id="prd-name"
              type="text"
              className="input"
              disabled={!canManage}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسم الصنف أو الخدمة"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-cat">الفئة / القسم</label>
            <select
              id="prd-cat"
              className="select"
              disabled={!canManage}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="prd-unit">وحدة القياس</label>
            <select
              id="prd-unit"
              className="select"
              disabled={!canManage}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              {PRODUCT_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="prd-purchase">سعر الشراء / التكلفة</label>
            <NumericInput
              id="prd-purchase"
              disabled={!canManage}
              value={purchasePrice}
              onChange={setPurchasePrice}
              placeholder="0.00"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-excl">سعر البيع بدون الضريبة</label>
            <NumericInput
              id="prd-excl"
              disabled={!canManage}
              value={salePriceExclVat}
              onChange={handleExclChange}
              placeholder="0.00"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-vat">نسبة الضريبة (%)</label>
            <NumericInput
              id="prd-vat"
              disabled={!canManage}
              max={100}
              value={vatRate}
              onChange={handleVatRateChange}
              placeholder="15"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-incl">سعر البيع شامل الضريبة (حساب تلقائي)</label>
            <NumericInput
              id="prd-incl"
              disabled={!canManage}
              value={salePriceInclVat}
              onChange={handleInclChange}
              placeholder="0.00"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-stock">الكمية المتاحة بالمخزون</label>
            <NumericInput
              id="prd-stock"
              disabled={!canManage}
              value={stockQuantity}
              onChange={setStockQuantity}
              placeholder="0"
            />
          </div>

          <div className="field">
            <label htmlFor="prd-min-alert">حد تنبيه انخفاض المخزون</label>
            <NumericInput
              id="prd-min-alert"
              disabled={!canManage}
              value={minStockAlert}
              onChange={setMinStockAlert}
              placeholder="5"
            />
          </div>

          <div className="field">
            <label>هامش الربح المتوقع (قبل الضريبة)</label>
            <div className="readonly-stat num">
              {formatMoney(profitAmount, defaultCurrency)}
            </div>
          </div>

          <div className="field field-full">
            <label htmlFor="prd-desc">وصف المنتج / مواصفات (اختياري)</label>
            <input
              id="prd-desc"
              type="text"
              className="input"
              disabled={!canManage}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="تفاصيل إضافية تظهر للموظف..."
            />
          </div>

          <div className="field field-full" style={{ flexDirection: 'row', gap: 10 }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!canManage}
            >
              <Plus size={16} />
              <span>{editingId ? 'حفظ التعديلات' : 'حفظ وتكويد المنتج'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => resetForm(products.length)}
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
            <PackageSearch size={18} />
            <span>سجل المنتجات المكوّدة</span>
            <span className="items-meta-pill num">{products.length}</span>
          </h2>

          <div className="history-controls">
            <div className="search-box">
              <Search size={15} />
              <input
                type="text"
                className="input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="بحث بالكود، الباركود، أو اسم المنتج..."
                aria-label="بحث في المنتجات"
              />
            </div>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 160 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="تصفية حسب الفئة"
            >
              <option value="الكل">كل الفئات</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            لا توجد منتجات مطابقة. أضف منتجاتك لتظهر تلقائياً في الفواتير وعروض الأسعار والمخزون.
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الكود</th>
                  <th>المنتج / الفئة</th>
                  <th>الشراء</th>
                  <th>البيع (بدون ضريبة)</th>
                  <th>البيع (بالضريبة)</th>
                  <th>المخزون</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const statusClass =
                    p.stockQuantity <= 0
                      ? 'out'
                      : p.stockQuantity <= p.minStockAlert
                        ? 'low'
                        : 'ok';
                  const statusLabel =
                    p.stockQuantity <= 0
                      ? 'نافد'
                      : p.stockQuantity <= p.minStockAlert
                        ? 'منخفض'
                        : 'متوفر';

                  return (
                    <tr key={p.id}>
                      <td>
                        <span className="code-pill num">{p.code}</span>
                        {p.barcode && (
                          <div className="table-subtext num">{p.barcode}</div>
                        )}
                      </td>
                      <td>
                        <strong>{p.name}</strong>
                        <div className="table-subtext">
                          {p.category} • {p.unit}
                        </div>
                      </td>
                      <td className="num">
                        {formatMoney(p.purchasePrice, defaultCurrency)}
                      </td>
                      <td className="num">
                        {formatMoney(p.salePriceExclVat, defaultCurrency)}
                      </td>
                      <td className="num">
                        <strong>
                          {formatMoney(p.salePriceInclVat, defaultCurrency)}
                        </strong>
                        <div className="table-subtext num">ضريبة {p.vatRate}%</div>
                      </td>
                      <td>
                        <span className={`stock-badge ${statusClass} num`}>
                          {p.stockQuantity} ({statusLabel})
                        </span>
                      </td>
                      <td>
                        {canManage ? (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleEdit(p)}
                              title="تعديل المنتج"
                            >
                              <Pencil size={13} />
                            </button>
                            {confirmDeleteId === p.id ? (
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                onClick={() => {
                                  onDeleteProduct(p.id);
                                  setConfirmDeleteId(null);
                                }}
                              >
                                تأكيد
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                onClick={() => setConfirmDeleteId(p.id)}
                                title="حذف المنتج"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="table-subtext">للعرض فقط</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
