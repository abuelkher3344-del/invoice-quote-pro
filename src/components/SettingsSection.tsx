import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  ImagePlus,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Store,
  Trash2,
  Unlock,
  Upload,
  UserCog,
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  CURRENCY_LIST,
  DEFAULT_PERMISSIONS,
  JOB_TITLES,
  LOGO_SYMBOL_PRESETS,
  PERMISSION_LABELS,
  ROLE_GROUP_LABELS,
  createId,
} from '../constants/defaults';
import type {
  AppEdition,
  CurrencyCode,
  Employee,
  PermissionKey,
  PermissionsConfig,
  RoleGroup,
  StoreIdentity,
} from '../types/invoice';
import { compressLogoFile, isValidLogoDataUrl } from '../utils/imageLogo';
import { NumericInput } from './NumericInput';

interface SettingsSectionProps {
  edition: AppEdition;
  identity: StoreIdentity;
  employees: Employee[];
  activeEmployeeId: string;
  permissions: PermissionsConfig;
  canManageSettings: boolean;
  onChangeIdentity: (next: StoreIdentity) => void;
  onSaveEmployee: (emp: Employee) => void;
  onDeleteEmployee: (id: string) => void;
  onSelectActiveEmployee: (id: string) => void;
  onChangePermissions: (next: PermissionsConfig) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onNotify: (msg: string) => void;
}

type SettingsTab = 'merchant' | 'employees' | 'permissions';

export function SettingsSection({
  edition,
  identity,
  employees,
  activeEmployeeId,
  permissions,
  canManageSettings,
  onChangeIdentity,
  onSaveEmployee,
  onDeleteEmployee,
  onSelectActiveEmployee,
  onChangePermissions,
  onExportBackup,
  onImportBackup,
  onNotify,
}: SettingsSectionProps) {
  const [tab, setTab] = useState<SettingsTab>('merchant');
  const [uploading, setUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Employee form state
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);
  const [empCode, setEmpCode] = useState(
    () => `EMP-${String(employees.length + 1).padStart(3, '0')}`,
  );
  const [empName, setEmpName] = useState('');
  const [empJobTitle, setEmpJobTitle] = useState(JOB_TITLES[3]); // كاشير
  const [empRoleGroup, setEmpRoleGroup] = useState<RoleGroup>('cashier');
  const [empPhone, setEmpPhone] = useState('');
  const [empActive, setEmpActive] = useState(true);

  if (!canManageSettings) {
    return (
      <section className="card">
        <div className="empty-state" style={{ marginTop: 0 }}>
          <Lock size={24} style={{ marginBottom: 8 }} />
          <div>
            <strong>إعدادات المتجر والصلاحيات مقفلة لهذا الحساب</strong>
            <div style={{ marginTop: 6 }}>
              يرجى التبديل إلى حساب المالك أو المدير من القائمة العلوية لإدارة الإعدادات وفك الأقفال.
            </div>
          </div>
        </div>
      </section>
    );
  }

  const hasImageLogo =
    identity.logoType === 'image' && isValidLogoDataUrl(identity.logoImageDataUrl);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const dataUrl = await compressLogoFile(file);
      onChangeIdentity({
        ...identity,
        logoType: 'image',
        logoImageDataUrl: dataUrl,
      });
      onNotify('تم رفع وحفظ شعار المؤسسة بنجاح');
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

  const resetEmpForm = (nextLen = employees.length) => {
    setEditingEmpId(null);
    setEmpCode(`EMP-${String(nextLen + 1).padStart(3, '0')}`);
    setEmpName('');
    setEmpJobTitle(JOB_TITLES[3]);
    setEmpRoleGroup('cashier');
    setEmpPhone('');
    setEmpActive(true);
  };

  const handleEditEmployee = (emp: Employee) => {
    setEditingEmpId(emp.id);
    setEmpCode(emp.code);
    setEmpName(emp.name);
    setEmpJobTitle(emp.jobTitle);
    setEmpRoleGroup(emp.roleGroup);
    setEmpPhone(emp.phone);
    setEmpActive(emp.active);
  };

  const handleEmployeeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!empName.trim()) {
      onNotify('يرجى إدخال اسم الموظف');
      return;
    }
    const now = new Date().toISOString();
    const existing = editingEmpId
      ? employees.find((x) => x.id === editingEmpId)
      : undefined;

    const saved: Employee = {
      id: editingEmpId ?? createId('emp'),
      code: empCode.trim() || `EMP-${String(employees.length + 1).padStart(3, '0')}`,
      name: empName.trim(),
      jobTitle: empJobTitle,
      roleGroup: empRoleGroup,
      phone: empPhone.trim(),
      active: empActive,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    onSaveEmployee(saved);
    resetEmpForm(editingEmpId ? employees.length : employees.length + 1);
    onNotify(
      editingEmpId
        ? `تم تحديث / استبدال بيانات الموظف "${saved.name}"`
        : `تمت إضافة الموظف "${saved.name}" (${saved.jobTitle})`,
    );
  };

  const toggleRoleLock = (role: RoleGroup) => {
    const current = permissions[role];
    const nextLocked = !current.locked;
    onChangePermissions({
      ...permissions,
      [role]: {
        ...current,
        locked: nextLocked,
      },
    });
    onNotify(
      nextLocked
        ? `تم قفل / إيقاف صلاحيات: ${ROLE_GROUP_LABELS[role].label}`
        : `تم فتح صلاحيات: ${ROLE_GROUP_LABELS[role].label}`,
    );
  };

  const toggleRolePermission = (role: RoleGroup, perm: PermissionKey) => {
    const current = permissions[role];
    onChangePermissions({
      ...permissions,
      [role]: {
        ...current,
        permissions: {
          ...current.permissions,
          [perm]: !current.permissions[perm],
        },
      },
    });
  };

  return (
    <div className="section-stack">
      {/* Settings Sub-Tabs */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h2 className="card-title">
            <ShieldCheck size={19} />
            <span>الإعدادات الشاملة — التاجر، الموظفون، وأقفال الصلاحيات</span>
          </h2>

          <div className="pill-switch" role="tablist" aria-label="أقسام الإعدادات">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'merchant'}
              className={tab === 'merchant' ? 'active' : ''}
              onClick={() => setTab('merchant')}
            >
              <Store size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} />
              إعدادات التاجر
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'employees'}
              className={tab === 'employees' ? 'active' : ''}
              onClick={() => setTab('employees')}
            >
              <UserCog size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} />
              الموظفون والوظائف ({employees.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'permissions'}
              className={tab === 'permissions' ? 'active' : ''}
              onClick={() => setTab('permissions')}
            >
              <KeyRound size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} />
              قفل وفتح الصلاحيات
            </button>
          </div>
        </div>
      </section>

      {/* TAB 1: Merchant & Store Identity */}
      {tab === 'merchant' && (
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Store size={18} />
              <span>بيانات المؤسسة / التاجر وتذييل الفاتورة</span>
            </h3>
            <span className="items-meta-pill">
              {edition === 'demo' ? 'وضع المعاينة التفاعلي' : 'حفظ فوري محلي'}
            </span>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="store-name-input">اسم المؤسسة / المتجر التجاري</label>
              <input
                id="store-name-input"
                type="text"
                className="input"
                value={identity.storeName}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, storeName: e.target.value })
                }
              />
            </div>

            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="store-tagline-input">النشاط التجاري / الوصف المختصر</label>
              <input
                id="store-tagline-input"
                type="text"
                className="input"
                value={identity.tagline}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, tagline: e.target.value })
                }
              />
            </div>

            <div className="field field-full">
              <label>شعار المؤسسة (في منتصف ترويسة الفاتورة وعرض السعر)</label>
              <div className="logo-upload-box">
                <div className="logo-preview-thumb">
                  {hasImageLogo ? (
                    <img src={identity.logoImageDataUrl!} alt="معاينة الشعار" />
                  ) : (
                    <span>{identity.logoSymbol || '🧾'}</span>
                  )}
                </div>

                <div
                  style={{
                    flex: 1,
                    minWidth: 200,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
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
                      disabled={uploading}
                      onClick={() => logoInputRef.current?.click()}
                    >
                      <ImagePlus size={15} />
                      <span>{uploading ? 'جاري المعالجة...' : 'رفع شعار صورة'}</span>
                    </button>

                    {hasImageLogo && (
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={() =>
                          onChangeIdentity({
                            ...identity,
                            logoType: 'symbol',
                            logoImageDataUrl: null,
                          })
                        }
                      >
                        <Trash2 size={14} />
                        <span>استخدام الشعار الافتراضي</span>
                      </button>
                    )}
                  </div>

                  <div className="chip-row">
                    {LOGO_SYMBOL_PRESETS.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        className={`chip-btn ${
                          identity.logoType === 'symbol' &&
                          identity.logoSymbol === sym
                            ? 'active'
                            : ''
                        }`}
                        onClick={() =>
                          onChangeIdentity({
                            ...identity,
                            logoType: 'symbol',
                            logoSymbol: sym,
                          })
                        }
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="field">
              <label htmlFor="store-cr-input">السجل التجاري</label>
              <input
                id="store-cr-input"
                type="text"
                className="input ltr-input"
                value={identity.commercialRegister}
                onChange={(e) =>
                  onChangeIdentity({
                    ...identity,
                    commercialRegister: e.target.value,
                  })
                }
                placeholder="1010XXXXXX"
              />
            </div>

            <div className="field">
              <label htmlFor="store-tax-input">الرقم الضريبي للمنشأة</label>
              <input
                id="store-tax-input"
                type="text"
                className="input ltr-input"
                value={identity.taxNumber}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, taxNumber: e.target.value })
                }
                placeholder="300XXXXXXXXXXXX"
              />
            </div>

            <div className="field">
              <label htmlFor="store-phone-input">رقم الهاتف</label>
              <input
                id="store-phone-input"
                type="text"
                className="input ltr-input"
                value={identity.phone}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, phone: e.target.value })
                }
                placeholder="05XXXXXXXX"
              />
            </div>

            <div className="field">
              <label htmlFor="store-wa-input">رقم الواتساب</label>
              <input
                id="store-wa-input"
                type="text"
                className="input ltr-input"
                value={identity.whatsapp}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, whatsapp: e.target.value })
                }
                placeholder="9665XXXXXXXX"
              />
            </div>

            <div className="field">
              <label htmlFor="store-email-input">البريد الإلكتروني</label>
              <input
                id="store-email-input"
                type="email"
                className="input ltr-input"
                value={identity.email}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, email: e.target.value })
                }
                placeholder="info@company.sa"
              />
            </div>

            <div className="field">
              <label htmlFor="store-currency-select">العملة الافتراضية</label>
              <select
                id="store-currency-select"
                className="select"
                value={identity.defaultCurrency}
                onChange={(e) =>
                  onChangeIdentity({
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

            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="store-address-input">عنوان المتجر / المؤسسة</label>
              <input
                id="store-address-input"
                type="text"
                className="input"
                value={identity.address}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, address: e.target.value })
                }
                placeholder="المدينة — الحي — الشارع"
              />
            </div>

            <div className="field">
              <label>ضريبة القيمة المضافة الافتراضية (%)</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  className={`toggle-btn ${identity.defaultVatEnabled ? 'on' : ''}`}
                  onClick={() =>
                    onChangeIdentity({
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
                  onChange={(val) =>
                    onChangeIdentity({ ...identity, defaultVatRate: val })
                  }
                  ariaLabel="نسبة الضريبة الافتراضية"
                />
              </div>
            </div>

            <div className="field field-full">
              <label htmlFor="store-footer-note">نص تذييل الفاتورة وعرض السعر</label>
              <input
                id="store-footer-note"
                type="text"
                className="input"
                value={identity.footerNote}
                onChange={(e) =>
                  onChangeIdentity({ ...identity, footerNote: e.target.value })
                }
                placeholder="شكراً لتعاملكم معنا..."
              />
            </div>

            <div className="field field-full">
              <label>لون الهوية التجارية</label>
              <div className="accent-grid">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`accent-swatch ${
                      identity.accent === opt.id ? 'active' : ''
                    }`}
                    onClick={() =>
                      onChangeIdentity({ ...identity, accent: opt.id })
                    }
                  >
                    <span className="swatch-dot" style={{ background: opt.hex }} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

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
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              نسخ احتياطي واستعادة كاملة (JSON) للفواتير والعملاء والمنتجات والمخزون والموظفين:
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
        </section>
      )}

      {/* TAB 2: Employee Management */}
      {tab === 'employees' && (
        <>
          <section className="card">
            <div className="card-header">
              <h3 className="card-title">
                <UserCog size={18} />
                <span>
                  {editingEmpId
                    ? 'تعديل / استبدال بيانات الموظف'
                    : 'إضافة موظف جديد وتحديد وظيفته'}
                </span>
              </h3>
            </div>

            <form onSubmit={handleEmployeeSubmit} className="form-grid-3">
              <div className="field">
                <label htmlFor="emp-code">الرقم الوظيفي</label>
                <input
                  id="emp-code"
                  type="text"
                  className="input ltr-input"
                  value={empCode}
                  onChange={(e) => setEmpCode(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="emp-name">اسم الموظف *</label>
                <input
                  id="emp-name"
                  type="text"
                  className="input"
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="الاسم الكامل للموظف"
                />
              </div>

              <div className="field">
                <label htmlFor="emp-job-title">الوظيفة (قائمة جميع الوظائف)</label>
                <select
                  id="emp-job-title"
                  className="select"
                  value={empJobTitle}
                  onChange={(e) => setEmpJobTitle(e.target.value)}
                >
                  {JOB_TITLES.map((job) => (
                    <option key={job} value={job}>
                      {job}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="emp-role-group">مجموعة الصلاحية والأقفال</label>
                <select
                  id="emp-role-group"
                  className="select"
                  value={empRoleGroup}
                  onChange={(e) => setEmpRoleGroup(e.target.value as RoleGroup)}
                >
                  {(['owner', 'manager', 'cashier', 'staff'] as RoleGroup[]).map(
                    (rg) => (
                      <option key={rg} value={rg}>
                        {ROLE_GROUP_LABELS[rg].label}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div className="field">
                <label htmlFor="emp-phone">رقم الجوال</label>
                <input
                  id="emp-phone"
                  type="text"
                  className="input ltr-input"
                  value={empPhone}
                  onChange={(e) => setEmpPhone(e.target.value)}
                  placeholder="05XXXXXXXX"
                />
              </div>

              <div className="field">
                <label>حالة الحساب</label>
                <button
                  type="button"
                  className={`toggle-btn ${empActive ? 'on' : ''}`}
                  style={{ height: 40, justifyContent: 'center' }}
                  onClick={() => setEmpActive((v) => !v)}
                >
                  {empActive ? 'حساب نشط ✓' : 'حساب موقوف'}
                </button>
              </div>

              <div
                className="field field-full"
                style={{ flexDirection: 'row', gap: 10 }}
              >
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} />
                  <span>
                    {editingEmpId ? 'حفظ التعديل / الاستبدال' : 'إضافة الموظف'}
                  </span>
                </button>
                {editingEmpId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => resetEmpForm(employees.length)}
                  >
                    إلغاء
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="card">
            <div className="card-header">
              <h3 className="card-title">
                <span>فريق العمل والموظفون المسجلون</span>
                <span className="items-meta-pill num">{employees.length}</span>
              </h3>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الكود</th>
                    <th>الاسم</th>
                    <th>الوظيفة</th>
                    <th>مجموعة الصلاحية</th>
                    <th>الحالة</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => {
                    const isCurrent = emp.id === activeEmployeeId;
                    const roleLocked = permissions[emp.roleGroup]?.locked;
                    return (
                      <tr key={emp.id}>
                        <td>
                          <span className="code-pill num">{emp.code}</span>
                        </td>
                        <td>
                          <strong>{emp.name}</strong>
                          {isCurrent && (
                            <span className="saved-badge tax_invoice" style={{ marginRight: 6 }}>
                              نشط الآن
                            </span>
                          )}
                          {emp.phone && (
                            <div className="table-subtext num">{emp.phone}</div>
                          )}
                        </td>
                        <td>{emp.jobTitle}</td>
                        <td>
                          <span>{ROLE_GROUP_LABELS[emp.roleGroup].label}</span>
                          {roleLocked && (
                            <span className="perm-locked-pill" style={{ marginRight: 6 }}>
                              <Lock size={11} /> مقفل
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`stock-badge ${emp.active ? 'ok' : 'out'}`}
                          >
                            {emp.active ? 'مفعّل' : 'موقوف'}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            {emp.active && !isCurrent && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => onSelectActiveEmployee(emp.id)}
                              >
                                تشغيل بهذا الموظف
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleEditEmployee(emp)}
                              title="تعديل أو استبدال الموظف"
                            >
                              <Pencil size={13} />
                              <span>تعديل / استبدال</span>
                            </button>
                            {emp.id !== 'emp_owner' && employees.length > 1 && (
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                onClick={() => onDeleteEmployee(emp.id)}
                                title="حذف الموظف"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* TAB 3: Lock/Unlock Role & Section Permissions */}
      {tab === 'permissions' && (
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <KeyRound size={18} />
              <span>قفل وفتح الصلاحيات والأقسام (المالك، المدير، الكاشير، والموظفون)</span>
            </h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                onChangePermissions(DEFAULT_PERMISSIONS);
                onNotify('تمت استعادة الصلاحيات الافتراضية');
              }}
            >
              <RotateCcw size={14} />
              <span>إعادة ضبط الصلاحيات</span>
            </button>
          </div>

          <div className="permissions-grid">
            {(['owner', 'manager', 'cashier', 'staff'] as RoleGroup[]).map(
              (role) => {
                const roleMeta = ROLE_GROUP_LABELS[role];
                const roleSet = permissions[role];
                const isOwner = role === 'owner';

                return (
                  <article
                    key={role}
                    className={`perm-role-card ${roleSet.locked ? 'is-locked' : ''}`}
                  >
                    <div className="perm-role-head">
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.02rem' }}>
                          {roleMeta.label}
                        </h4>
                        <p className="table-subtext" style={{ margin: '3px 0 0' }}>
                          {roleMeta.description}
                        </p>
                      </div>

                      {!isOwner ? (
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            roleSet.locked ? 'btn-danger-soft' : 'btn-primary'
                          }`}
                          onClick={() => toggleRoleLock(role)}
                        >
                          {roleSet.locked ? <Lock size={14} /> : <Unlock size={14} />}
                          <span>
                            {roleSet.locked
                              ? role === 'manager'
                                ? 'موقوف (اضغط للفتح)'
                                : 'مقفل (اضغط للفتح)'
                              : role === 'manager'
                                ? 'مفتوح (إيقاف المدير)'
                                : 'مفتوح (قفل الدور)'}
                          </span>
                        </button>
                      ) : (
                        <span className="saved-badge tax_invoice">
                          صلاحية المالك الرئيسية
                        </span>
                      )}
                    </div>

                    <div className="perm-items-list">
                      {(Object.keys(PERMISSION_LABELS) as PermissionKey[]).map(
                        (permKey) => {
                          const permInfo = PERMISSION_LABELS[permKey];
                          const enabled = roleSet.permissions[permKey];
                          const disabledToggle =
                            isOwner && permKey === 'manageSettings';

                          return (
                            <div key={permKey} className="perm-item-row">
                              <div>
                                <div className="perm-item-title">
                                  {permInfo.label}
                                </div>
                                <div className="perm-item-desc">
                                  {permInfo.description}
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={disabledToggle || roleSet.locked}
                                className={`toggle-btn ${enabled ? 'on' : ''}`}
                                onClick={() => toggleRolePermission(role, permKey)}
                              >
                                {enabled ? (
                                  <>
                                    <Unlock size={12} /> مفتوح
                                  </>
                                ) : (
                                  <>
                                    <Lock size={12} /> مقفل
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        },
                      )}
                    </div>
                  </article>
                );
              },
            )}
          </div>
        </section>
      )}
    </div>
  );
}
