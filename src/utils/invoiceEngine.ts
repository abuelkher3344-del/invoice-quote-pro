import { CURRENCIES } from '../constants/defaults';
import type {
  CalculatedLineItem,
  DocumentType,
  DocumentWording,
  InvoiceDocument,
  InvoiceTotals,
} from '../types/invoice';
import { roundCurrency } from './formatters';

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function calculateInvoiceTotals(doc: InvoiceDocument): InvoiceTotals {
  const meta = CURRENCIES[doc.currency] ?? CURRENCIES.SAR;
  const decimals = meta.decimals;

  const calculatedItems: CalculatedLineItem[] = doc.items.map((item) => {
    const qty = sanitizeNonNegative(item.quantity);
    const price = sanitizeNonNegative(item.unitPrice);
    const lineTotal = roundCurrency(qty * price, decimals);
    return {
      ...item,
      quantity: qty,
      unitPrice: price,
      lineTotal,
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
    calculatedItems.reduce((sum, item) => sum + item.lineTotal, 0),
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

  const afterDiscount = roundCurrency(Math.max(0, subtotal - discountAmount), decimals);
  const shippingAmount = roundCurrency(sanitizeNonNegative(doc.shippingFee), decimals);
  const taxableAmount = roundCurrency(afterDiscount + shippingAmount, decimals);

  const clampedVatRate = Math.min(100, sanitizeNonNegative(doc.vatRate));
  const vatAmount =
    doc.vatEnabled && clampedVatRate > 0
      ? roundCurrency(taxableAmount * (clampedVatRate / 100), decimals)
      : 0;

  const grandTotal = roundCurrency(taxableAmount + vatAmount, decimals);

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
      badgeTitle: 'عرض سعر رسمي',
      numberLabel: 'رقم العرض',
      dateLabel: 'تاريخ العرض',
      secondaryDateLabel: 'صالح حتى تاريخ',
      totalLabel: 'إجمالي عرض السعر',
      notesLabel: 'الشروط والملاحظات (مدة الصلاحية والتسليم)',
      notesPlaceholder: 'مثال: يسري هذا العرض لمدة 14 يوماً، والتسليم خلال 3 أيام عمل...',
      saveButtonLabel: 'حفظ عرض السعر',
      whatsappButtonLabel: 'نسخ عرض السعر للواتساب',
    };
  }

  const isTaxInvoice = vatEnabled && vatRate > 0;
  return {
    title: 'فاتورة مبيعات',
    badgeTitle: isTaxInvoice ? 'فاتورة مبيعات ضريبية' : 'فاتورة مبيعات',
    numberLabel: 'رقم الفاتورة',
    dateLabel: 'تاريخ الإصدار',
    secondaryDateLabel: 'تاريخ الاستحقاق',
    totalLabel: 'الإجمالي المستحق',
    notesLabel: 'ملاحظات وشروط الدفع والتسليم',
    notesPlaceholder: 'مثال: الدفع عند الاستلام أو تحويل بنكي، الاستبدال خلال 7 أيام...',
    saveButtonLabel: 'حفظ الفاتورة',
    whatsappButtonLabel: 'نسخ ملخص الفاتورة للواتساب',
  };
}
