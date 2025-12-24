import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Log when the app starts
console.log('App starting...');
console.log('electronAPI available:', typeof window !== 'undefined' && !!window.electronAPI);

// Modal focus management is now a no-op to avoid global key handlers

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
