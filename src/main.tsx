import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CardTestPage } from './screens/CardTestPage';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CardTestPage />
  </StrictMode>,
);
