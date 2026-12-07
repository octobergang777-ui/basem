import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {LanguageProvider} from './context/LanguageContext.tsx';
import {WorkspaceProvider} from './context/WorkspaceContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <WorkspaceProvider>
        <App />
      </WorkspaceProvider>
    </LanguageProvider>
  </StrictMode>,
);
