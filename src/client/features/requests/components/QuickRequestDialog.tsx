import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../../../i18n';
import { numberLocale } from '../../../utils/localized-numbers';
import { requestApi, RequestApiError } from '../api/request-api';
import { RequestForm, type RequestFormSubmission } from './RequestForm';
import '../../families/family.css';
import '../requests.css';

export function QuickRequestDialog({
  familyId,
  locale,
  onClose,
  onSaved,
}: {
  familyId: string;
  locale: Locale;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const quantityLimit = new Intl.NumberFormat(numberLocale(locale)).format(999999);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, [familyId]);
  async function save(submission: RequestFormSubmission) {
    if (lock.current) return;
    if (submission.type !== 'create') {
      setError(t('Unable to save requests.', 'تعذر حفظ الطلبات.'));
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await requestApi.createMany(familyId, { requests: submission.inputs });
      if (active.current) onSaved();
    } catch (failure) {
      if (active.current) {
        setError(
          failure instanceof RequestApiError && failure.code === 'quantity_limit'
            ? t(
                `A combined quantity cannot exceed ${quantityLimit}. Reduce the cart quantity and try again.`,
                `لا يمكن أن تتجاوز الكمية الإجمالية ${quantityLimit}. قلّل كمية السلة وحاول مرة أخرى.`,
              )
            : t('Unable to save requests.', 'تعذر حفظ الطلبات.'),
        );
      }
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  }
  return (
    <RequestForm
      item={null}
      familyId={familyId}
      locale={locale}
      busy={busy}
      error={error}
      t={t}
      onClose={onClose}
      onSave={(submission) => void save(submission)}
    />
  );
}
