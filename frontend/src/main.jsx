import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { ToastProvider } from './components/ui/Toast';
import { PersonProvider } from './context/PersonContext';
import { ROUTER_FUTURE } from './routerConfig';
import './styles/tokens.css';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PersonProvider>
      <ToastProvider>
        <BrowserRouter future={ROUTER_FUTURE}>
          <App />
        </BrowserRouter>
      </ToastProvider>
    </PersonProvider>
  </StrictMode>,
);
