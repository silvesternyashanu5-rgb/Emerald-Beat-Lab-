import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (import.meta.env.PROD) {
  if (typeof window !== 'undefined' && 'caches' in window) {
    caches.delete('emerald-app-shell').catch(() => {});
  }
  registerSW({immediate: true});
} else if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  Promise.all([
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister()))),
    'caches' in window
      ? caches.keys().then((keys) =>
          Promise.all(
            keys
              .filter((k) => k === 'emerald-app-shell' || k.startsWith('workbox-'))
              .map((k) => caches.delete(k))
          )
        )
      : Promise.resolve([]),
  ])
    .then(([unregResults]) => {
      const cleaned = unregResults.some(Boolean);
      if ((hadController || cleaned) && !sessionStorage.getItem('ebl_dev_sw_reset')) {
        sessionStorage.setItem('ebl_dev_sw_reset', '1');
        window.location.reload();
      }
    })
    .catch(() => {
      // Ignore cleanup failures in restricted browsing contexts
    });
}

createRoot(document.getElementById('root')!).render(<App />);
