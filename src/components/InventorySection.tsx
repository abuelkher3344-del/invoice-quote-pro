import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Boxes,
  History,
  Lock,
  Search,
} from 'lucide-react';
import type {
  CurrencyCode,
  InventoryLog,
  InvoiceDocument,
  Product,
} from '../types/invoice';
import { formatMoney } from '../utils/formatters';
import { getInventoryStats } from '../utils/inventoryEngine';

interface InventorySectionProps {
  products: Product[];
  logs: InventoryLog[];
  savedDocs: InvoiceDocument[];
  defaultCurrency: CurrencyCode;
  canManage: boolean;
  canViewReports: boolean;
  onAdjustStock: (productId: string, delta: number, note: string) => void;
}

type StockFilter = 'all' | 'ok' | 'low' | 'out';

export function InventorySection({
  products,
  logs,
  savedDocs,
  defaultCurrency,
  canManage,
  canViewReports,
  onAdjustStock,
}: InventorySectionProps) {
  const [query, setQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [adjustQtyMap, setAdjustQtyMap] = useState<Record<string, number>>({});

  const stats = useMemo(
    () => getInventoryStats(products, savedDocs),
    [products, savedDocs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (stockFilter === 'out' && p.stockQuantity > 0) return false;
      if (
        stockFilter === 'low' &&
        (p.stockQuantity <= 0 || p.stockQuantity > p.minStockAlert)
      ) {
        return false;
      }
      if (stockFilter === 'ok' && p.stockQuantity <= p.minStockAlert) {
        return false;
      }
      if (!q) return true;
      return [p.code, p.barcode, p.name, p.category]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [products, query, stockFilter]);

  const alertProducts = products.filter(
    (p) => p.stockQuantity <= p.minStockAlert,
  );

  return (
    <div className="section-stack">
      {/* KPIs */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Boxes size={18} />
            <span>إدارة المخزون والكميات المتاحة</span>
          </h2>
          {!canManage && (
            <span className="perm-locked-pill">
              <Lock size={13} />
              <span>تعديل المخزون مقفل لهذا الدور</span>
            </span>
          )}
        </div>

        {canViewReports ? (
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">عدد الأصناف المكوّدة</span>
              <strong className="kpi-value num">{stats.totalProducts}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">إجمالي الوحدات بالمخزون</span>
              <strong className="kpi-value num">{stats.totalUnits}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">قيمة المخزون (سعر الشراء)</span>
              <strong className="kpi-value num">
                {formatMoney(stats.totalCostValue, defaultCurrency)}
              </strong>
            </div>
            <div className="kpi-card success">
              <span className="kpi-label">قيمة المخزون (سعر البيع)</span>
              <strong className="kpi-value num">
                {formatMoney(stats.totalRetailValue, defaultCurrency)}
              </strong>
            </div>
            <div className="kpi-card danger">
              <span className="kpi-label">منخفض / نافد</span>
              <strong className="kpi-value num">
                {stats.lowStockCount + stats.outOfStockCount}
              </strong>
            </div>
          </div>
        ) : (
          <div className="lock-notice">
            <Lock size={14} style={{ verticalAlign: 'middle', marginLeft: 6 }} />
            عرض التقارير المالية للمخزون مخفي وفق صلاحيات الحساب الحالي.
          </div>
        )}

        {alertProducts.length > 0 && (
          <div className="stock-alert-banner">
            <AlertTriangle size={18} />
            <div>
              <strong>تنبيه انخفاض أو نفاد المخزون ({alertProducts.length} صنف):</strong>{' '}
              {alertProducts
                .slice(0, 4)
                .map((p) => `${p.name} (${p.stockQuantity})`)
                .join(' • ')}
              {alertProducts.length > 4 && ' ...'}
            </div>
          </div>
        )}
      </section>

      {/* Inventory Table */}
      <section className="card">
        <div className="card-header">
          <div className="search-box" style={{ maxWidth: 340 }}>
            <Search size={15} />
            <input
              type="text"
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في المخزون بالكود أو اسم الصنف..."
              aria-label="بحث في المخزون"
            />
          </div>

          <div className="pill-switch" role="group" aria-label="تصفية حالة المخزون">
            <button
              type="button"
              className={stockFilter === 'all' ? 'active' : ''}
              onClick={() => setStockFilter('all')}
            >
              الكل ({products.length})
            </button>
            <button
              type="button"
              className={stockFilter === 'ok' ? 'active' : ''}
              onClick={() => setStockFilter('ok')}
            >
              متوفر
            </button>
            <button
              type="button"
              className={stockFilter === 'low' ? 'active' : ''}
              onClick={() => setStockFilter('low')}
            >
              منخفض ({stats.lowStockCount})
            </button>
            <button
              type="button"
              className={stockFilter === 'out' ? 'active' : ''}
              onClick={() => setStockFilter('out')}
            >
              نافد ({stats.outOfStockCount})
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            لا توجد أصناف مطابقة. قم بتكويد المنتجات أولاً لتظهر في المخزون.
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الكود</th>
                  <th>الصنف</th>
                  <th>الرصيد المتاح</th>
                  <th>حد التنبيه</th>
                  <th>الحالة</th>
                  <th>تعديل سريع للكمية</th>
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
                  const stepVal = adjustQtyMap[p.id] ?? 1;

                  return (
                    <tr key={p.id}>
                      <td>
                        <span className="code-pill num">{p.code}</span>
                      </td>
                      <td>
                        <strong>{p.name}</strong>
                        <div className="table-subtext">
                          {p.category} • {p.unit}
                        </div>
                      </td>
                      <td>
                        <strong className="num" style={{ fontSize: '1.05rem' }}>
                          {p.stockQuantity}
                        </strong>
                      </td>
                      <td className="num">{p.minStockAlert}</td>
                      <td>
                        <span className={`stock-badge ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td>
                        {canManage ? (
                          <div className="table-actions">
                            <input
                              type="number"
                              min={1}
                              className="input ltr-input"
                              style={{ width: 68, padding: '4px 6px' }}
                              value={stepVal}
                              onChange={(e) =>
                                setAdjustQtyMap((prev) => ({
                                  ...prev,
                                  [p.id]: Math.max(1, Number(e.target.value) || 1),
                                }))
                              }
                              aria-label={`كمية التعديل لـ ${p.name}`}
                            />
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                onAdjustStock(p.id, stepVal, 'توريد مخزون سريع')
                              }
                              title="توريد / زيادة الكمية"
                            >
                              <ArrowUpCircle size={14} />
                              <span>توريد</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-soft btn-sm"
                              onClick={() =>
                                onAdjustStock(p.id, -stepVal, 'سحب / تسوية مخزون')
                              }
                              title="سحب / خصم الكمية"
                            >
                              <ArrowDownCircle size={14} />
                              <span>سحب</span>
                            </button>
                          </div>
                        ) : (
                          <span className="table-subtext">مقفل</span>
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

      {/* Inventory Movement Logs */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <History size={18} />
            <span>سجل حركات المخزون (البيع، المرتجع، والتوريد)</span>
            <span className="items-meta-pill num">{logs.length}</span>
          </h2>
        </div>

        {logs.length === 0 ? (
          <div className="empty-state">
            لم يتم تسجيل حركات مخزون بعد. عند حفظ أي فاتورة أو إشعار مرتجع أو تعديل كمية سيظهر هنا تلقائياً.
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الصنف</th>
                  <th>العملية</th>
                  <th>التغيير</th>
                  <th>قبل ← بعد</th>
                  <th>المرجع والملاحظة</th>
                  <th>بواسطة</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 40).map((log) => (
                  <tr key={log.id}>
                    <td>
                      <strong>{log.productName}</strong>
                      <div className="table-subtext num">{log.productCode}</div>
                    </td>
                    <td>
                      <span
                        className={`stock-badge ${
                          log.quantityDelta >= 0 ? 'ok' : 'low'
                        }`}
                      >
                        {log.type === 'sale'
                          ? 'خصم مبيعات'
                          : log.type === 'return'
                            ? 'إرجاع مخزون'
                            : log.type === 'adjustment_in'
                              ? 'توريد'
                              : 'سحب يدوي'}
                      </span>
                    </td>
                    <td className="num" dir="ltr">
                      <strong>
                        {log.quantityDelta > 0
                          ? `+${log.quantityDelta}`
                          : log.quantityDelta}
                      </strong>
                    </td>
                    <td className="num" dir="ltr">
                      {log.previousQty} → {log.newQty}
                    </td>
                    <td>
                      <div>{log.reference}</div>
                      <div className="table-subtext">{log.note}</div>
                    </td>
                    <td>{log.actorName}</td>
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
