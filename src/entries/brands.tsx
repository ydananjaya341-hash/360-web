import { createRoot } from 'react-dom/client';
import { Route, Routes } from 'react-router-dom';
import '../index.css';
import { PageShell } from '../components/PageShell';
import { Layout } from '../components/Layout';
import { BrandsPage } from '../pages/BrandsPage';
import { BrandDetailPage } from '../pages/BrandDetailPage';

createRoot(document.getElementById('root')!).render(
  <PageShell>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/brands/:brandSlug" element={<BrandDetailPage />} />
        <Route path="/brands/:brandSlug/index.html" element={<BrandDetailPage />} />
        <Route path="*" element={<BrandsPage />} />
      </Route>
    </Routes>
  </PageShell>
);
