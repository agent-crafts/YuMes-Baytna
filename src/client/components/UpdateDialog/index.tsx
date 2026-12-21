import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Smartphone } from 'lucide-react';
import { initialLocale } from '../../i18n';
import { acknowledgeBrandingNotice, applyPwaUpdate, usePwaBrandingNotice, usePwaUpdate } from '../../pwa-update';
import './update-dialog.css';

export function UpdateDialog() {
  const ready = usePwaUpdate();
  const branding = usePwaBrandingNotice();
  const dialog = useRef<HTMLDialogElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const locale = initialLocale();
  const ar = locale === 'ar';
  const showUpdate = ready && !dismissed;
  const showNotice = branding === 'installed' && !showUpdate;
  const visible = showUpdate || showNotice;
  const showBrandingInstructions = showNotice || (showUpdate && branding !== null);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (visible && !node.open) node.showModal();
    if (!visible && node.open) node.close();
  }, [visible]);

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
      onCancel={event => { event.preventDefault(); if (!busy) { if (showNotice) acknowledgeBrandingNotice(); else setDismissed(true); } }}>
      <div className="update-content">
        <div className="update-heading">
          <span className="update-symbol" aria-hidden="true">{showNotice ? <Smartphone size={26} /> : <RefreshCw size={26} />}</span>
          <div>
            <h2 id="update-title">{showNotice ? (ar ? 'تم تحديث التطبيق' : 'App updated') : (ar ? 'تحديث جديد متاح' : 'Update available')}</h2>
            <p id="update-description">{showNotice ? (ar ? 'تم تحميل نسخة جديدة من بيتنا.' : 'A new version of Baytna has been loaded.') : (ar ? 'نسخة أحدث من بيتنا جاهزة للتثبيت.' : 'A newer version of Baytna is ready to install.')}</p>
          </div>
        </div>
        {showBrandingInstructions && <div className="update-branding-note">
          <Smartphone size={20} aria-hidden="true" />
          <div>
            <strong>{ar ? 'اسم وأيقونة التطبيق' : 'App name and icon'}</strong>
            <p>{ar
              ? 'إذا استمر ظهور الاسم أو الأيقونة القديمة على شاشة الآيفون أو الآيباد، احذف الأيقونة المثبتة ثم افتح بيتنا في Safari وأضفه مجددًا إلى الشاشة الرئيسية. قد تحتاج لتسجيل الدخول مرة أخرى.'
              : 'If the old name or icon remains on your iPhone or iPad, remove the installed app, open Baytna in Safari and add it to your Home Screen again. You may need to sign in again.'}</p>
          </div>
        </div>}
        {failed && <p role="alert">{ar ? 'تعذر التحديث. حاول مرة أخرى.' : 'Update failed. Please try again.'}</p>}
        <div className="update-actions">
          {showNotice ? <button type="button" className="update-primary" onClick={acknowledgeBrandingNotice}>
            {ar ? 'تم' : 'Done'}
          </button> : <>
          <button type="button" className="update-primary" disabled={busy} onClick={update}>
            {busy ? (ar ? 'جاري التحديث' : 'Updating') : (ar ? 'تحديث الآن' : 'Update now')}
          </button>
          <button type="button" className="update-later" disabled={busy} onClick={() => setDismissed(true)}>
            {ar ? 'لاحقًا' : 'Later'}
          </button>
          </>}
        </div>
      </div>
    </dialog>
  );
}
