import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PageShell } from './components/PageShell';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { BrandsPage } from './pages/BrandsPage';
import { BrandDetailPage } from './pages/BrandDetailPage';
import { NewsPage } from './pages/NewsPage';
import { NewsDetailPage } from './pages/NewsDetailPage';

export default function App() {
  return (
    <PageShell>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="brands" element={<BrandsPage />} />
          <Route path="brands/:brandSlug" element={<BrandDetailPage />} />
          <Route path="services" element={<Navigate to="/brands" replace />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="news/:articleSlug" element={<NewsDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </PageShell>
  );
}
