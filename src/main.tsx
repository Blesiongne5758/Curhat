import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppSecurityGuard } from './components/AppSecurityGuard.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

if (import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  void navigator.serviceWorker
    .getRegistrations()
    .then((registrations) =>
      Promise.all(
        registrations
          .filter((reg) => {
            const url = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
            return url.includes('dev-sw') || url.includes('sw.js');
          })
          .map((reg) => reg.unregister())
      )
    )
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AppSecurityGuard />
    <App />
  </ErrorBoundary>
);
