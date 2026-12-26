import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx';
import './index.css';

// Automatically recover once if a stale tab tries to load a replaced Vite chunk after deploy
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  try {
    const key = 'rg_chunk_reload_at';
    const last = Number(sessionStorage.getItem(key) || '0');
    if (Date.now() - last > 10_000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

// Deferred legacy theme CSS: not needed for first paint (see legacy-theme.css).
const loadLegacyTheme = () => { void import('./legacy-theme.css'); };
const idleWindow = window as Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
};
if (idleWindow.requestIdleCallback) {
  idleWindow.requestIdleCallback(loadLegacyTheme, { timeout: 3000 });
} else {
  window.setTimeout(loadLegacyTheme, 1500);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
);
