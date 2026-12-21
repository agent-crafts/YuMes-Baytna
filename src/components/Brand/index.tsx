import type { Locale } from '../../client/i18n';

export function Brand({ locale = 'ar' }: { locale?: Locale }) {
  return (
    <div className="brand" dir="ltr">
      <svg className="brand-mark" viewBox="-4 -8 108 96" aria-hidden="true" focusable="false"><path fill="currentColor" d="M9 23C-3 15 7 0 18 7L45 24Q48 26 48 31V50Z" transform="translate(0 -2)"/><path fill="currentColor" d="M51 30Q51 26 55 23L84 5C94 -1 103 12 94 20L51 49Z"/><path fill="currentColor" d="M29 45L46 56V79Q46 85 40 82L29 75Q26 73 26 69V47Q26 43 29 45ZM55 54L91 29Q94 27 94 31V68Q94 73 90 76L79 82Q74 85 74 79V51Q74 48 71 50L56 60Q51 62 51 58Q51 56 55 54Z"/></svg>
      <span className="brand-name">YuMes</span>
      <span className="brand-product" lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>{locale === 'ar' ? 'بيتنا' : 'Baytna'}</span>
    </div>
  );
}
