import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { initialLocale } from '../../i18n';
import { requestInstall, useInstallState } from '../../pwa';
import './install-dialog.css';

const seenKey = 'baytna.install-intro-seen';
let seenInMemory = false;

function markSeen() {
  seenInMemory = true;
  try { localStorage.setItem(seenKey, 'true'); } catch {}
}

function firstVisit() {
  try { return localStorage.getItem(seenKey) !== 'true'; } catch { return !seenInMemory; }
}

function isAppleMobile() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function DeviceIllustration() {
  return (
    <svg viewBox="0 0 250 235" fill="none" aria-hidden="true" focusable="false">
    <g stroke="#ceef90" opacity=".23" strokeWidth="1">
    <path d="M-15 185 130 116 270 180M-15 201 130 132 270 196M-15 217 130 148 270 212M-15 233 130 164 270 228"/>
    <circle cx="125" cy="110" r="84" strokeDasharray="3 5"/><circle cx="125" cy="110" r="101"/>
    </g>
    <g transform="translate(66 15) rotate(-9 60 100)">
    <rect x="3" y="5" width="116" height="205" rx="20" fill="#10271b" opacity=".4"/>
    <rect width="116" height="205" rx="20" fill="#a7c77a" stroke="#d5efad" strokeWidth="1.5"/>
    <rect x="4" y="4" width="108" height="197" rx="17" fill="#f5f7f2"/>
    <rect x="37" y="8" width="42" height="8" rx="4" fill="#13231d"/>
    <rect x="11" y="25" width="94" height="44" rx="7" fill="#193b2a"/>
    <path d="M20 38h30m-30 8h50" stroke="#ceef90" strokeWidth="3" strokeLinecap="round"/>
    <rect x="11" y="77" width="44" height="40" rx="6" fill="white" stroke="#dce3dc"/>
    <rect x="61" y="77" width="44" height="40" rx="6" fill="white" stroke="#dce3dc"/>
    <g fill="#d9e9ca"><rect x="18" y="84" width="14" height="13" rx="3"/><rect x="68" y="84" width="14" height="13" rx="3"/></g>
    <g stroke="#9aa99c" strokeWidth="2" strokeLinecap="round"><path d="M18 105h28M68 105h28"/></g>
    <rect x="11" y="125" width="94" height="48" rx="6" fill="white" stroke="#dce3dc"/>
    <path d="M19 137h48m-48 8h75m-75 8h56" stroke="#c3d1c1" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M16 182h84" stroke="#dce3dc"/>
    <g fill="#73916a"><circle cx="26" cy="190" r="3"/><circle cx="47" cy="190" r="3"/><circle cx="69" cy="190" r="3"/><circle cx="90" cy="190" r="3"/></g>
    </g>
    <g transform="translate(163 145)"><rect width="48" height="48" rx="12" fill="#ceef90" stroke="#e3f5bc"/><path d="M24 11v18m-7-7 7 7 7-7M13 34h22" stroke="#214c36" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></g>
    <g fill="#ceef90"><circle cx="37" cy="62" r="3"/><circle cx="208" cy="54" r="2"/><path d="m213 85 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
    </svg>
  );
}

export function InstallDialog() {
  const installState = useInstallState();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [locale, setLocale] = useState(initialLocale);
  const ar = locale === 'ar';

  useEffect(() => {
    function show() {
      setLocale(initialLocale());
      setHelp(false);
      setOpen(true);
      markSeen();
    }
    window.addEventListener('baytna:show-install', show);
    if (installState !== 'installed' && firstVisit()) show();
    return () => window.removeEventListener('baytna:show-install', show);
  }, [installState]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && installState !== 'installed' && !node.open) node.showModal();
    if ((!open || installState === 'installed') && node.open) node.close();
  }, [open, installState]);

  async function install() {
    if (installState !== 'available') {
      setHelp(true);
      return;
    }
    try {
      const outcome = await requestInstall();
      if (outcome === 'accepted') setOpen(false);
      else if (!outcome) setHelp(true);
    } catch {
      setHelp(true);
    }
  }

  const apple = isAppleMobile();

  return (
    <dialog
      ref={dialog}
      className="install-dialog"
      lang={locale}
      dir={ar ? 'rtl' : 'ltr'}
      aria-labelledby="install-dialog-title"
      aria-describedby="install-dialog-description"
      onClose={() => setOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
    >
      <div className="install-dialog-layout">
        <button type="button" className="install-dialog-close" aria-label={ar ? 'إغلاق' : 'Close'} onClick={() => setOpen(false)}>
          <X size={18} aria-hidden="true" />
        </button>
        <div className="install-dialog-art"><DeviceIllustration /></div>
        <div className="install-dialog-content">
          <span className="install-dialog-kicker">{ar ? 'تطبيق بيتنا' : 'Baytna app'}</span>
          <h2 id="install-dialog-title">{ar ? 'بيتك أقرب بضغطة' : 'Keep Baytna close'}</h2>
          <p id="install-dialog-description">
            {ar ? 'ثبّت YuMes - Baytna على جهازك وارجع لبيانات بيتك وعائلتك بسهولة.' : 'Install YuMes - Baytna for quick access to your household and family.'}
          </p>
          {help ? (
            <div className="install-dialog-help" role="status">
              <strong>{ar ? 'طريقة التثبيت' : 'How to install'}</strong>
              {apple ? (
                <ol>
                  <li>{ar ? 'افتح قائمة المشاركة في المتصفح.' : 'Open the browser’s Share menu.'}</li>
                  <li>{ar ? 'اختر إضافة إلى الشاشة الرئيسية.' : 'Choose Add to Home Screen.'}</li>
                  <li>{ar ? 'اضغط إضافة للتأكيد.' : 'Tap Add to confirm.'}</li>
                </ol>
              ) : (
                <p>{ar ? 'افتح قائمة المتصفح واختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية إذا كان الخيار متاحًا.' : 'Open the browser menu and choose Install app or Add to Home Screen if available.'}</p>
              )}
            </div>
          ) : (
            <ul className="install-dialog-benefits">
              <li><span aria-hidden="true">✓</span>{ar ? 'وصول سريع من جهازك' : 'Quick access from your device'}</li>
              <li><span aria-hidden="true">✓</span>{ar ? 'واجهة مستقلة بملء الشاشة' : 'A standalone app window'}</li>
            </ul>
          )}
          <div className="install-dialog-actions">
            {!help && (
              <button type="button" className="install-dialog-primary" onClick={install}>
                <Download size={17} aria-hidden="true" />
                {ar ? 'تثبيت التطبيق' : 'Install app'}
              </button>
            )}
            <button type="button" className="install-dialog-later" onClick={() => setOpen(false)}>
              {help ? (ar ? 'تم' : 'Done') : (ar ? 'لاحقًا' : 'Later')}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
