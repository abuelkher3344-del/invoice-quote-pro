import { CURRENCIES } from '../constants/defaults';
import type { CurrencyCode } from '../types/invoice';
import { roundCurrency } from './formatters';

interface CurrencyWordForms {
  singular: string;
  dual: string;
  plural: string;
  accusative: string;
  subSingular: string;
  subDual: string;
  subPlural: string;
  subAccusative: string;
}

const CURRENCY_WORDS: Record<CurrencyCode, CurrencyWordForms> = {
  SAR: {
    singular: 'ريال سعودي',
    dual: 'ريالان سعوديان',
    plural: 'ريالات سعودية',
    accusative: 'ريالاً سعودياً',
    subSingular: 'هللة',
    subDual: 'هللتان',
    subPlural: 'هللات',
    subAccusative: 'هللة',
  },
  AED: {
    singular: 'درهم إماراتي',
    dual: 'درهمان إماراتيان',
    plural: 'دراهم إماراتية',
    accusative: 'درهماً إماراتياً',
    subSingular: 'فلس',
    subDual: 'فلسان',
    subPlural: 'فلوس',
    subAccusative: 'فلساً',
  },
  KWD: {
    singular: 'دينار كويتي',
    dual: 'ديناران كويتيان',
    plural: 'دنانير كويتية',
    accusative: 'ديناراً كويتياً',
    subSingular: 'فلس',
    subDual: 'فلسان',
    subPlural: 'فلوس',
    subAccusative: 'فلساً',
  },
  QAR: {
    singular: 'ريال قطري',
    dual: 'ريالان قطريان',
    plural: 'ريالات قطرية',
    accusative: 'ريالاً قطرياً',
    subSingular: 'درهم',
    subDual: 'درهمان',
    subPlural: 'دراهم',
    subAccusative: 'درهماً',
  },
  EGP: {
    singular: 'جنيه مصري',
    dual: 'جنيهان مصريان',
    plural: 'جنيهات مصرية',
    accusative: 'جنيهاً مصرياً',
    subSingular: 'قرش',
    subDual: 'قرشان',
    subPlural: 'قروش',
    subAccusative: 'قرشاً',
  },
  USD: {
    singular: 'دولار أمريكي',
    dual: 'دولاران أمريكيان',
    plural: 'دولارات أمريكية',
    accusative: 'دولاراً أمريكياً',
    subSingular: 'سنت',
    subDual: 'سنتان',
    subPlural: 'سنتات',
    subAccusative: 'سنتاً',
  },
};

const ONES_MASC = [
  '',
  'واحد',
  'اثنان',
  'ثلاثة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'ثمانية',
  'تسعة',
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
];

const ONES_FEM = [
  '',
  'واحدة',
  'اثنتان',
  'ثلاث',
  'أربع',
  'خمس',
  'ست',
  'سبع',
  'ثمان',
  'تسع',
  'عشر',
  'إحدى عشرة',
  'اثنتا عشرة',
  'ثلاث عشرة',
  'أربع عشرة',
  'خمس عشرة',
  'ست عشرة',
  'سبع عشرة',
  'ثماني عشرة',
  'تسع عشرة',
];

const TENS = [
  '',
  'عشرة',
  'عشرون',
  'ثلاثون',
  'أربعون',
  'خمسون',
  'ستون',
  'سبعون',
  'ثمانون',
  'تسعون',
];

const HUNDREDS = [
  '',
  'مئة',
  'مئتان',
  'ثلاثمئة',
  'أربعمئة',
  'خمسمئة',
  'ستمئة',
  'سبعمئة',
  'ثمانمئة',
  'تسعمئة',
];

interface ScaleNames {
  singular: string;
  dual: string;
  plural: string;
  accusative: string;
}

const SCALES: ScaleNames[] = [
  { singular: '', dual: '', plural: '', accusative: '' },
  { singular: 'ألف', dual: 'ألفان', plural: 'آلاف', accusative: 'ألفاً' },
  { singular: 'مليون', dual: 'مليونان', plural: 'ملايين', accusative: 'مليوناً' },
  { singular: 'مليار', dual: 'ملياران', plural: 'مليارات', accusative: 'ملياراً' },
];

function convertThreeDigits(num: number, feminine = false): string {
  const n = Math.floor(num);
  if (n <= 0 || n >= 1000) return '';

  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;

  if (h > 0) {
    parts.push(HUNDREDS[h]);
  }

  if (rem > 0) {
    const onesTable = feminine ? ONES_FEM : ONES_MASC;
    if (rem < 20) {
      parts.push(onesTable[rem]);
    } else {
      const ones = rem % 10;
      const tens = Math.floor(rem / 10);
      if (ones > 0) {
        parts.push(`${onesTable[ones]} و${TENS[tens]}`);
      } else {
        parts.push(TENS[tens]);
      }
    }
  }

  return parts.join(' و');
}

export function integerToArabicWords(num: number, feminine = false): string {
  const clean = Math.floor(Math.max(0, num));
  if (clean === 0) return 'صفر';

  const groups: number[] = [];
  let temp = clean;
  while (temp > 0) {
    groups.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }

  const parts: string[] = [];
  for (let scaleIdx = groups.length - 1; scaleIdx >= 0; scaleIdx--) {
    const groupVal = groups[scaleIdx];
    if (groupVal === 0) continue;

    if (scaleIdx === 0) {
      parts.push(convertThreeDigits(groupVal, feminine));
      continue;
    }

    const scale = SCALES[scaleIdx];
    if (!scale) {
      parts.push(String(groupVal));
      continue;
    }

    if (groupVal === 1) {
      parts.push(scale.singular);
    } else if (groupVal === 2) {
      parts.push(scale.dual);
    } else if (groupVal >= 3 && groupVal <= 10) {
      parts.push(`${convertThreeDigits(groupVal, false)} ${scale.plural}`);
    } else {
      parts.push(`${convertThreeDigits(groupVal, false)} ${scale.accusative}`);
    }
  }

  return parts.join(' و');
}

function selectUnitWord(
  value: number,
  forms: { singular: string; dual: string; plural: string; accusative: string },
): string {
  if (value === 1) return forms.singular;
  if (value === 2) return forms.dual;
  const mod100 = value % 100;
  if (mod100 >= 3 && mod100 <= 10) return forms.plural;
  if (mod100 >= 11) return forms.accusative;
  return forms.singular;
}

export function amountToArabicWords(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCIES[currency] ?? CURRENCIES.SAR;
  const forms = CURRENCY_WORDS[meta.code] ?? CURRENCY_WORDS.SAR;

  if (!Number.isFinite(amount) || amount <= 0) {
    return `فقط صفر ${forms.singular} لا غير`;
  }

  const rounded = roundCurrency(amount, meta.decimals);
  const factor = 10 ** meta.decimals;
  const totalMinor = Math.round(rounded * factor);
  const major = Math.floor(totalMinor / factor);
  const minor = totalMinor % factor;

  const isSubunitFeminine = meta.code === 'SAR';
  const segments: string[] = [];

  if (major > 0) {
    const majorUnit = selectUnitWord(major, {
      singular: forms.singular,
      dual: forms.dual,
      plural: forms.plural,
      accusative: forms.accusative,
    });
    if (major === 1) {
      segments.push(`${majorUnit} واحد`);
    } else if (major === 2) {
      segments.push(majorUnit);
    } else {
      segments.push(`${integerToArabicWords(major, false)} ${majorUnit}`);
    }
  }

  if (minor > 0) {
    const subUnit = selectUnitWord(minor, {
      singular: forms.subSingular,
      dual: forms.subDual,
      plural: forms.subPlural,
      accusative: forms.subAccusative,
    });
    if (minor === 1) {
      segments.push(`${subUnit} ${isSubunitFeminine ? 'واحدة' : 'واحد'}`);
    } else if (minor === 2) {
      segments.push(subUnit);
    } else {
      segments.push(`${integerToArabicWords(minor, isSubunitFeminine)} ${subUnit}`);
    }
  }

  if (segments.length === 0) {
    return `فقط صفر ${forms.singular} لا غير`;
  }

  return `فقط ${segments.join(' و')} لا غير`;
}
