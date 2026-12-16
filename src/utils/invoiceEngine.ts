import { CURRENCIES, createId } from '../constants/defaults';
import type {
  CalculatedLineItem,
  DocumentType,
  DocumentWording,
  InvoiceDocument,
  InvoiceTotals,
} from '../types/invoice';
import { roundCurrency } from './formatters';
import { amountToArabicWords } from './tafqeet';

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function calculateInvoiceTotals(doc: InvoiceDocument): InvoiceTotals {
  const meta = CURRENCIES[doc.currency] ?? CURRENCIES.SAR;
  const decimals = meta.decimals;
  const effectiveVatRate = doc.vatEnabled
    ? Math.min(100, sanitizeNonNegative(doc.vatRate))
    : 0;

  const calculatedItems: CalculatedLineItem[] = doc.items.map((item) => {
    const qty = sanitizeNonNegative(item.quantity);
    const price = sanitizeNonNegative(item.unitPrice);
    const unitPriceInclVat = roundCurrency(
      price * (1 + effectiveVatRate / 100),
      decimals,
    );
    const lineSubtotal = roundCurrency(qty * price, decimals);
    const lineVatAmount = roundCurrency(
      lineSubtotal * (effectiveVatRate / 100),
      decimals,
    );
    const lineTotalWithVat = roundCurrency(
      lineSubtotal + lineVatAmount,
      decimals,
    );

    return {
      ...item,
      itemCode: item.itemCode ?? '',
      quantity: qty,
      unitPrice: price,
      unitPriceInclVat,
      lineSubtotal,
      lineVatAmount,
      lineTotalWithVat,
      lineTotal: lineSubtotal,
    };
  });

  const validItemCount = calculatedItems.filter(
    (item) => item.name.trim().length > 0 || item.lineTotal > 0,
  ).length;

  const totalQuantity = roundCurrency(
    calculatedItems.reduce((sum, item) => sum + item.quantity, 0),
    3,
  );

  const subtotal = roundCurrency(
    calculatedItems.reduce((sum, item) => sum + item.lineSubtotal, 0),
    decimals,
  );

  let discountAmount = 0;
  let discountWasClamped = false;
  const rawDiscount = sanitizeNonNegative(doc.discountValue);

  if (doc.discountType === 'percent') {
    const clampedPct = Math.min(100, rawDiscount);
    discountWasClamped = rawDiscount > 100;
    discountAmount = roundCurrency(subtotal * (clampedPct / 100), decimals);
  } else {
    discountWasClamped = rawDiscount > subtotal && subtotal > 0;
    discountAmount = roundCurrency(Math.min(rawDiscount, subtotal), decimals);
  }

  const afterDiscount = roundCurrency(
    Math.max(0, subtotal - discountAmount),
    decimals,
  );
  const shippingAmount = roundCurrency(
    sanitizeNonNegative(doc.shippingFee),
    decimals,
  );
  const taxableAmount = roundCurrency(
    afterDiscount + shippingAmount,
    decimals,
  );

  const vatAmount =
    doc.vatEnabled && effectiveVatRate > 0
      ? roundCurrency(taxableAmount * (effectiveVatRate / 100), decimals)
      : 0;

  const grandTotal = roundCurrency(taxableAmount + vatAmount, decimals);
  const amountInWords = amountToArabicWords(grandTotal, doc.currency);

  return {
    items: calculatedItems,
    validItemCount,
    totalQuantity,
    subtotal,
    discountAmount,
    discountWasClamped,
    afterDiscount,
    shippingAmount,
    taxableAmount,
    vatAmount,
    grandTotal,
    amountInWords,
  };
}

export function getDocumentWording(
  docType: DocumentType,
  vatEnabled: boolean,
  vatRate: number,
): DocumentWording {
  if (docType === 'quote') {
    return {
      title: 'عرض سعر',
      badgeTitle: 'عرض سعر',
      numberLabel: 'رقم عرض السعر',
      dateLabel: 'تاريخ العرض',
      secondaryDateLabel: 'صالح حتى تاريخ',
      totalLabel: 'المجموع الكلي للعرض',
      notesLabel: 'الشروط والملاحظات (صلاحية العرض والتنفيذ)',
      notesPlaceholder:
        'مثال: يسري عرض السعر هذا لمدة 14 يوماً من تاريخه، والتسليم خلال 3 أيام عمل...',
      saveButtonLabel: 'حفظ عرض السعر',
      whatsappButtonLabel: 'نسخ عرض السعر للواتساب',
    };
  }

  if (docType === 'return') {
    return {
      title: 'إشعار مرتجع',
      badgeTitle: 'إشعار مرتجع',
      numberLabel: 'رقم المرتجع',
      dateLabel: 'تاريخ المرتجع',
      secondaryDateLabel: 'تاريخ الفاتورة الأصلية',
      totalLabel: 'صافي قيمة المرتجع',
      notesLabel: 'سبب المرتجع والملاحظات',
      notesPlaceholder:
        'مثال: إرجاع صنف غير مطابق أو تالف وإعادته للمخزون...',
      saveButtonLabel: 'حفظ إشعار المرتجع',
      whatsappButtonLabel: 'نسخ إشعار المرتجع للواتساب',
    };
  }

  if (docType === 'simplified_invoice') {
    return {
      title: 'فاتورة مبسطة',
      badgeTitle: 'فاتورة مبسطة',
      numberLabel: 'رقم الفاتورة',
      dateLabel: 'تاريخ الإصدار',
      secondaryDateLabel: 'تاريخ الاستحقاق',
      totalLabel: 'المجموع الكلي',
      notesLabel: 'ملاحظات الفاتورة وشروط الدفع',
      notesPlaceholder:
        'مثال: تم السداد نقداً أو عبر الشبكة، الاستبدال خلال 7 أيام...',
      saveButtonLabel: 'حفظ الفاتورة',
      whatsappButtonLabel: 'نسخ ملخص الفاتورة للواتساب',
    };
  }

  const isTaxActive = vatEnabled && vatRate > 0;
  return {
    title: isTaxActive ? 'فاتورة ضريبية' : 'فاتورة مبيعات',
    badgeTitle: isTaxActive ? 'فاتورة ضريبية' : 'فاتورة مبسطة',
    numberLabel: 'رقم الفاتورة',
    dateLabel: 'تاريخ الإصدار',
    secondaryDateLabel: 'تاريخ الاستحقاق',
    totalLabel: 'المجموع الكلي',
    notesLabel: 'ملاحظات وشروط الدفع والتسليم',
    notesPlaceholder:
      'مثال: الدفع تحويل بنكي أو مدى عند التسليم، الضمان مشمول...',
    saveButtonLabel: 'حفظ الفاتورة',
    whatsappButtonLabel: 'نسخ ملخص الفاتورة للواتساب',
  };
}

export function isInvoiceType(docType: DocumentType): boolean {
  return docType === 'tax_invoice' || docType === 'simplified_invoice';
}

export function convertQuoteToInvoice(
  quote: InvoiceDocument,
  nextInvoiceNumber: string,
  targetType: 'tax_invoice' | 'simplified_invoice',
  todayIso: string,
  time24: string,
  employeeName?: string,
): InvoiceDocument {
  return {
    ...quote,
    id: createId('doc'),
    docType: targetType,
    docNumber: nextInvoiceNumber,
    issueDate: todayIso,
    issueTime: time24,
    secondaryDate: '',
    referenceDocNumber: quote.docNumber,
    stockApplied: false,
    createdByEmployeeName: employeeName ?? quote.createdByEmployeeName,
    items: quote.items.map((item) => ({ ...item, id: createId('item') })),
    notes: quote.notes
      ? `${quote.notes}\n(محوّلة من عرض السعر رقم ${quote.docNumber})`
      : `محوّلة من عرض السعر رقم ${quote.docNumber}`,
    updatedAt: new Date().toISOString(),
  };
}

export function createReturnFromInvoice(
  invoice: InvoiceDocument,
  nextReturnNumber: string,
  todayIso: string,
  time24: string,
  employeeName?: string,
): InvoiceDocument {
  return {
    ...invoice,
    id: createId('doc'),
    docType: 'return',
    docNumber: nextReturnNumber,
    issueDate: todayIso,
    issueTime: time24,
    secondaryDate: invoice.issueDate,
    referenceDocNumber: invoice.docNumber,
    returnReason: 'مرتجع مبيعات',
    stockApplied: false,
    createdByEmployeeName: employeeName ?? invoice.createdByEmployeeName,
    items: invoice.items.map((item) => ({ ...item, id: createId('item') })),
    notes: `إشعار مرتجع مرتبط بالفاتورة رقم ${invoice.docNumber}`,
    updatedAt: new Date().toISOString(),
  };
}
