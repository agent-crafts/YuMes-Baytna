import type { Locale } from '../i18n';

const arabicDigitStart = 0x0660;

export function numberLocale(locale: Locale, regionalLocale: string = locale): string {
  return new Intl.Locale(regionalLocale, {
    numberingSystem: locale === 'ar' ? 'arab' : 'latn',
  }).toString();
}

export function localizeDigits(value: string, locale: Locale): string {
  return locale === 'ar'
    ? value.replace(/[0-9]/g, (digit) => String.fromCharCode(arabicDigitStart + Number(digit)))
    : value;
}
