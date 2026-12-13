import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppSecurityGuard } from './components/AppSecurityGuard.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AppSecurityGuard />
    <App />
  </ErrorBoundary>
);
