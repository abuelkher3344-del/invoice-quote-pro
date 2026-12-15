import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, History, PenLine, Printer, Copy } from 'lucide-react';
import { Header } from './components/Header';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicePreview } from './components/InvoicePreview';
import { PrintDocument } from './components/PrintDocument';
import { SavedDocuments } from './components/SavedDocuments';
import { StoreIdentityModal } from './components/StoreIdentityModal';
import { Toast } from './components/Toast';
import {
  DEMO_MAX_SAVED_DOCS,
  buildAutoDocNumber,
  createDemoSampleDocument,
  createEmptyDocument,
  createId,
  getTodayIsoDate,
  swapDocNumberPrefix,
} from './constants/defaults';
import type {
  AppEdition,
  DocumentCounters,
  DocumentType,
  InvoiceDocument,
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
import { calculateInvoiceTotals, getDocumentWording } from './utils/invoiceEngine';
import { triggerIsolatedPrint } from './utils/printDocument';
import {
  buildBackupJson,
  loadCounters,
  loadDraftDocument,
  loadSavedDocuments,
  loadStoreIdentity,
  loadTheme,
  parseBackupJson,
  saveCounters,
  saveDraftDocument,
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
  const [identity, setIdentity] = useState<StoreIdentity>(() => loadStoreIdentity(edition));
  const [counters, setCounters] = useState<DocumentCounters>(() => loadCounters(edition));
  const [doc, setDoc] = useState<InvoiceDocument>(() =>
    loadDraftDocument(edition, loadStoreIdentity(edition)),
  );
  const [savedDocs, setSavedDocs] = useState<InvoiceDocument[]>(() =>
    loadSavedDocuments(edition, loadStoreIdentity(edition)),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [identityOpen, setIdentityOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('editor');
  const [isPrinting, setIsPrinting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isPrintingRef = useRef(false);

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

  const totals = useMemo(() => calculateInvoiceTotals(doc), [doc]);
  const wording = useMemo(
    () => getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate),
    [doc.docType, doc.vatEnabled, doc.vatRate],
  );

  const isEditingSaved = useMemo(
    () => Boolean(editingId && savedDocs.some((d) => d.id === editingId)),
    [editingId, savedDocs],
  );

  const handleSwitchDocType = (nextType: DocumentType) => {
    if (doc.docType === nextType) return;
    setDoc((prev) => ({
      ...prev,
      docType: nextType,
      docNumber: swapDocNumberPrefix(prev.docNumber, nextType),
      updatedAt: new Date().toISOString(),
    }));
    showToast(
      nextType === 'quote'
        ? 'تم التحويل إلى وضع عرض السعر'
        : 'تم التحويل إلى وضع فاتورة المبيعات',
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
    const seq = counters[doc.docType];
    const nextNum = buildAutoDocNumber(doc.docType, seq);
    setCounters((prev) => ({ ...prev, [doc.docType]: seq + 1 }));
    setDoc(createEmptyDocument(doc.docType, nextNum, identity, getTodayIsoDate()));
    setEditingId(null);
    setMobileTab('editor');
    showToast(
      doc.docType === 'quote'
        ? 'تم إنشاء عرض سعر جديد نظيف'
        : 'تم إنشاء فاتورة جديدة نظيفة',
    );
  };

  const handleFillDemoSample = () => {
    const sample = createDemoSampleDocument(getTodayIsoDate());
    setDoc(sample);
    setEditingId(null);
    showToast('تمت تعبئة فاتورة تجريبية متكاملة للمعاينة');
  };

  const handleIdentityChange = (nextIdentity: StoreIdentity) => {
    const currencyChanged = nextIdentity.defaultCurrency !== identity.defaultCurrency;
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
    if (isEditingSaved && editingId) {
      const updatedDoc: InvoiceDocument = {
        ...doc,
        id: editingId,
        updatedAt: nowIso,
      };
      setSavedDocs((prev) =>
        prev.map((item) => (item.id === editingId ? updatedDoc : item)),
      );
      showToast('تم تحديث المستند المحفوظ في السجل');
      return;
    }

    if (isDemo && savedDocs.length >= DEMO_MAX_SAVED_DOCS) {
      showToast(
        `في نسخة المعاينة الحد الأقصى ${DEMO_MAX_SAVED_DOCS} مستندات في السجل. احذف مستنداً أو اطلب النسخة الكاملة.`,
      );
      return;
    }

    const newId = createId('saved');
    const savedCopy: InvoiceDocument = {
      ...doc,
      id: newId,
      items: doc.items.map((item) => ({ ...item })),
      updatedAt: nowIso,
    };

    setSavedDocs((prev) => [savedCopy, ...prev]);
    setEditingId(newId);
    showToast(
      doc.docType === 'quote'
        ? 'تم حفظ عرض السعر في السجل بنجاح'
        : 'تم حفظ الفاتورة في السجل بنجاح',
    );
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
      showToast('تم نسخ ملخص الفاتورة بصيغة واتساب احترافية');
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
      items: savedDoc.items.map((item) => ({ ...item, id: createId('item') })),
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
    setMobileTab('editor');
    showToast(`تم إنشاء نسخة جديدة برقم ${nextNum}`);
  };

  const handleDeleteSaved = (id: string) => {
    setSavedDocs((prev) => prev.filter((d) => d.id !== id));
    if (editingId === id) {
      setEditingId(null);
    }
    showToast('تم حذف المستند من السجل');
  };

  const handleExportBackup = () => {
    const json = buildBackupJson(identity, savedDocs, counters);
    const filename = `InvoiceQuotePro_Backup_${getTodayIsoDate()}.json`;
    downloadTextFile(filename, json);
    showToast('تم تنزيل ملف النسخة الاحتياطية بنجاح');
  };

  const handleImportBackup = (jsonText: string) => {
    try {
      const restored = parseBackupJson(jsonText);
      setIdentity(restored.identity);
      setSavedDocs(restored.savedDocuments);
      setCounters(restored.counters);
      setEditingId(null);
      showToast(`تمت استعادة ${restored.savedDocuments.length} مستند وهوية المتجر بنجاح`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر استيراد النسخة الاحتياطية');
    }
  };

  return (
    <div className="app-shell">
      <Header
        edition={edition}
        identity={identity}
        docType={doc.docType}
        theme={theme}
        onSwitchDocType={handleSwitchDocType}
        onNewDocument={handleNewDocument}
        onOpenIdentity={() => setIdentityOpen(true)}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onFillDemoSample={handleFillDemoSample}
      />

      {/* Mobile Tab Switcher */}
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

      <main className="main-container no-print">
        <div className="workspace-grid">
          <div className={mobileTab !== 'editor' ? 'mobile-hidden' : ''}>
            <InvoiceEditor
              doc={doc}
              totals={totals}
              onChange={(updater) =>
                setDoc((prev) => ({
                  ...updater(prev),
                  updatedAt: new Date().toISOString(),
                }))
              }
              onRegenerateNumber={handleRegenerateNumber}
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
            />
          </div>
        </div>

        <div className={mobileTab !== 'history' ? 'mobile-hidden' : ''}>
          <SavedDocuments
            edition={edition}
            documents={savedDocs}
            editingId={editingId}
            onLoadDocument={handleLoadSaved}
            onDuplicateDocument={handleDuplicateSaved}
            onPrintDocument={handlePrint}
            onCopyDocumentWhatsApp={handleCopyWhatsApp}
            onDeleteDocument={handleDeleteSaved}
          />
        </div>
      </main>

      {/* Mobile Sticky Bottom Total Bar */}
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
            <span>طباعة</span>
          </button>
        </div>
      </div>

      <footer className="app-footer no-print">
        {isDemo
          ? 'InvoiceQuotePro — نسخة معاينة تجريبية للعميل • تعمل بالكامل محلياً بدون إنترنت'
          : `${identity.storeName} — مولّد الفواتير وعروض الأسعار الاحترافي (InvoiceQuotePro) • يعمل بالكامل محلياً بدون إنترنت`}
      </footer>

      <PrintDocument
        edition={edition}
        identity={identity}
        doc={doc}
        totals={totals}
      />

      <StoreIdentityModal
        open={identityOpen}
        edition={edition}
        identity={identity}
        onChange={handleIdentityChange}
        onClose={() => setIdentityOpen(false)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onNotify={showToast}
      />

      <Toast message={toast} />
    </div>
  );
}
