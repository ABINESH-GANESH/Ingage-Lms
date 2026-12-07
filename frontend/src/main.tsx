import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './store';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/toast/ToastProvider.jsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ErrorBoundary fallbackTitle="InGage LMS encountered an issue">
        <ToastProvider>
          <App />
        </ToastProvider>
      </ErrorBoundary>
    </Provider>
  </StrictMode>,
);

