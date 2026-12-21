import { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { initialLocale } from '../i18n';
import { applyPwaUpdate, usePwaUpdate } from '../pwa-update';
import './update-dialog.css';

export function UpdateDialog() {
  const ready = usePwaUpdate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const locale = initialLocale();
  const ar = locale === 'ar';

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (ready && !dismissed && !node.open) node.showModal();
    if ((!ready || dismissed) && node.open) node.close();
  }, [ready, dismissed]);

  async function update() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try { await applyPwaUpdate(); }
    catch { setFailed(true); setBusy(false); }
  }

  return (
    <dialog ref={dialog} className="update-dialog" lang={locale} dir={ar ? 'rtl' : 'ltr'}
      aria-labelledby="update-title" aria-describedby="update-description"
      onCancel={event => { event.preventDefault(); if (!busy) setDismissed(true); }}>
      <div className="update-content">
        <button type="button" className="update-close" disabled={busy}
          aria-label={ar ? 'إغلاق' : 'Close'} onClick={() => setDismissed(true)}>
          <X size={18} aria-hidden="true" />
        </button>
        <div className="update-heading">
          <span className="update-symbol" aria-hidden="true"><RefreshCw size={26} /></span>
          <div>
            <h2 id="update-title">{ar ? 'تحديث جديد متاح' : 'Update available'}</h2>
            <p id="update-description">{ar ? 'نسخة أحدث من بيتنا جاهزة للتثبيت.' : 'A newer version of Baytna is ready to install.'}</p>
          </div>
        </div>
        {failed && <p role="alert">{ar ? 'تعذر التحديث. حاول مرة أخرى.' : 'Update failed. Please try again.'}</p>}
        <div className="update-actions">
          <button type="button" className="update-primary" disabled={busy} onClick={update}>
            {busy ? (ar ? 'جاري التحديث' : 'Updating') : (ar ? 'تحديث الآن' : 'Update now')}
          </button>
          <button type="button" className="update-later" disabled={busy} onClick={() => setDismissed(true)}>
            {ar ? 'لاحقًا' : 'Later'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
