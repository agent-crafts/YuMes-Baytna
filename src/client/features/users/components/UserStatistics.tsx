import { Shield, UserCheck, UsersRound } from 'lucide-react';
import type { Locale } from '../../../i18n';
import { numberLocale } from '../../../utils/localized-numbers';
import type { Summary } from '../users.types';

export function UserStatistics({ locale, summary }: { locale: Locale; summary: Summary }) {
  const ar = locale === 'ar';
  const format = new Intl.NumberFormat(numberLocale(locale)).format;
  return (
    <div className="admin-user-stats">
        {([
          [UsersRound, ar ? 'إجمالي المستخدمين' : 'Total users', summary.total, 'total'],
          [UserCheck, ar ? 'الحسابات النشطة' : 'Active accounts', summary.active, 'active'],
          [Shield, ar ? 'مديرو التطبيق' : 'App admins', summary.admins, 'admins'],
        ] as const).map(([Icon, label, value, kind]) => <div className={'admin-user-stat ' + kind} key={kind}>
          <span className="admin-stat-icon"><Icon aria-hidden="true" /></span>
          <div><span>{label}</span><strong>{format(value)}</strong></div>
        </div>)}
      </div>
  );
}
