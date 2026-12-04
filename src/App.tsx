import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CmsProvider } from './context/CmsContext';
import { Layout } from './components/Layout';
import { BrandLoader } from './components/BrandLoader';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { BrandsPage } from './pages/BrandsPage';
import { NewsPage } from './pages/NewsPage';
import { NewsDetailPage } from './pages/NewsDetailPage';

// Secondary utility routes remain code-split
const BrandDetailPage = lazy(() =>
  import('./pages/BrandDetailPage').then((m) => ({ default: m.BrandDetailPage }))
);
const PortfolioPage = lazy(() =>
  import('./pages/PortfolioPage').then((m) => ({ default: m.PortfolioPage }))
);
const ClientsPage = lazy(() =>
  import('./pages/ClientsPage').then((m) => ({ default: m.ClientsPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);

export default function App() {
  const [showIntroLoader, setShowIntroLoader] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowIntroLoader(false);
    }, 580);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <CmsProvider>
          <AnimatePresence>
            {showIntroLoader && (
              <motion.div
                key="app-intro-loader"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-0 z-[80] pointer-events-none"
              >
                <BrandLoader variant="splash" />
              </motion.div>
            )}
          </AnimatePresence>

          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="brands" element={<BrandsPage />} />
                <Route
                  path="brands/:brandSlug"
                  element={
                    <Suspense fallback={<BrandLoader variant="route" />}>
                      <BrandDetailPage />
                    </Suspense>
                  }
                />
                <Route path="services" element={<Navigate to="/brands" replace />} />
                <Route
                  path="portfolio"
                  element={
                    <Suspense fallback={<BrandLoader variant="route" />}>
                      <PortfolioPage />
                    </Suspense>
                  }
                />
                <Route
                  path="clients"
                  element={
                    <Suspense fallback={<BrandLoader variant="route" />}>
                      <ClientsPage />
                    </Suspense>
                  }
                />
                <Route path="news" element={<NewsPage />} />
                <Route path="news/:articleSlug" element={<NewsDetailPage />} />
                <Route
                  path="contact"
                  element={
                    <Suspense fallback={<BrandLoader variant="route" />}>
                      <ContactPage />
                    </Suspense>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CmsProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
