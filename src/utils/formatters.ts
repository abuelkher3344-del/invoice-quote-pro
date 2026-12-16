import { CURRENCIES } from '../constants/defaults';
import type { CurrencyCode } from '../types/invoice';

const ARABIC_INDIC_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function normalizeNumericInput(raw: string): string {
  let result = '';
  let hasDot = false;

  for (const ch of raw) {
    if (ch in ARABIC_INDIC_DIGITS) {
      result += ARABIC_INDIC_DIGITS[ch];
    } else if (ch >= '0' && ch <= '9') {
      result += ch;
    } else if ((ch === '.' || ch === '٫' || ch === ',') && !hasDot) {
      result += '.';
      hasDot = true;
    }
  }

  return result;
}

export function parseSafeNumber(raw: string | number): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return raw;
  }
  const normalized = normalizeNumericInput(raw);
  if (!normalized || normalized === '.') return 0;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function roundCurrency(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const safeDecimals = Math.max(0, Math.min(6, Math.floor(decimals)));
  const factor = 10 ** safeDecimals;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatNumber(value: number, minDecimals = 0, maxDecimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: Math.max(minDecimals, maxDecimals),
  }).format(safe);
}

export function formatMoney(amount: number, currencyCode: CurrencyCode): string {
  const meta = CURRENCIES[currencyCode] ?? CURRENCIES.SAR;
  const safe = roundCurrency(amount, meta.decimals);
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(safe);

  if (meta.code === 'USD') {
    return `${meta.symbol}${formatted}`;
  }
  return `${formatted} ${meta.symbol}`;
}

export function formatDisplayDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  if (!trimmed) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function getCurrentTime24(now: Date = new Date()): string {
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatEnglishDateTime(isoDate: string, time24?: string): string {
  const datePart = formatDisplayDate(isoDate);
  const trimmedTime = (time24 ?? '').trim();
  if (!trimmedTime) return datePart;

  const match = /^(\d{1,2}):(\d{2})/.exec(trimmedTime);
  if (!match) return `${datePart} | ${trimmedTime}`;

  const hour24 = Number(match[1]);
  const minute = match[2];
  if (!Number.isFinite(hour24) || hour24 < 0 || hour24 > 23) {
    return `${datePart} | ${trimmedTime}`;
  }
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${datePart} | ${String(hour12).padStart(2, '0')}:${minute} ${period}`;
}
