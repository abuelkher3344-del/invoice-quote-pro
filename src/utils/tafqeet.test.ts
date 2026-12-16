import { describe, expect, it } from 'vitest';
import { amountToArabicWords, integerToArabicWords } from './tafqeet';

describe('Arabic Tafqeet (amountToArabicWords)', () => {
  it('converts integers cleanly across units, tens, hundreds, thousands, and millions', () => {
    expect(integerToArabicWords(0)).toBe('صفر');
    expect(integerToArabicWords(15)).toBe('خمسة عشر');
    expect(integerToArabicWords(345)).toBe('ثلاثمئة وخمسة وأربعون');
    expect(integerToArabicWords(1250)).toBe('ألف ومئتان وخمسون');
    expect(integerToArabicWords(2000)).toBe('ألفان');
    expect(integerToArabicWords(1000000)).toBe('مليون');
  });

  it('formats SAR amounts with halalas accurately', () => {
    expect(amountToArabicWords(0, 'SAR')).toBe('فقط صفر ريال سعودي لا غير');
    expect(amountToArabicWords(1, 'SAR')).toBe('فقط ريال سعودي واحد لا غير');
    expect(amountToArabicWords(2, 'SAR')).toBe('فقط ريالان سعوديان لا غير');
    expect(amountToArabicWords(1250.5, 'SAR')).toBe(
      'فقط ألف ومئتان وخمسون ريالاً سعودياً وخمسون هللة لا غير',
    );
    expect(amountToArabicWords(100.05, 'SAR')).toBe(
      'فقط مئة ريال سعودي وخمس هللات لا غير',
    );
  });

  it('handles 3-decimal KWD and USD cents', () => {
    expect(amountToArabicWords(12.345, 'KWD')).toContain('ديناراً كويتياً');
    expect(amountToArabicWords(12.345, 'KWD')).toContain('فلساً');
    expect(amountToArabicWords(99.25, 'USD')).toContain('دولاراً أمريكياً');
    expect(amountToArabicWords(99.25, 'USD')).toContain('سنتاً');
  });
});
