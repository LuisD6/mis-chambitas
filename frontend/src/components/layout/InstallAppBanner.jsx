import { useState, useEffect } from 'react';
import styles from './InstallAppBanner.module.css';

const DISMISS_KEY = 'mc_install_banner_dismissed';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.Capacitor?.isNativePlatform?.()) return;

    const standalone = window.matchMedia?.('(display-mode: standalone)').matches
      || window.navigator.standalone === true;
    if (standalone) return;

    const ua = window.navigator.userAgent || '';
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (ios && isSafari) setIsIosSafari(true);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (dismissed || (!deferredPrompt && !isIosSafari)) return null;

  const close = () => {
    setDismissed(true);
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignore */ }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch { /* ignore */ }
    setDeferredPrompt(null);
    close();
  };

  return (
    <div className={styles.banner} role="region" aria-label="Instalar aplicación">
      <img src="/icons/icon-192.png" alt="Mis Chambitas" className={styles.icon} />
      <div className={styles.text}>
        <strong>Instala Mis Chambitas en tu celular</strong>
        {deferredPrompt ? (
          <span>Accede directo como app desde tu pantalla de inicio.</span>
        ) : (
          <span>En Safari toca <strong>Compartir (□↑)</strong> y luego <strong>“Agregar a inicio”</strong>.</span>
        )}
      </div>
      {deferredPrompt && (
        <button type="button" className="btn btn-primary btn-sm" onClick={handleInstall}>
          Instalar
        </button>
      )}
      <button type="button" className={styles.closeBtn} onClick={close} aria-label="Cerrar aviso">
        ✕
      </button>
    </div>
  );
}
