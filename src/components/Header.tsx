import {
  Boxes,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Lock,
  Moon,
  PackageSearch,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  APP_NAME_AR,
  DEMO_BANNER_TEXT,
  ROLE_GROUP_LABELS,
} from '../constants/defaults';
import type {
  AppEdition,
  AppSection,
  Employee,
  PermissionsConfig,
  StoreIdentity,
  ThemeMode,
} from '../types/invoice';
import { isValidLogoDataUrl } from '../utils/imageLogo';
import { canPerform } from '../utils/permissions';

interface HeaderProps {
  edition: AppEdition;
  identity: StoreIdentity;
  activeSection: AppSection;
  theme: ThemeMode;
  employees: Employee[];
  activeEmployee: Employee | undefined;
  permissions: PermissionsConfig;
  lowStockAlertCount: number;
  onSelectSection: (section: AppSection) => void;
  onSelectActiveEmployee: (employeeId: string) => void;
  onNewDocument: () => void;
  onToggleTheme: () => void;
  onFillDemoSample: () => void;
}

export function Header({
  edition,
  identity,
  activeSection,
  theme,
  employees,
  activeEmployee,
  permissions,
  lowStockAlertCount,
  onSelectSection,
  onSelectActiveEmployee,
  onNewDocument,
  onToggleTheme,
  onFillDemoSample,
}: HeaderProps) {
  const isDemo = edition === 'demo';
  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

  const canManageReturns = canPerform(permissions, activeEmployee, 'manageReturns');
  const canManageCustomers = canPerform(permissions, activeEmployee, 'manageCustomers');
  const canManageProducts = canPerform(permissions, activeEmployee, 'manageProducts');
  const canManageInventory = canPerform(permissions, activeEmployee, 'manageInventory');
  const canManageSettings = canPerform(permissions, activeEmployee, 'manageSettings');

  const navItems: Array<{
    id: AppSection;
    label: string;
    icon: typeof FileText;
    badge?: number;
    locked?: boolean;
  }> = [
    { id: 'invoices', label: 'الفواتير', icon: FileText },
    { id: 'quotes', label: 'عروض السعر', icon: FileSpreadsheet },
    {
      id: 'returns',
      label: 'المرتجعات',
      icon: RotateCcw,
      locked: !canManageReturns,
    },
    {
      id: 'customers',
      label: 'تكويد العملاء',
      icon: Users,
      locked: !canManageCustomers,
    },
    {
      id: 'products',
      label: 'تكويد المنتجات',
      icon: PackageSearch,
      locked: !canManageProducts,
    },
    {
      id: 'inventory',
      label: 'المخزون',
      icon: Boxes,
      badge: lowStockAlertCount > 0 ? lowStockAlertCount : undefined,
      locked: !canManageInventory,
    },
    {
      id: 'settings',
      label: 'الإعدادات',
      icon: Settings,
      locked: !canManageSettings,
    },
  ];

  const showNewDocBtn =
    activeSection === 'invoices' ||
    activeSection === 'quotes' ||
    activeSection === 'returns';

  return (
    <>
      {isDemo && (
        <div className="demo-banner no-print">
          <div className="demo-banner-inner">
            <span className="demo-banner-text">
              <Sparkles size={16} />
              <span>{DEMO_BANNER_TEXT}</span>
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onFillDemoSample}
            >
              استعادة البيانات التجريبية
            </button>
          </div>
        </div>
      )}

      <header className="app-header no-print">
        <div className="header-inner">
          <div className="brand-group">
            <div className="brand-logo-box" aria-hidden="true">
              {hasImageLogo ? (
                <img src={identity.logoImageDataUrl!} alt={identity.storeName} />
              ) : (
                <span>{identity.logoSymbol || '🧾'}</span>
              )}
            </div>
            <div className="brand-titles">
              <h1 className="brand-name">{APP_NAME_AR}</h1>
              <p className="brand-sub">
                {identity.storeName} •{' '}
                {isDemo ? 'نسخة المعاينة' : 'النظام التجاري المتكامل'}
              </p>
            </div>
          </div>

          <div className="header-actions">
            {/* Active Employee / Role Switcher */}
            <div className="employee-switcher" title="الموظف النشط والصلاحيات">
              <UserCheck size={15} />
              <select
                aria-label="الموظف النشط"
                className="select select-compact"
                value={activeEmployee?.id ?? ''}
                onChange={(e) => onSelectActiveEmployee(e.target.value)}
              >
                {employees
                  .filter((emp) => emp.active)
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.jobTitle} — {ROLE_GROUP_LABELS[emp.roleGroup].label})
                    </option>
                  ))}
              </select>
            </div>

            {showNewDocBtn && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onNewDocument}
                title="إنشاء مستند جديد نظيف"
              >
                <FilePlus2 size={16} />
                <span>
                  {activeSection === 'quotes'
                    ? 'عرض جديد'
                    : activeSection === 'returns'
                      ? 'مرتجع جديد'
                      : 'فاتورة جديدة'}
                </span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-ghost icon-btn"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              aria-label={theme === 'dark' ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>

        {/* Main Navigation Bar */}
        <nav className="app-nav-wrap" aria-label="الأقسام الرئيسية">
          <div className="app-nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`app-nav-btn ${isActive ? 'active' : ''} ${
                    item.locked ? 'is-locked' : ''
                  }`}
                  onClick={() => onSelectSection(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                  {item.locked && <Lock size={12} className="nav-lock-icon" />}
                  {typeof item.badge === 'number' && (
                    <span className="nav-alert-badge num">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>
    </>
  );
}
