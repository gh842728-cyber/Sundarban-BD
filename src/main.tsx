import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Capture Chrome/Android native PWA install prompt immediately before React mounts
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    (window as Window & { __sundarbanInstallPrompt?: Event }).__sundarbanInstallPrompt = e;
    window.dispatchEvent(new CustomEvent('sundarban-pwa-prompt-ready'));
  });
}

createRoot(document.getElementById('root')!).render(<App />);
