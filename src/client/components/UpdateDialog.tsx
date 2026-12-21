import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { initialLocale } from '../i18n';
import { applyPwaUpdate, usePwaUpdate } from '../pwa-update';
import './update-dialog.css';

function ArchitectureArt() {
  return (
    <svg viewBox="0 0 440 148" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
        <g opacity=".25">
          <path d="M-20 128 170 73 458 137M-20 139 170 84 458 148M-20 150 170 95 458 159M-20 161 170 106 458 170"/>
          <circle cx="360" cy="65" r="65" strokeDasharray="2 5"/>
        </g>
        <g opacity=".85">
          <path d="M35 116 128 24 229 58 229 116 128 133 35 116ZM128 24v109M35 116l93-41 101 41M229 75l50 17v31l-50-7M128 75l101 24"/>
          <path d="M142 50l67 23v40l-67 12zM150 55v68m8-65v63m8-60v59m8-56v54m8-51v49m8-46v45m8-42v40"/>
          <path d="M46 117V91m0 15c-13-7-15-17-15-17 12 2 15 12 15 17Zm0-5c11-8 15-19 15-19-12 4-15 13-15 19Z"/>
        </g>
      </g>
    </svg>
  );
}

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
      <div className="update-art"><ArchitectureArt /><span className="update-art-icon"><RefreshCw size={26} aria-hidden="true" /></span></div>
      <div className="update-content">
        <h2 id="update-title">{ar ? 'تحديث جديد متاح' : 'Update available'}</h2>
        <p id="update-description">{ar ? 'نسخة أحدث من بيتنا جاهزة للتثبيت.' : 'A newer version of Baytna is ready to install.'}</p>
        {failed && <p role="alert">{ar ? 'تعذر التحديث. حاول مرة أخرى.' : 'Update failed. Please try again.'}</p>}
        <div className="update-actions">
          <button type="button" className="update-primary" disabled={busy} onClick={update}>
            {busy ? (ar ? 'جاري التحديث' : 'Updating') : (ar ? 'تحديث الآن' : 'Update now')}
          </button>
          <button type="button" className="update-later" disabled={busy} onClick={() => setDismissed(true)}>
            {ar ? 'لاحقًا' : 'Later'}
          </button>
        </div>
        <small>{ar ? 'سيتم الحفاظ على تسجيل دخولك وبياناتك' : 'Your sign-in and data will be preserved.'}</small>
      </div>
    </dialog>
  );
}
