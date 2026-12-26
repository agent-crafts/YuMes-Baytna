import { Check, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import type { FamilyRequest } from '../../../../shared/contracts/requests';
import type { Locale } from '../../../i18n';
import { formatUserDisplayName } from '../../../utils/format-user-display-name';
import { units } from '../request-copy';

export function RequestCard({
  item,
  categoryName,
  currentUserId,
  locale,
  busy,
  t,
  onAction,
  onEdit,
  onConfirmDelete,
}: {
  item: FamilyRequest;
  categoryName?: string;
  currentUserId: string;
  locale: Locale;
  busy: boolean;
  t: (en: string, ar: string) => string;
  onAction: (action: 'purchase') => void;
  onEdit: () => void;
  onConfirmDelete: () => void;
}) {
  const canEdit = item.status === 'open' && item.requestedById === currentUserId;
  const statusLabel = item.status === 'open' ? t('New', 'جديد') : t('Purchased', 'تم الشراء');
  const unitLabel =
    units.find((unit) => unit[0] === item.unit)?.[locale === 'ar' ? 2 : 1] ?? item.unit;
  const requesterName = formatUserDisplayName({ name: item.requestedByName });
  const createdDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
    item.createdAt * 1000,
  );
  const moreLabel = t('More actions', 'المزيد');

  return (
    <>
      <div className="family-row-actions entity-request-actions">
        {item.status === 'open' && (
          <button
            type="button"
            className="family-primary"
            disabled={busy}
            aria-label={t('Mark as purchased', 'اشتريته')}
            title={t('Mark as purchased', 'اشتريته')}
            onClick={() => onAction('purchase')}
          >
            <Check size={18} aria-hidden="true" />
          </button>
        )}
        {canEdit && (
          <>
            <button
              type="button"
              disabled={busy}
              aria-label={t('Edit', 'تعديل') + ' ' + item.title}
              onClick={onEdit}
            >
              <Pencil size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="family-remove"
              disabled={busy}
              aria-label={t('Delete', 'حذف') + ' ' + item.title}
              onClick={onConfirmDelete}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="request-mobile-row">
        <div className="request-mobile-info">
          <div className="request-mobile-primary">
            <strong>
              <bdi>{item.title}</bdi>
            </strong>
          </div>
          <div className="request-mobile-meta">
            <span className="family-role request-quantity-badge request-mobile-quantity">
              <strong>{item.quantity}</strong>
              <span>{unitLabel}</span>
            </span>
            {categoryName && (
              <span className="family-role request-mobile-category">{categoryName}</span>
            )}
          </div>
        </div>
        <div className="request-mobile-actions">
          <div className="request-mobile-action-buttons">
            {item.status === 'purchased' && (
              <span className={'family-role entity-request-status ' + item.status}>
                {statusLabel}
              </span>
            )}
            {item.status === 'open' && (
              <button
                type="button"
                className="family-primary request-mobile-purchase"
                disabled={busy}
                aria-label={t('Mark as purchased', 'اشتريته')}
                title={t('Mark as purchased', 'اشتريته')}
                onClick={() => onAction('purchase')}
              >
                <Check size={16} aria-hidden="true" />
              </button>
            )}
            {canEdit && (
              <details className="request-mobile-menu">
                <summary aria-label={moreLabel} title={moreLabel}>
                  <MoreVertical size={18} aria-hidden="true" />
                </summary>
                <div className="request-mobile-menu-list">
                  <button type="button" disabled={busy} onClick={onEdit}>
                    <Pencil size={15} aria-hidden="true" />
                    <span>{t('Edit', 'تعديل')}</span>
                  </button>
                  <button
                    type="button"
                    className="family-remove"
                    disabled={busy}
                    onClick={onConfirmDelete}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>{t('Delete', 'حذف')}</span>
                  </button>
                </div>
              </details>
            )}
          </div>
          <small className="request-mobile-subtitle">
            <bdi>{requesterName}</bdi> · {createdDate}
          </small>
        </div>
      </div>
    </>
  );
}
