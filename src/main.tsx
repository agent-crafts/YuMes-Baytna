import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';

import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import './client/pwa-update';
import './client/theme';
import { UpdateDialog } from './client/components/UpdateDialog';
import { InstallDialog } from './client/components/InstallDialog';
import { AuthGate } from './client/auth/AuthGate';
import './theme/tokens.css';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <AuthGate />
    <InstallDialog />
    <UpdateDialog />
  </BrowserRouter>,
);
