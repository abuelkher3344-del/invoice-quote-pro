import { FilePlus2, Lock, RotateCcw } from 'lucide-react';
import type {
  CurrencyCode,
  InvoiceDocument,
} from '../types/invoice';
import { formatMoney } from '../utils/formatters';
import { getInventoryStats } from '../utils/inventoryEngine';
import { isInvoiceType } from '../utils/invoiceEngine';
import type { Product } from '../types/invoice';

interface ReturnsSectionHeaderProps {
  products: Product[];
  savedDocs: InvoiceDocument[];
  defaultCurrency: CurrencyCode;
  canManageReturns: boolean;
  onCreateReturnFromInvoice: (invoice: InvoiceDocument) => void;
  onNewBlankReturn: () => void;
}

export function ReturnsSectionHeader({
  products,
  savedDocs,
  defaultCurrency,
  canManageReturns,
  onCreateReturnFromInvoice,
  onNewBlankReturn,
}: ReturnsSectionHeaderProps) {
  const stats = getInventoryStats(products, savedDocs);
  const invoices = savedDocs.filter((d) => isInvoiceType(d.docType));

  if (!canManageReturns) {
    return (
      <section className="card" style={{ marginBottom: 18 }}>
        <div className="empty-state" style={{ marginTop: 0 }}>
          <Lock size={22} style={{ marginBottom: 8 }} />
          <div>
            <strong>قسم المرتجعات مقفل لهذا الحساب</strong>
            <div style={{ marginTop: 4 }}>
              يمكن للمالك أو المدير فتح صلاحية إدارة المرتجعات من قسم الإعدادات → أقفال الصلاحيات.
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="card" style={{ marginBottom: 18 }}>
      <div className="card-header">
        <h2 className="card-title">
          <RotateCcw size={18} />
          <span>إدارة المرتجعات وتحديث المخزون وصافي المبيعات</span>
        </h2>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="select"
            style={{ width: 'auto', minWidth: 260 }}
            aria-label="إنشاء مرتجع من فاتورة محفوظة"
            value=""
            onChange={(e) => {
              const found = invoices.find((inv) => inv.id === e.target.value);
              if (found) onCreateReturnFromInvoice(found);
            }}
          >
            <option value="">
              + ربط مرتجع بفاتورة محفوظة ({invoices.length})...
            </option>
            {invoices.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.docNumber} — {inv.customerName || 'عميل نقدي'}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onNewBlankReturn}
          >
            <FilePlus2 size={14} />
            <span>مرتجع جديد يدوي</span>
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">عدد الفواتير المسجلة</span>
          <strong className="kpi-value num">{stats.invoiceCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">إجمالي المبيعات</span>
          <strong className="kpi-value num">
            {formatMoney(stats.grossSalesTotal, defaultCurrency)}
          </strong>
        </div>
        <div className="kpi-card danger">
          <span className="kpi-label">إجمالي المرتجعات ({stats.returnCount})</span>
          <strong className="kpi-value num">
            {formatMoney(stats.returnsTotal, defaultCurrency)}
          </strong>
        </div>
        <div className="kpi-card success">
          <span className="kpi-label">صافي المبيعات بعد المرتجعات</span>
          <strong className="kpi-value num">
            {formatMoney(stats.netSalesTotal, defaultCurrency)}
          </strong>
        </div>
      </div>
    </section>
  );
}
