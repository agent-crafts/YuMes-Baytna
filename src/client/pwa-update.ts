import { useSyncExternalStore } from 'react';
import { isBrandingRevision, shouldShowBrandingNotice } from './pwa-branding';

let registration: ServiceWorkerRegistration | undefined;
let ready = false;
let changed = false;
let applying = false;
let deployedRevision: string | undefined;
let hadController = 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
const loadedRevision = document.querySelector<HTMLMetaElement>('meta[name="baytna-build"]')?.content;
const loadedBranding = document.querySelector<HTMLMetaElement>('meta[name="baytna-branding"]')?.content;
const arrivedFromUpdate = new URL(window.location.href).searchParams.has('__baytna_update');
const installedApple = (Boolean((navigator as Navigator & { standalone?: boolean }).standalone) ||
  window.matchMedia('(display-mode: standalone)').matches) &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const brandingKey = 'baytna.installed-branding';
let storedBranding: string | null = null;
try { storedBranding = localStorage.getItem(brandingKey); } catch {}
let brandingNotice = shouldShowBrandingNotice(installedApple, storedBranding, loadedBranding, arrivedFromUpdate);
let deployedBranding: string | undefined;
function rememberBranding() {
  if (!installedApple || !isBrandingRevision(loadedBranding)) return;
  try { localStorage.setItem(brandingKey, loadedBranding); } catch {}
}
if (!brandingNotice) rememberBranding();

const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
export function acknowledgeBrandingNotice() {
  rememberBranding();
  brandingNotice = false;
  notify();
}
function markReady() {
  ready = true;
  notify();
}

function reloadApp() {
  // A fresh navigation also bypasses stale browser/CDN HTML on mobile.
  const url = new URL(window.location.href);
  url.searchParams.set('__baytna_update', deployedRevision || String(Date.now()));
  window.location.replace(url.href);
}

if (loadedRevision) {
  const url = new URL(window.location.href);
  if (url.searchParams.has('__baytna_update')) {
    url.searchParams.delete('__baytna_update');
    window.history.replaceState(window.history.state, '', url.href);
  }
}

if (import.meta.env.PROD) {
  const workers = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
  workers?.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; }
    changed = true;
    if (!applying) markReady();
  });

  let checking = false;
  const check = async () => {
    if (document.visibilityState !== 'visible' || checking || !navigator.onLine) return;
    checking = true;
    try {
      // The release check works even if a mobile browser suspended the worker.
      const response = await fetch('/pwa-version.json?t=' + Date.now(), { cache: 'no-store' });
      if (response.ok) {
        const data: unknown = await response.json();
        const release = data as { revision?: unknown; brandingRevision?: unknown } | null;
        const revision = release?.revision;
        if (typeof revision === 'string' && /^[a-f0-9]{16}$/.test(revision)) {
          deployedRevision = revision;
          deployedBranding = isBrandingRevision(release?.brandingRevision) ? release.brandingRevision : undefined;
          if (loadedRevision && revision !== loadedRevision) markReady();
        }
      }
    } catch {
      // Offline or a deployment without the version endpoint.
    } finally {
      if (registration) void registration.update().catch(() => {});
      checking = false;
    }
  };
  const register = async () => {
    if (!workers) return;
    try {
      registration = await workers.register('/sw.js', { updateViaCache: 'none' });
      const watch = () => {
        const installing = registration?.installing;
        if (!installing) return;
        const inspect = () => {
          if (installing.state === 'installed' && registration?.active) markReady();
        };
        installing.addEventListener('statechange', inspect);
        inspect();
      };
      registration.addEventListener('updatefound', watch);
      watch();
      if (registration.waiting && registration.active) markReady();
    } catch (error) {
      console.warn('Service worker registration failed', error);
    }
  };
  const start = () => { void register().then(() => void check()); };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
  document.addEventListener('visibilitychange', () => void check());
  window.addEventListener('pageshow', () => void check());
  window.addEventListener('online', () => void check());
  window.setInterval(() => void check(), 60 * 60 * 1000);
}

export function usePwaUpdate() {
  return useSyncExternalStore(listener => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, () => ready, () => false);
}

export function usePwaBrandingNotice() {
  return useSyncExternalStore(listener => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, () => brandingNotice ? 'installed' : installedApple && ready && isBrandingRevision(loadedBranding) &&
    isBrandingRevision(deployedBranding) && deployedBranding !== loadedBranding ? 'pending' : null, () => null);
}

export async function applyPwaUpdate(): Promise<void> {
  if (applying) throw new Error('Update already in progress');
  applying = true;
  try {
    // Some mobile browsers do not expose a waiting worker until update() finishes.
    if (!changed && !registration?.waiting && registration) {
      await Promise.race([
        registration.update().catch(() => undefined),
        new Promise(resolve => window.setTimeout(resolve, 8000)),
      ]);
    }
    const waiting = registration?.waiting;
    if (changed || !waiting) {
      if (changed || (deployedRevision && deployedRevision !== loadedRevision)) {
        reloadApp();
        return;
      }
      throw new Error('Update is no longer available');
    }
    await new Promise<void>((resolve, reject) => {
      const workers = navigator.serviceWorker;
      const finish = () => { cleanup(); reloadApp(); resolve(); };
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error('Update timed out'));
      }, 15000);
      const cleanup = () => {
        window.clearTimeout(timeout);
        workers.removeEventListener('controllerchange', finish);
      };
      workers.addEventListener('controllerchange', finish, { once: true });
      try { waiting.postMessage({ type: 'SKIP_WAITING' }); }
      catch (error) { cleanup(); reject(error); }
    });
  } catch (error) {
    applying = false;
    throw error;
  }
}
