import { useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  ImagePlus,
  Lock,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  CURRENCY_LIST,
  LOGO_SYMBOL_PRESETS,
} from '../constants/defaults';
import type {
  AppEdition,
  CurrencyCode,
  StoreIdentity,
} from '../types/invoice';
import { compressLogoFile, isValidLogoDataUrl } from '../utils/imageLogo';
import { NumericInput } from './NumericInput';

interface StoreIdentityModalProps {
  open: boolean;
  edition: AppEdition;
  identity: StoreIdentity;
  onChange: (next: StoreIdentity) => void;
  onClose: () => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onNotify: (message: string) => void;
}

export function StoreIdentityModal({
  open,
  edition,
  identity,
  onChange,
  onClose,
  onExportBackup,
  onImportBackup,
  onNotify,
}: StoreIdentityModalProps) {
  const isDemo = edition === 'demo';
  const [uploading, setUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const dataUrl = await compressLogoFile(file);
      onChange({
        ...identity,
        logoType: 'image',
        logoImageDataUrl: dataUrl,
      });
      onNotify('تم رفع وحفظ شعار المتجر محلياً');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر تحميل الشعار');
    } finally {
      setUploading(false);
    }
  };

  const handleBackupImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="modal-backdrop no-print" onClick={onClose}>
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="identity-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="identity-modal-title" className="modal-title">
            إعدادات هوية المتجر / النشاط التجاري
          </h2>
          <button
            type="button"
            className="btn btn-ghost icon-btn"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        {isDemo && (
          <div className="lock-notice">
            <Lock size={14} style={{ verticalAlign: 'middle', marginLeft: 6 }} />
            في نسخة المعاينة التجريبية يتم قفل اسم المتجر والشعار وبيانات التواصل للنسخة الكاملة فقط.
            يمكنك تجربة تغيير العملة الافتراضية والضريبة ولون الهوية مباشرة.
          </div>
        )}

        <div className="form-grid">
          <div className="field field-full">
            <label htmlFor="store-name-input">
              <span>اسم المتجر / النشاط التجاري</span>
              {isDemo && <Lock size={13} />}
            </label>
            <input
              id="store-name-input"
              type="text"
              className="input"
              disabled={isDemo}
              value={identity.storeName}
              onChange={(e) => onChange({ ...identity, storeName: e.target.value })}
              placeholder="مثال: متجر الأصالة للتجارة"
            />
          </div>

          <div className="field field-full">
            <label htmlFor="store-tagline-input">الوصف المختصر أو النشاط (اختياري)</label>
            <input
              id="store-tagline-input"
              type="text"
              className="input"
              disabled={isDemo}
              value={identity.tagline}
              onChange={(e) => onChange({ ...identity, tagline: e.target.value })}
              placeholder="مثال: تجارة التجزئة والخدمات الرقمية"
            />
          </div>

          <div className="field field-full">
            <label>الشعار (رفع صورة محلية أو شعار رمزي/نصي)</label>
            <div className="logo-upload-box">
              <div className="logo-preview-thumb">
                {hasImageLogo ? (
                  <img src={identity.logoImageDataUrl!} alt="معاينة الشعار" />
                ) : (
                  <span>{identity.logoSymbol || '🧾'}</span>
                )}
              </div>

              <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    style={{ display: 'none' }}
                    onChange={handleLogoUpload}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={isDemo || uploading}
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <ImagePlus size={15} />
                    <span>{uploading ? 'جاري المعالجة...' : 'رفع شعار صورة'}</span>
                  </button>

                  {hasImageLogo && !isDemo && (
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={() =>
                        onChange({ ...identity, logoType: 'symbol', logoImageDataUrl: null })
                      }
                    >
                      <Trash2 size={14} />
                      <span>إزالة الصورة</span>
                    </button>
                  )}
                </div>

                <div className="chip-row">
                  {LOGO_SYMBOL_PRESETS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      disabled={isDemo}
                      className={`chip-btn ${
                        identity.logoType === 'symbol' && identity.logoSymbol === sym ? 'active' : ''
                      }`}
                      onClick={() =>
                        onChange({ ...identity, logoType: 'symbol', logoSymbol: sym })
                      }
                    >
                      {sym}
                    </button>
                  ))}
                  <input
                    type="text"
                    className="input"
                    style={{ width: 92, padding: '3px 8px', fontSize: '0.8rem' }}
                    maxLength={6}
                    disabled={isDemo}
                    value={identity.logoSymbol}
                    onChange={(e) =>
                      onChange({
                        ...identity,
                        logoType: 'symbol',
                        logoSymbol: e.target.value,
                      })
                    }
                    placeholder="أو حرفين"
                    aria-label="شعار نصي أو رمز مخصص"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="store-phone-input">رقم الجوال / التواصل</label>
            <input
              id="store-phone-input"
              type="text"
              className="input ltr-input"
              disabled={isDemo}
              value={identity.phone}
              onChange={(e) => onChange({ ...identity, phone: e.target.value })}
              placeholder="05XXXXXXXX"
            />
          </div>

          <div className="field">
            <label htmlFor="store-tax-input">الرقم الضريبي (اختياري)</label>
            <input
              id="store-tax-input"
              type="text"
              className="input ltr-input"
              disabled={isDemo}
              value={identity.taxNumber}
              onChange={(e) => onChange({ ...identity, taxNumber: e.target.value })}
              placeholder="300XXXXXXXXXXXX"
            />
          </div>

          <div className="field field-full">
            <label htmlFor="store-address-input">العنوان (المدينة / الحي / الشارع)</label>
            <input
              id="store-address-input"
              type="text"
              className="input"
              disabled={isDemo}
              value={identity.address}
              onChange={(e) => onChange({ ...identity, address: e.target.value })}
              placeholder="الرياض — حي العليا"
            />
          </div>

          <div className="field">
            <label htmlFor="store-currency-select">العملة الافتراضية</label>
            <select
              id="store-currency-select"
              className="select"
              value={identity.defaultCurrency}
              onChange={(e) =>
                onChange({
                  ...identity,
                  defaultCurrency: e.target.value as CurrencyCode,
                })
              }
            >
              {CURRENCY_LIST.map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.nameAr} ({cur.code} — {cur.symbol})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>ضريبة القيمة المضافة الافتراضية (%)</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className={`toggle-btn ${identity.defaultVatEnabled ? 'on' : ''}`}
                onClick={() =>
                  onChange({
                    ...identity,
                    defaultVatEnabled: !identity.defaultVatEnabled,
                  })
                }
              >
                {identity.defaultVatEnabled ? 'مفعلة' : 'معطلة'}
              </button>
              <NumericInput
                value={identity.defaultVatRate}
                max={100}
                disabled={!identity.defaultVatEnabled}
                onChange={(val) => onChange({ ...identity, defaultVatRate: val })}
                ariaLabel="نسبة الضريبة الافتراضية"
              />
            </div>
          </div>

          <div className="field field-full">
            <label>لون الهوية التجارية</label>
            <div className="accent-grid">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`accent-swatch ${identity.accent === opt.id ? 'active' : ''}`}
                  onClick={() => onChange({ ...identity, accent: opt.id })}
                >
                  <span className="swatch-dot" style={{ background: opt.hex }} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {!isDemo && (
          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              نسخ احتياطي واستعادة (JSON) لجميع الفواتير وإعدادات المتجر:
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onExportBackup}
              >
                <Download size={14} />
                <span>تصدير نسخة احتياطية</span>
              </button>
              <input
                ref={backupInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleBackupImport}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => backupInputRef.current?.click()}
              >
                <Upload size={14} />
                <span>استعادة نسخة</span>
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            حفظ وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
