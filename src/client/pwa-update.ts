import { useSyncExternalStore } from 'react';

let registration: ServiceWorkerRegistration | undefined;
let ready = false;
let changed = false;
let applying = false;
let timer: number | undefined;
let hadController = 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
const listeners = new Set<() => void>();
function notify() { listeners.forEach(listener => listener()); }
function markReady() { ready = true; notify(); }

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workers = navigator.serviceWorker;
  workers.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; }
    changed = true;
    if (applying) { window.clearTimeout(timer); window.location.reload(); return; }
    markReady(); // Another tab activated the update. Let this tab choose when to reload.
  });

  const register = async () => {
    try {
      registration = await workers.register('/sw.js', { updateViaCache: 'none' });
      const watch = () => {
        const installing = registration?.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && workers.controller) markReady();
        });
      };
      registration.addEventListener('updatefound', watch);
      watch();
      if (registration.waiting && workers.controller) markReady();
      const check = () => {
        if (document.visibilityState === 'visible') void registration?.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', check);
      window.setInterval(check, 60 * 60 * 1000);
      check();
    } catch (error) {
      console.warn('Service worker registration failed', error);
    }
  };
  if (document.readyState === 'complete') void register();
  else window.addEventListener('load', () => void register(), { once: true });
}

export function usePwaUpdate() {
  return useSyncExternalStore(listener => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, () => ready, () => false);
}

export function applyPwaUpdate(): Promise<void> {
  if (changed) { window.location.reload(); return Promise.resolve(); }
  const waiting = registration?.waiting;
  if (!waiting) return Promise.reject(new Error('Update is no longer available'));
  if (applying) return Promise.reject(new Error('Update already in progress'));
  applying = true;
  return new Promise((_, reject) => {
    timer = window.setTimeout(() => {
      applying = false;
      reject(new Error('Update timed out'));
    }, 15000);
    try {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    } catch (error) {
      window.clearTimeout(timer);
      applying = false;
      reject(error);
    }
  });
}
