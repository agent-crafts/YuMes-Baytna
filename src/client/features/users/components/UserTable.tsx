import { MoreVertical, Search } from 'lucide-react';
import { PAGE_SIZES, type PageSize } from '../../../../shared/pagination';
import type { Locale } from '../../../i18n';
import { ResponsiveTable, type TableColumn } from '../../../components/ResponsiveTable';
import { Avatar } from '../../../components/AccountAvatar';
import { formatUserDisplayName } from '../../../utils/format-user-display-name';
import type { AppUser } from '../users.types';
import type { useUsers } from '../hooks/useUsers';
import { userLabels } from '../users.labels';

export function UserTable({ locale, state, openEditor }: { locale: Locale; state: ReturnType<typeof useUsers>; openEditor: (user: AppUser) => void }) {
  const ar = locale === 'ar';
  const { roleLabel, statusLabel } = userLabels(ar);
  const { search, setSearch, setPage, roleFilter, setRoleFilter, statusFilter, setStatusFilter, users, loading, pagination, failed, loadingMore, failedMore, loadMore, setPageSize } = state;
  const columns: TableColumn<AppUser>[] = [
    {
      key: 'identity', mobileHeaderFull: true,
      header: <label className="admin-column-filter">
        <span>{ar ? 'المستخدم' : 'User'}</span>
        <span className="admin-user-search"><Search aria-hidden="true" />
          <input value={search} onChange={event => { setSearch(event.target.value); setPage(1); }}
            placeholder={ar ? 'ابحث بالاسم أو البريد' : 'Search name or email'} maxLength={200} />
        </span>
      </label>,
      cell: user => <div className="admin-user-identity">
        <Avatar user={user} />
        <div className="admin-user-details"><strong><bdi>{formatUserDisplayName({ name: user.name })}</bdi></strong><span><bdi>{user.email}</bdi></span></div>
      </div>,
    },
    {
      key: 'role',
      header: <label className="admin-column-filter">
        <span>{ar ? 'الصلاحية' : 'Role'}</span>
        <select value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1); }}>
          <option value="all">{ar ? 'كل الأدوار' : 'All roles'}</option>
          <option value="admin">{roleLabel('admin')}</option>
          <option value="user">{roleLabel('user')}</option>
        </select>
      </label>,
      cell: user => <span className={'admin-user-pill role-' + user.appRole}>{roleLabel(user.appRole)}</span>,
    },
    {
      key: 'status',
      header: <label className="admin-column-filter">
        <span>{ar ? 'الحالة' : 'Status'}</span>
        <select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }}>
          <option value="all">{ar ? 'كل الحالات' : 'All statuses'}</option>
          <option value="true">{statusLabel(true)}</option>
          <option value="false">{statusLabel(false)}</option>
        </select>
      </label>,
      cell: user => <span className={'admin-user-pill ' + (user.isActive ? 'status-active' : 'status-inactive')}>
        <i />{statusLabel(user.isActive)}
      </span>,
    },
    {
      key: 'actions',
      cell: user => <button type="button" className="admin-user-more" aria-label={(ar ? 'إجراءات ' : 'Actions for ') + formatUserDisplayName({ name: user.name })} onClick={() => openEditor(user)}>
        <MoreVertical aria-hidden="true" />
      </button>,
    },
  ];

  return (
      <ResponsiveTable<AppUser>
        locale={locale}
        label={ar ? 'المستخدمون' : 'Users'}
        className="admin-user-table"
        columns={columns}
        rows={users}
        rowKey={user => user.id}
        columnTemplate="minmax(140px, 2fr) minmax(80px, 1fr) minmax(70px, .8fr) 36px"
        mobileLayout={{ columns: 'auto auto 1fr 36px', areas: '"identity identity identity actions" "role status . ."' }}
        loading={loading}
        empty={ar ? 'لا يوجد مستخدمون مطابقون.' : 'No matching users.'}
        pagination={pagination && !failed ? {
          ...pagination,
          sizes: PAGE_SIZES,
          onPageChange: setPage,
          onPageSizeChange: size => { setPageSize(size as PageSize); setPage(1); },
          loadingMore,
          failedMore,
          onLoadMore: loadMore,
          onMobileChange: mobile => setPage(mobile ? 1 : pagination.page),
        } : null}
      />

  );
}
