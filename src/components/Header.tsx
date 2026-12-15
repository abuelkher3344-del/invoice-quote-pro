import {
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Moon,
  Sparkles,
  Store,
  Sun,
} from 'lucide-react';
import { DEMO_BANNER_TEXT } from '../constants/defaults';
import type {
  AppEdition,
  DocumentType,
  StoreIdentity,
  ThemeMode,
} from '../types/invoice';
import { isValidLogoDataUrl } from '../utils/imageLogo';

interface HeaderProps {
  edition: AppEdition;
  identity: StoreIdentity;
  docType: DocumentType;
  theme: ThemeMode;
  onSwitchDocType: (next: DocumentType) => void;
  onNewDocument: () => void;
  onOpenIdentity: () => void;
  onToggleTheme: () => void;
  onFillDemoSample: () => void;
}

export function Header({
  edition,
  identity,
  docType,
  theme,
  onSwitchDocType,
  onNewDocument,
  onOpenIdentity,
  onToggleTheme,
  onFillDemoSample,
}: HeaderProps) {
  const isDemo = edition === 'demo';
  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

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
              تعبئة فاتورة تجريبية كاملة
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
              <h1 className="brand-name">{identity.storeName}</h1>
              <p className="brand-sub">
                مولّد الفواتير وعروض الأسعار الاحترافي •{' '}
                {isDemo ? 'نسخة معاينة للعميل' : 'الإصدار التجاري الكامل'}
              </p>
            </div>
          </div>

          <div className="doc-mode-switch" role="tablist" aria-label="نوع المستند">
            <button
              type="button"
              role="tab"
              aria-selected={docType === 'invoice'}
              className={`doc-mode-btn ${docType === 'invoice' ? 'active' : ''}`}
              onClick={() => onSwitchDocType('invoice')}
            >
              <FileText size={16} />
              <span>فاتورة مبيعات</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={docType === 'quote'}
              className={`doc-mode-btn ${docType === 'quote' ? 'active' : ''}`}
              onClick={() => onSwitchDocType('quote')}
            >
              <FileSpreadsheet size={16} />
              <span>عرض سعر</span>
            </button>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onOpenIdentity}
            >
              <Store size={16} />
              <span>هوية المتجر</span>
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={onNewDocument}
              title="إنشاء مستند جديد نظيف"
            >
              <FilePlus2 size={16} />
              <span>{docType === 'quote' ? 'عرض جديد' : 'فاتورة جديدة'}</span>
            </button>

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
      </header>
    </>
  );
}
