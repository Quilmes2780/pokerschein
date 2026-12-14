import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { asset } from './assets';

// Tischfilz (Higgsfield) als kachelbare Textur; Pfad über BASE_URL, damit er auch auf GitHub Pages stimmt
document.documentElement.style.setProperty('--felt-img', `url(${asset('felt.webp')})`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
