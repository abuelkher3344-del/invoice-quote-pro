import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import { formatDisplayDate, formatMoney, formatNumber } from './formatters';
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
    `التاريخ: ${formatDisplayDate(doc.issueDate)}`,
  ];

  if (doc.secondaryDate.trim()) {
    lines.push(`${wording.secondaryDateLabel}: ${formatDisplayDate(doc.secondaryDate)}`);
  }

  if (doc.customerName.trim() || doc.customerPhone.trim()) {
    lines.push('');
    lines.push('*بيانات العميل:*');
    if (doc.customerName.trim()) {
      lines.push(`• الاسم: ${doc.customerName.trim()}`);
    }
    if (doc.customerPhone.trim()) {
      lines.push(`• الجوال: ${doc.customerPhone.trim()}`);
    }
    if (doc.customerAddress.trim()) {
      lines.push(`• العنوان: ${doc.customerAddress.trim()}`);
    }
  }

  lines.push('');
  lines.push('*تفاصيل الأصناف:*');

  const activeItems = totals.items.filter(
    (item) => item.name.trim().length > 0 || item.lineTotal > 0,
  );

  if (activeItems.length === 0) {
    lines.push('• لم يتم إضافة أصناف بعد.');
  } else {
    activeItems.forEach((item, idx) => {
      const name = item.name.trim() || `صنف ${idx + 1}`;
      lines.push(
        `${idx + 1}. ${name} (${formatNumber(item.quantity, 0, 3)} × ${formatMoney(item.unitPrice, currency)}) = *${formatMoney(item.lineTotal, currency)}*`,
      );
    });
  }

  lines.push('');
  lines.push('*الملخص المالي:*');
  lines.push(`• المجموع الفرعي: ${formatMoney(totals.subtotal, currency)}`);

  if (totals.discountAmount > 0) {
    const discountLabel =
      doc.discountType === 'percent'
        ? `الخصم (${formatNumber(Math.min(100, doc.discountValue), 0, 2)}%)`
        : 'الخصم';
    lines.push(`• ${discountLabel}: - ${formatMoney(totals.discountAmount, currency)}`);
  }

  if (totals.shippingAmount > 0) {
    lines.push(`• الشحن والتوصيل: ${formatMoney(totals.shippingAmount, currency)}`);
  }

  if (doc.vatEnabled && doc.vatRate > 0) {
    lines.push(
      `• ضريبة القيمة المضافة (${formatNumber(doc.vatRate, 0, 2)}%): ${formatMoney(totals.vatAmount, currency)}`,
    );
  }

  lines.push(`• *${wording.totalLabel}: ${formatMoney(totals.grandTotal, currency)}*`);

  if (doc.notes.trim()) {
    lines.push('');
    lines.push(`*ملاحظات:* ${doc.notes.trim()}`);
  }

  if (identity.phone.trim()) {
    lines.push('');
    lines.push(`للتواصل: ${identity.phone.trim()}`);
  }

  if (edition === 'demo') {
    lines.push('_(تم الإنشاء عبر نسخة المعاينة التجريبية — InvoiceQuotePro)_');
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
  // Convert common local 05xxxxxxxx (Saudi) to 9665xxxxxxxx
  if (/^05\d{8}$/.test(digits)) {
    return `966${digits.slice(1)}`;
  }
  // Convert common local 01xxxxxxxxx (Egypt) to 201xxxxxxxxx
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

export function downloadTextFile(filename: string, content: string, mime = 'application/json;charset=utf-8;'): void {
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
