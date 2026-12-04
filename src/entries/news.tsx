import { createRoot } from 'react-dom/client';
import { Route, Routes } from 'react-router-dom';
import '../index.css';
import { PageShell } from '../components/PageShell';
import { Layout } from '../components/Layout';
import { NewsPage } from '../pages/NewsPage';
import { NewsDetailPage } from '../pages/NewsDetailPage';

createRoot(document.getElementById('root')!).render(
  <PageShell>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/news/:articleSlug" element={<NewsDetailPage />} />
        <Route path="/news/:articleSlug/index.html" element={<NewsDetailPage />} />
        <Route path="*" element={<NewsPage />} />
      </Route>
    </Routes>
  </PageShell>
);
