import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Eye, History, PenLine, Printer } from 'lucide-react';
import { CustomersSection } from './components/CustomersSection';
import { Header } from './components/Header';
import { InventorySection } from './components/InventorySection';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicePreview } from './components/InvoicePreview';
import { PrintDocument } from './components/PrintDocument';
import { ProductsSection } from './components/ProductsSection';
import { ReturnsSectionHeader } from './components/ReturnsSection';
import { SavedDocuments } from './components/SavedDocuments';
import { SettingsSection } from './components/SettingsSection';
import { Toast } from './components/Toast';
import {
  APP_NAME_AR,
  DEMO_MAX_SAVED_DOCS,
  buildAutoDocNumber,
  createDemoSampleDocument,
  createDemoSampleQuote,
  createEmptyDocument,
  createId,
  createSampleCustomers,
  createSampleProducts,
  getNowTime24,
  getTodayIsoDate,
  swapDocNumberPrefix,
} from './constants/defaults';
import type {
  AppEdition,
  AppSection,
  Customer,
  DocumentCounters,
  DocumentType,
  Employee,
  InventoryLog,
  InvoiceDocument,
  PermissionsConfig,
  Product,
  StoreIdentity,
  ThemeMode,
} from './types/invoice';
import {
  buildWhatsAppDirectUrl,
  buildWhatsAppSummary,
  copyTextToClipboard,
  downloadTextFile,
} from './utils/exporters';
import { formatMoney } from './utils/formatters';
import {
  adjustProductStock,
  applyDocumentStockChange,
} from './utils/inventoryEngine';
import {
  calculateInvoiceTotals,
  convertQuoteToInvoice,
  createReturnFromInvoice,
  getDocumentWording,
  isInvoiceType,
} from './utils/invoiceEngine';
import { canPerform } from './utils/permissions';
import { triggerIsolatedPrint } from './utils/printDocument';
import {
  buildBackupJson,
  loadActiveEmployeeId,
  loadCounters,
  loadCustomers,
  loadDraftDocument,
  loadEmployees,
  loadInventoryLogs,
  loadPermissions,
  loadProducts,
  loadSavedDocuments,
  loadStoreIdentity,
  loadTheme,
  parseBackupJson,
  saveActiveEmployeeId,
  saveCounters,
  saveCustomers,
  saveDraftDocument,
  saveEmployees,
  saveInventoryLogs,
  savePermissions,
  saveProducts,
  saveSavedDocuments,
  saveStoreIdentity,
  saveTheme,
} from './utils/storage';

interface AppProps {
  edition?: AppEdition;
}

type MobileTab = 'editor' | 'preview' | 'history';

export function App({ edition = 'pro' }: AppProps) {
  const isDemo = edition === 'demo';
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme(edition));
  const [identity, setIdentity] = useState<StoreIdentity>(() =>
    loadStoreIdentity(edition),
  );
  const [counters, setCounters] = useState<DocumentCounters>(() =>
    loadCounters(edition),
  );
  const [doc, setDoc] = useState<InvoiceDocument>(() =>
    loadDraftDocument(edition, loadStoreIdentity(edition)),
  );
  const [savedDocs, setSavedDocs] = useState<InvoiceDocument[]>(() =>
    loadSavedDocuments(edition, loadStoreIdentity(edition)),
  );
  const [customers, setCustomers] = useState<Customer[]>(() =>
    loadCustomers(edition),
  );
  const [products, setProducts] = useState<Product[]>(() =>
    loadProducts(edition),
  );
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>(() =>
    loadInventoryLogs(edition),
  );
  const [employees, setEmployees] = useState<Employee[]>(() =>
    loadEmployees(edition),
  );
  const [permissions, setPermissions] = useState<PermissionsConfig>(() =>
    loadPermissions(edition),
  );
  const [activeEmployeeId, setActiveEmployeeId] = useState<string>(() =>
    loadActiveEmployeeId(edition, loadEmployees(edition)),
  );

  const [activeSection, setActiveSection] = useState<AppSection>('invoices');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('editor');
  const [isPrinting, setIsPrinting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isPrintingRef = useRef(false);

  const activeEmployee = useMemo(
    () =>
      employees.find((e) => e.id === activeEmployeeId) ??
      employees.find((e) => e.active) ??
      employees[0],
    [employees, activeEmployeeId],
  );

  const canEditPrices = canPerform(permissions, activeEmployee, 'editPrices');
  const canApplyDiscount = canPerform(permissions, activeEmployee, 'applyDiscount');
  const canManageReturns = canPerform(permissions, activeEmployee, 'manageReturns');
  const canManageCustomers = canPerform(
    permissions,
    activeEmployee,
    'manageCustomers',
  );
  const canManageProducts = canPerform(
    permissions,
    activeEmployee,
    'manageProducts',
  );
  const canManageInventory = canPerform(
    permissions,
    activeEmployee,
    'manageInventory',
  );
  const canManageSettings = canPerform(
    permissions,
    activeEmployee,
    'manageSettings',
  );
  const canViewReports = canPerform(permissions, activeEmployee, 'viewReports');
  const canDeleteDocuments = canPerform(
    permissions,
    activeEmployee,
    'deleteDocuments',
  );

  const lowStockAlertCount = useMemo(
    () => products.filter((p) => p.stockQuantity <= p.minStockAlert).length,
    [products],
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme, edition);
  }, [theme, edition]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', identity.accent);
    saveStoreIdentity(identity, edition);
  }, [identity, edition]);

  useEffect(() => {
    saveCounters(counters, edition);
  }, [counters, edition]);

  useEffect(() => {
    saveDraftDocument(doc, edition);
  }, [doc, edition]);

  useEffect(() => {
    saveSavedDocuments(savedDocs, edition);
  }, [savedDocs, edition]);

  useEffect(() => {
    saveCustomers(customers, edition);
  }, [customers, edition]);

  useEffect(() => {
    saveProducts(products, edition);
  }, [products, edition]);

  useEffect(() => {
    saveInventoryLogs(inventoryLogs, edition);
  }, [inventoryLogs, edition]);

  useEffect(() => {
    saveEmployees(employees, edition);
  }, [employees, edition]);

  useEffect(() => {
    savePermissions(permissions, edition);
  }, [permissions, edition]);

  useEffect(() => {
    saveActiveEmployeeId(activeEmployeeId, edition);
  }, [activeEmployeeId, edition]);

  const totals = useMemo(() => calculateInvoiceTotals(doc), [doc]);
  const wording = useMemo(
    () => getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate),
    [doc.docType, doc.vatEnabled, doc.vatRate],
  );

  const isEditingSaved = useMemo(
    () => Boolean(editingId && savedDocs.some((d) => d.id === editingId)),
    [editingId, savedDocs],
  );

  const startFreshDocForType = useCallback(
    (nextType: DocumentType) => {
      const seq = counters[nextType];
      const nextNum = buildAutoDocNumber(nextType, seq);
      setCounters((prev) => ({ ...prev, [nextType]: seq + 1 }));
      setDoc(
        createEmptyDocument(
          nextType,
          nextNum,
          identity,
          getTodayIsoDate(),
          getNowTime24(),
        ),
      );
      setEditingId(null);
      setMobileTab('editor');
    },
    [counters, identity],
  );

  const handleSelectSection = (section: AppSection) => {
    setActiveSection(section);
    if (section === 'invoices' && !isInvoiceType(doc.docType)) {
      startFreshDocForType('tax_invoice');
    } else if (section === 'quotes' && doc.docType !== 'quote') {
      startFreshDocForType('quote');
    } else if (section === 'returns' && doc.docType !== 'return') {
      startFreshDocForType('return');
    }
  };

  const handleSwitchInvoiceSubtype = (
    nextType: 'tax_invoice' | 'simplified_invoice',
  ) => {
    if (doc.docType === nextType) return;
    setDoc((prev) => ({
      ...prev,
      docType: nextType,
      docNumber: swapDocNumberPrefix(prev.docNumber, nextType),
      updatedAt: new Date().toISOString(),
    }));
    showToast(
      nextType === 'tax_invoice'
        ? 'تم التبديل إلى فاتورة ضريبية'
        : 'تم التبديل إلى فاتورة مبسطة',
    );
  };

  const handleRegenerateNumber = () => {
    const seq = counters[doc.docType];
    const nextNum = buildAutoDocNumber(doc.docType, seq);
    setCounters((prev) => ({ ...prev, [doc.docType]: seq + 1 }));
    setDoc((prev) => ({
      ...prev,
      docNumber: nextNum,
      updatedAt: new Date().toISOString(),
    }));
    showToast(`تم توليد الرقم الجديد: ${nextNum}`);
  };

  const handleNewDocument = () => {
    const targetType: DocumentType =
      activeSection === 'quotes'
        ? 'quote'
        : activeSection === 'returns'
          ? 'return'
          : isInvoiceType(doc.docType)
            ? doc.docType
            : 'tax_invoice';
    startFreshDocForType(targetType);
    const label = getDocumentWording(
      targetType,
      identity.defaultVatEnabled,
      identity.defaultVatRate,
    ).title;
    showToast(`تم إنشاء ${label} جديد`);
  };

  const handleFillDemoSample = () => {
    const sample = createDemoSampleDocument(getTodayIsoDate());
    const sampleQuote = createDemoSampleQuote(getTodayIsoDate());
    setDoc(sample);
    setSavedDocs([sample, sampleQuote]);
    setCustomers(createSampleCustomers());
    setProducts(createSampleProducts());
    setEditingId(null);
    setActiveSection('invoices');
    showToast('تمت استعادة البيانات التجريبية الكاملة بنجاح');
  };

  const handleIdentityChange = (nextIdentity: StoreIdentity) => {
    const currencyChanged =
      nextIdentity.defaultCurrency !== identity.defaultCurrency;
    const vatChanged =
      nextIdentity.defaultVatEnabled !== identity.defaultVatEnabled ||
      nextIdentity.defaultVatRate !== identity.defaultVatRate;

    setIdentity(nextIdentity);

    if (currencyChanged || vatChanged) {
      setDoc((prev) => ({
        ...prev,
        currency: currencyChanged ? nextIdentity.defaultCurrency : prev.currency,
        vatEnabled: vatChanged ? nextIdentity.defaultVatEnabled : prev.vatEnabled,
        vatRate: vatChanged ? nextIdentity.defaultVatRate : prev.vatRate,
      }));
    }
  };

  const handleSaveToHistory = () => {
    const nowIso = new Date().toISOString();
    const actorName = activeEmployee?.name ?? 'النظام';
    const existingSaved =
      isEditingSaved && editingId
        ? savedDocs.find((d) => d.id === editingId) ?? null
        : null;

    if (!existingSaved && isDemo && savedDocs.length >= DEMO_MAX_SAVED_DOCS) {
      showToast(
        `في نسخة المعاينة الحد الأقصى ${DEMO_MAX_SAVED_DOCS} مستندات محفوظة. احذف مستنداً لتوفير مساحة.`,
      );
      return;
    }

    const willApplyStock =
      isInvoiceType(doc.docType) || doc.docType === 'return';

    const docToSave: InvoiceDocument = {
      ...doc,
      id: existingSaved ? existingSaved.id : createId('saved'),
      stockApplied: willApplyStock,
      createdByEmployeeName: doc.createdByEmployeeName ?? actorName,
      items: doc.items.map((item) => ({ ...item })),
      updatedAt: nowIso,
    };

    const { updatedProducts, newLogs } = applyDocumentStockChange(
      products,
      docToSave,
      existingSaved,
      actorName,
    );

    if (newLogs.length > 0) {
      setProducts(updatedProducts);
      setInventoryLogs((prev) => [...newLogs, ...prev].slice(0, 300));
    }

    if (existingSaved) {
      setSavedDocs((prev) =>
        prev.map((item) => (item.id === existingSaved.id ? docToSave : item)),
      );
      showToast(
        newLogs.length > 0
          ? 'تم تحديث المستند وتعديل كميات المخزون تلقائياً'
          : 'تم تحديث المستند المحفوظ في السجل',
      );
    } else {
      setSavedDocs((prev) => [docToSave, ...prev]);
      setEditingId(docToSave.id);
      showToast(
        newLogs.length > 0
          ? `تم حفظ ${wording.title} وتحديث المخزون تلقائياً`
          : `تم حفظ ${wording.title} في السجل بنجاح`,
      );
    }
  };

  const handlePrint = (targetDoc: InvoiceDocument = doc) => {
    if (isPrintingRef.current) return;
    isPrintingRef.current = true;
    setIsPrinting(true);

    const targetTotals = calculateInvoiceTotals(targetDoc);
    triggerIsolatedPrint(
      {
        edition,
        identity,
        doc: targetDoc,
        totals: targetTotals,
      },
      () => {
        isPrintingRef.current = false;
        setIsPrinting(false);
      },
    );
  };

  const handleCopyWhatsApp = async (targetDoc: InvoiceDocument = doc) => {
    const targetTotals = calculateInvoiceTotals(targetDoc);
    const text = buildWhatsAppSummary(targetDoc, targetTotals, identity, edition);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast('تم نسخ ملخص المستند بصيغة واتساب احترافية');
    } else {
      showToast('تعذر النسخ التلقائي — تأكد من صلاحية الحافظة');
    }
  };

  const handleOpenWhatsApp = () => {
    const text = buildWhatsAppSummary(doc, totals, identity, edition);
    const url = buildWhatsAppDirectUrl(doc.customerPhone, text);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleLoadSaved = (savedDoc: InvoiceDocument) => {
    setDoc({
      ...savedDoc,
      items: savedDoc.items.map((item) => ({ ...item })),
    });
    setEditingId(savedDoc.id);
    if (savedDoc.docType === 'quote') setActiveSection('quotes');
    else if (savedDoc.docType === 'return') setActiveSection('returns');
    else setActiveSection('invoices');
    setMobileTab('editor');
    showToast(`تم فتح المستند ${savedDoc.docNumber || ''} للتعديل`);
  };

  const handleDuplicateSaved = (savedDoc: InvoiceDocument) => {
    const seq = counters[savedDoc.docType];
    const nextNum = buildAutoDocNumber(savedDoc.docType, seq);
    setCounters((prev) => ({ ...prev, [savedDoc.docType]: seq + 1 }));
    setDoc({
      ...savedDoc,
      id: createId('doc'),
      docNumber: nextNum,
      issueDate: getTodayIsoDate(),
      issueTime: getNowTime24(),
      stockApplied: false,
      items: savedDoc.items.map((item) => ({ ...item, id: createId('item') })),
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
    if (savedDoc.docType === 'quote') setActiveSection('quotes');
    else if (savedDoc.docType === 'return') setActiveSection('returns');
    else setActiveSection('invoices');
    setMobileTab('editor');
    showToast(`تم إنشاء نسخة جديدة برقم ${nextNum}`);
  };

  const handleConvertQuoteToInvoice = (sourceQuote: InvoiceDocument = doc) => {
    const targetType: 'tax_invoice' | 'simplified_invoice' =
      sourceQuote.vatEnabled && sourceQuote.vatRate > 0
        ? 'tax_invoice'
        : 'simplified_invoice';
    const seq = counters[targetType];
    const nextNum = buildAutoDocNumber(targetType, seq);
    setCounters((prev) => ({ ...prev, [targetType]: seq + 1 }));

    const converted = convertQuoteToInvoice(
      sourceQuote,
      nextNum,
      targetType,
      getTodayIsoDate(),
      getNowTime24(),
      activeEmployee?.name,
    );

    setDoc(converted);
    setEditingId(null);
    setActiveSection('invoices');
    setMobileTab('editor');
    showToast(`تم تحويل عرض السعر إلى فاتورة برقم ${nextNum} (جاهزة للحفظ والطباعة)`);
  };

  const handleCreateReturnFromInvoice = (invoice: InvoiceDocument) => {
    if (!canManageReturns) {
      showToast('صلاحية إدارة المرتجعات مقفلة لهذا الحساب');
      return;
    }
    const seq = counters.return;
    const nextNum = buildAutoDocNumber('return', seq);
    setCounters((prev) => ({ ...prev, return: seq + 1 }));

    const returnDoc = createReturnFromInvoice(
      invoice,
      nextNum,
      getTodayIsoDate(),
      getNowTime24(),
      activeEmployee?.name,
    );

    setDoc(returnDoc);
    setEditingId(null);
    setActiveSection('returns');
    setMobileTab('editor');
    showToast(`تم إنشاء إشعار مرتجع ${nextNum} مرتبط بالفاتورة ${invoice.docNumber}`);
  };

  const handleDeleteSaved = (id: string) => {
    if (!canDeleteDocuments) {
      showToast('صلاحية حذف المستندات مقفلة لهذا الحساب');
      return;
    }
    setSavedDocs((prev) => prev.filter((d) => d.id !== id));
    if (editingId === id) {
      setEditingId(null);
    }
    showToast('تم حذف المستند من السجل');
  };

  const handleAdjustStock = (productId: string, delta: number, note: string) => {
    if (!canManageInventory) {
      showToast('صلاحية تعديل المخزون مقفلة');
      return;
    }
    const { updatedProducts, log } = adjustProductStock(
      products,
      productId,
      delta,
      note,
      activeEmployee?.name ?? 'النظام',
    );
    setProducts(updatedProducts);
    if (log) {
      setInventoryLogs((prev) => [log, ...prev].slice(0, 300));
      showToast(
        `تم تحديث مخزون "${log.productName}" إلى ${log.newQty}`,
      );
    }
  };

  const handleStartDocForCustomer = (
    customer: Customer,
    docType: 'tax_invoice' | 'quote',
  ) => {
    const seq = counters[docType];
    const nextNum = buildAutoDocNumber(docType, seq);
    setCounters((prev) => ({ ...prev, [docType]: seq + 1 }));
    const blank = createEmptyDocument(
      docType,
      nextNum,
      identity,
      getTodayIsoDate(),
      getNowTime24(),
    );
    setDoc({
      ...blank,
      customerId: customer.id,
      customerCode: customer.code,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerTaxNumber: customer.taxNumber,
      customerAddress: customer.address,
      customerPostalCode: customer.postalCode,
    });
    setEditingId(null);
    setActiveSection(docType === 'quote' ? 'quotes' : 'invoices');
    setMobileTab('editor');
    showToast(`تم تجهيز ${docType === 'quote' ? 'عرض سعر' : 'فاتورة'} للعميل ${customer.name}`);
  };

  const handleExportBackup = () => {
    const json = buildBackupJson(identity, savedDocs, counters, {
      customers,
      products,
      inventoryLogs,
      employees,
      permissions,
    });
    const filename = `AlFatoraAlThakiya_Backup_${getTodayIsoDate()}.json`;
    downloadTextFile(filename, json);
    showToast('تم تنزيل ملف النسخة الاحتياطية الكاملة بنجاح');
  };

  const handleImportBackup = (jsonText: string) => {
    try {
      const restored = parseBackupJson(jsonText);
      setIdentity(restored.identity);
      setSavedDocs(restored.savedDocuments);
      setCounters(restored.counters);
      if (restored.customers.length > 0) setCustomers(restored.customers);
      if (restored.products.length > 0) setProducts(restored.products);
      if (restored.inventoryLogs.length > 0) setInventoryLogs(restored.inventoryLogs);
      setEmployees(restored.employees);
      setPermissions(restored.permissions);
      setEditingId(null);
      showToast(
        `تمت استعادة ${restored.savedDocuments.length} مستند وإعدادات المتجر بنجاح`,
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر استيراد النسخة الاحتياطية',
      );
    }
  };

  const isDocWorkspace =
    activeSection === 'invoices' ||
    activeSection === 'quotes' ||
    activeSection === 'returns';

  const savedDefaultFilter =
    activeSection === 'quotes'
      ? 'quote'
      : activeSection === 'returns'
        ? 'return'
        : activeSection === 'invoices'
          ? 'invoices'
          : 'all';

  return (
    <div className="app-shell">
      <Header
        edition={edition}
        identity={identity}
        activeSection={activeSection}
        theme={theme}
        employees={employees}
        activeEmployee={activeEmployee}
        permissions={permissions}
        lowStockAlertCount={lowStockAlertCount}
        onSelectSection={handleSelectSection}
        onSelectActiveEmployee={(id) => {
          setActiveEmployeeId(id);
          const emp = employees.find((x) => x.id === id);
          if (emp) {
            showToast(`تم التبديل إلى الموظف: ${emp.name} (${emp.jobTitle})`);
          }
        }}
        onNewDocument={handleNewDocument}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        onFillDemoSample={handleFillDemoSample}
      />

      {/* Mobile Tab Switcher for document workspaces */}
      {isDocWorkspace && (
        <div className="mobile-tabs no-print">
          <div className="mobile-tabs-bar" role="tablist">
            <button
              type="button"
              className={`mobile-tab-btn ${mobileTab === 'editor' ? 'active' : ''}`}
              onClick={() => setMobileTab('editor')}
            >
              <PenLine size={15} />
              <span>المحرر</span>
            </button>
            <button
              type="button"
              className={`mobile-tab-btn ${mobileTab === 'preview' ? 'active' : ''}`}
              onClick={() => setMobileTab('preview')}
            >
              <Eye size={15} />
              <span>المعاينة A4</span>
            </button>
            <button
              type="button"
              className={`mobile-tab-btn ${mobileTab === 'history' ? 'active' : ''}`}
              onClick={() => setMobileTab('history')}
            >
              <History size={15} />
              <span>السجل ({savedDocs.length})</span>
            </button>
          </div>
        </div>
      )}

      <main className="main-container no-print">
        {isDocWorkspace && (
          <>
            {activeSection === 'returns' && (
              <ReturnsSectionHeader
                products={products}
                savedDocs={savedDocs}
                defaultCurrency={identity.defaultCurrency}
                canManageReturns={canManageReturns}
                onCreateReturnFromInvoice={handleCreateReturnFromInvoice}
                onNewBlankReturn={() => startFreshDocForType('return')}
              />
            )}

            {(activeSection !== 'returns' || canManageReturns) && (
              <div className="workspace-grid">
                <div className={mobileTab !== 'editor' ? 'mobile-hidden' : ''}>
                  <InvoiceEditor
                    doc={doc}
                    totals={totals}
                    customers={customers}
                    products={products}
                    canEditPrices={canEditPrices}
                    canApplyDiscount={canApplyDiscount}
                    onChange={(updater) =>
                      setDoc((prev) => ({
                        ...updater(prev),
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    onRegenerateNumber={handleRegenerateNumber}
                    onSwitchInvoiceSubtype={handleSwitchInvoiceSubtype}
                    onConvertQuoteToInvoice={() =>
                      handleConvertQuoteToInvoice(doc)
                    }
                    onNotify={showToast}
                  />
                </div>

                <div className={mobileTab !== 'preview' ? 'mobile-hidden' : ''}>
                  <InvoicePreview
                    edition={edition}
                    identity={identity}
                    doc={doc}
                    totals={totals}
                    isEditingSaved={isEditingSaved}
                    isPrinting={isPrinting}
                    onPrint={() => handlePrint(doc)}
                    onCopyWhatsApp={() => handleCopyWhatsApp(doc)}
                    onOpenWhatsApp={handleOpenWhatsApp}
                    onSaveDocument={handleSaveToHistory}
                    onConvertQuoteToInvoice={() =>
                      handleConvertQuoteToInvoice(doc)
                    }
                  />
                </div>
              </div>
            )}

            <div className={mobileTab !== 'history' ? 'mobile-hidden' : ''}>
              <SavedDocuments
                key={savedDefaultFilter}
                edition={edition}
                documents={savedDocs}
                editingId={editingId}
                defaultFilter={savedDefaultFilter}
                canManageReturns={canManageReturns}
                canDeleteDocuments={canDeleteDocuments}
                onLoadDocument={handleLoadSaved}
                onDuplicateDocument={handleDuplicateSaved}
                onPrintDocument={handlePrint}
                onCopyDocumentWhatsApp={handleCopyWhatsApp}
                onConvertQuoteToInvoice={handleConvertQuoteToInvoice}
                onCreateReturnFromInvoice={handleCreateReturnFromInvoice}
                onDeleteDocument={handleDeleteSaved}
              />
            </div>
          </>
        )}

        {activeSection === 'customers' && (
          <CustomersSection
            customers={customers}
            canManage={canManageCustomers}
            onAddCustomer={(c) => setCustomers((prev) => [c, ...prev])}
            onUpdateCustomer={(c) =>
              setCustomers((prev) =>
                prev.map((item) => (item.id === c.id ? c : item)),
              )
            }
            onDeleteCustomer={(id) => {
              setCustomers((prev) => prev.filter((c) => c.id !== id));
              showToast('تم حذف سجل العميل');
            }}
            onStartDocumentForCustomer={handleStartDocForCustomer}
            onNotify={showToast}
          />
        )}

        {activeSection === 'products' && (
          <ProductsSection
            products={products}
            defaultCurrency={identity.defaultCurrency}
            defaultVatRate={identity.defaultVatRate}
            canManage={canManageProducts}
            onAddProduct={(p) => setProducts((prev) => [p, ...prev])}
            onUpdateProduct={(p) =>
              setProducts((prev) =>
                prev.map((item) => (item.id === p.id ? p : item)),
              )
            }
            onDeleteProduct={(id) => {
              setProducts((prev) => prev.filter((p) => p.id !== id));
              showToast('تم حذف المنتج من السجل');
            }}
            onNotify={showToast}
          />
        )}

        {activeSection === 'inventory' && (
          <InventorySection
            products={products}
            logs={inventoryLogs}
            savedDocs={savedDocs}
            defaultCurrency={identity.defaultCurrency}
            canManage={canManageInventory}
            canViewReports={canViewReports}
            onAdjustStock={handleAdjustStock}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsSection
            edition={edition}
            identity={identity}
            employees={employees}
            activeEmployeeId={activeEmployee?.id ?? ''}
            permissions={permissions}
            canManageSettings={canManageSettings}
            onChangeIdentity={handleIdentityChange}
            onSaveEmployee={(emp) => {
              setEmployees((prev) => {
                const exists = prev.some((x) => x.id === emp.id);
                return exists
                  ? prev.map((x) => (x.id === emp.id ? emp : x))
                  : [...prev, emp];
              });
            }}
            onDeleteEmployee={(id) => {
              setEmployees((prev) => prev.filter((e) => e.id !== id));
              if (activeEmployeeId === id) {
                setActiveEmployeeId('emp_owner');
              }
              showToast('تم حذف الموظف');
            }}
            onSelectActiveEmployee={(id) => {
              setActiveEmployeeId(id);
              const emp = employees.find((x) => x.id === id);
              if (emp) {
                showToast(`تم تفعيل حساب: ${emp.name}`);
              }
            }}
            onChangePermissions={setPermissions}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Mobile Sticky Bottom Total Bar */}
      {isDocWorkspace && (
        <div className="mobile-sticky-bar no-print">
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {wording.totalLabel}
            </div>
            <div className="num" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              {formatMoney(totals.grandTotal, doc.currency)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-whatsapp btn-sm"
              onClick={() => handleCopyWhatsApp(doc)}
            >
              <Copy size={14} />
              <span>واتساب</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isPrinting}
              onClick={() => handlePrint(doc)}
            >
              <Printer size={14} />
              <span>طباعة A4</span>
            </button>
          </div>
        </div>
      )}

      <footer className="app-footer no-print">
        {APP_NAME_AR} — {identity.storeName} • نظام الفواتير وعروض الأسعار والمرتجعات والمخزون (يعمل محلياً بدون إنترنت)
      </footer>

      <PrintDocument
        edition={edition}
        identity={identity}
        doc={doc}
        totals={totals}
      />

      <Toast message={toast} />
    </div>
  );
}
