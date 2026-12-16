import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import {
  formatEnglishDateTime,
  formatMoney,
  formatNumber,
} from './formatters';
import { getDocumentWording } from './invoiceEngine';

export function buildWhatsAppSummary(
  doc: InvoiceDocument,
  totals: InvoiceTotals,
  identity: StoreIdentity,
  edition: AppEdition = 'pro',
): string {
  const wording = getDocumentWording(doc.docType, doc.vatEnabled, doc.vatRate);
  const currency = doc.currency;

  const lines: string[] = [
    `*${identity.storeName}*`,
    `*${wording.badgeTitle}* — رقم: ${doc.docNumber.trim() || '—'}`,
    `التاريخ والوقت: ${formatEnglishDateTime(doc.issueDate, doc.issueTime)}`,
  ];

  if (doc.docType === 'return' && doc.referenceDocNumber?.trim()) {
    lines.push(`مرجع الفاتورة الأصلية: ${doc.referenceDocNumber.trim()}`);
  }

  if (doc.secondaryDate.trim()) {
    lines.push(
      `${wording.secondaryDateLabel}: ${formatEnglishDateTime(doc.secondaryDate)}`,
    );
  }

  if (
    doc.customerName.trim() ||
    doc.customerPhone.trim() ||
    doc.customerTaxNumber.trim()
  ) {
    lines.push('');
    lines.push('*بيانات العميل:*');
    if (doc.customerName.trim()) {
      lines.push(`• الاسم: ${doc.customerName.trim()}`);
    }
    if (doc.customerPhone.trim()) {
      lines.push(`• الهاتف: ${doc.customerPhone.trim()}`);
    }
    if (doc.customerTaxNumber.trim()) {
      lines.push(`• الرقم الضريبي: ${doc.customerTaxNumber.trim()}`);
    }
    if (doc.customerAddress.trim()) {
      lines.push(`• العنوان: ${doc.customerAddress.trim()}`);
    }
    if (doc.customerPostalCode.trim()) {
      lines.push(`• الرمز البريدي: ${doc.customerPostalCode.trim()}`);
    }
  }

  lines.push('');
  lines.push('*تفاصيل الأصناف:*');

  const activeItems = totals.items.filter(
    (item) => item.name.trim().length > 0 || item.lineTotalWithVat > 0,
  );

  if (activeItems.length === 0) {
    lines.push('• لم يتم إضافة أصناف بعد.');
  } else {
    activeItems.forEach((item, idx) => {
      const name = item.name.trim() || `صنف ${idx + 1}`;
      const codePart = item.itemCode.trim() ? `[${item.itemCode.trim()}] ` : '';
      lines.push(
        `${idx + 1}. ${codePart}${name} | الكمية: ${formatNumber(item.quantity, 0, 3)} | قبل الضريبة: ${formatMoney(item.lineSubtotal, currency)} | بالضريبة: *${formatMoney(item.lineTotalWithVat, currency)}*`,
      );
    });
  }

  lines.push('');
  lines.push('*ملخص الحسابات:*');
  lines.push(
    `• المجموع بدون الضريبة: ${formatMoney(totals.subtotal, currency)}`,
  );

  if (totals.discountAmount > 0) {
    const discountLabel =
      doc.discountType === 'percent'
        ? `الخصم (${formatNumber(Math.min(100, doc.discountValue), 0, 2)}%)`
        : 'الخصم';
    lines.push(
      `• ${discountLabel}: - ${formatMoney(totals.discountAmount, currency)}`,
    );
  }

  lines.push(
    `• المجموع بعد الخصم: ${formatMoney(totals.afterDiscount, currency)}`,
  );

  if (totals.shippingAmount > 0) {
    lines.push(
      `• الشحن والتوصيل: ${formatMoney(totals.shippingAmount, currency)}`,
    );
  }

  if (doc.vatEnabled && doc.vatRate > 0) {
    lines.push(
      `• قيمة الضريبة (${formatNumber(doc.vatRate, 0, 2)}%): ${formatMoney(totals.vatAmount, currency)}`,
    );
  }

  lines.push(
    `• *${wording.totalLabel}: ${formatMoney(totals.grandTotal, currency)}*`,
  );
  lines.push(`• *المبلغ كتابةً:* ${totals.amountInWords}`);

  if (doc.notes.trim()) {
    lines.push('');
    lines.push(`*ملاحظات:* ${doc.notes.trim()}`);
  }

  if (identity.phone.trim()) {
    lines.push('');
    lines.push(`للتواصل: ${identity.phone.trim()}`);
  }

  if (edition === 'demo') {
    lines.push('_(تم الإنشاء عبر نسخة المعاينة — تطبيق الفاتورة الذكية)_');
  } else {
    lines.push('_(تم الإنشاء عبر نظام الفاتورة الذكية)_');
  }

  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea copy (needed on file:// offline mode)
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) {
    return digits.slice(1).replace(/\D/g, '');
  }
  if (digits.startsWith('00')) {
    return digits.slice(2).replace(/\D/g, '');
  }
  if (/^05\d{8}$/.test(digits)) {
    return `966${digits.slice(1)}`;
  }
  if (/^01[0125]\d{8}$/.test(digits)) {
    return `2${digits}`;
  }
  return digits.replace(/\D/g, '');
}

export function buildWhatsAppDirectUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(message);
  if (normalized) {
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'application/json;charset=utf-8;',
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
