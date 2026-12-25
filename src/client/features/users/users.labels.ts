import type { AppRole } from '../../../shared/app-role';

export function userLabels(ar: boolean) {
  const roleLabel = (role: AppRole) => role === 'admin' ? (ar ? 'مدير التطبيق' : 'App admin') : (ar ? 'مستخدم' : 'User');
  const statusLabel = (active: boolean) => active ? (ar ? 'نشط' : 'Active') : (ar ? 'معطل' : 'Inactive');

  return { roleLabel, statusLabel };
}
