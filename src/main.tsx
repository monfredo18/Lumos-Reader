import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@/app/ThemeProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { LibraryProvider } from '@/features/library/LibraryProvider';
import App from '@/app/App';
import '@fontsource-variable/inter';
import '@fontsource-variable/literata';
import '@fontsource/opendyslexic/400.css';
import '@/styles/index.css';

/** Build de preview em artefato usa rotas em memória (VITE_ROUTER=memory); o padrão é BrowserRouter. */
const Router = import.meta.env.VITE_ROUTER === 'memory'
  ? ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={['/login']}>{children}</MemoryRouter>
  : ({ children }: { children: React.ReactNode }) => <BrowserRouter basename={import.meta.env.BASE_URL}>{children}</BrowserRouter>;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <LibraryProvider>
            <Router>
              <App />
            </Router>
          </LibraryProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
