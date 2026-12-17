import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import { base } from './lib/base';
import Landing from './site/Landing';
import PageView from './site/PageView';
import SiteLayout from './site/SiteLayout';
import './styles/base.css';

// Visitors never download the admin.
const Admin = lazy(() => import('./admin/Admin'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={base || '/'}>
      <Suspense fallback={<p className="sr" role="status">Loading</p>}>
        <Routes>
          <Route path="/admin/*" element={<Admin />} />
          <Route element={<SiteLayout />}>
            <Route index element={<Landing />} />
            <Route path="*" element={<PageView />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
);
