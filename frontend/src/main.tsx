import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Force Spanish language and prevent translation crashes in React
// This runs even if the index.html is cached by the browser
if (typeof document !== 'undefined') {
  document.documentElement.lang = 'es';
  document.documentElement.setAttribute('translate', 'no');
  document.documentElement.className += ' notranslate';
  const metaGoogle = document.createElement('meta');
  metaGoogle.name = 'google';
  metaGoogle.content = 'notranslate';
  document.head.appendChild(metaGoogle);
}

// Global listener for Vite dynamic import errors (ChunkLoadError)
// This fixes the "Failed to fetch dynamically imported module" error after deployments.
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    console.warn('Vite preload error detected, forcing reload...', event);
    window.location.reload();
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
