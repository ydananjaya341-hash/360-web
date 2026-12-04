import React, { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react';
import { ErrorBoundary } from './ErrorBoundary';
import { CmsProvider } from '../context/CmsContext';
import { BrandLoader } from './BrandLoader';
import {
  clearPendingNavigation,
  INTRO_SEEN_STORAGE_KEY,
  NAV_LOADING_STORAGE_KEY,
  NAV_START_EVENT,
} from '../utils/navigationTransition';

interface PageShellProps {
  children: React.ReactNode;
}

function consumeInitialLoaderFlag(): { shouldShow: boolean; isRouteTransition: boolean } {
  if (typeof window === 'undefined') {
    return { shouldShow: false, isRouteTransition: false };
  }

  try {
    const navStartedAt = window.sessionStorage.getItem(NAV_LOADING_STORAGE_KEY);
    if (navStartedAt) {
      window.sessionStorage.removeItem(NAV_LOADING_STORAGE_KEY);
      window.sessionStorage.setItem(INTRO_SEEN_STORAGE_KEY, '1');
      const age = Date.now() - Number(navStartedAt);
      if (Number.isFinite(age) && age >= 0 && age < 10_000) {
        return { shouldShow: true, isRouteTransition: true };
      }
    }

    if (!window.sessionStorage.getItem(INTRO_SEEN_STORAGE_KEY)) {
      window.sessionStorage.setItem(INTRO_SEEN_STORAGE_KEY, '1');
      return { shouldShow: true, isRouteTransition: false };
    }
  } catch {
    return { shouldShow: false, isRouteTransition: false };
  }

  return { shouldShow: false, isRouteTransition: false };
}

function removePreBootCurtain(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.remove('is-360-loading');
  const preCurtain = document.getElementById('pre-boot-curtain');
  if (preCurtain) {
    preCurtain.remove();
  }
}

export const PageShell: React.FC<PageShellProps> = ({ children }) => {
  const prefersReduced = useReducedMotion();
  const [{ shouldShow, isRouteTransition }] = useState(() => consumeInitialLoaderFlag());
  const [loaderVisible, setLoaderVisible] = useState<boolean>(() => shouldShow && !prefersReduced);
  const [isExitingPage, setIsExitingPage] = useState<boolean>(false);

  // Immediately hand off from the synchronous HTML pre-boot curtain to React's BrandLoader
  useEffect(() => {
    removePreBootCurtain();
  }, []);

  // Dismiss the incoming page loader smoothly once page content is mounted underneath
  useEffect(() => {
    if (!loaderVisible || isExitingPage) return;
    const holdDuration = isRouteTransition ? 320 : 480;
    const timer = window.setTimeout(() => {
      setLoaderVisible(false);
    }, holdDuration);
    return () => window.clearTimeout(timer);
  }, [loaderVisible, isExitingPage, isRouteTransition]);

  // Listen for outgoing multi-page navigation events and bfcache Back/Forward restores
  useEffect(() => {
    const handleNavStart = () => {
      setIsExitingPage(true);
      setLoaderVisible(true);
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      clearPendingNavigation();
      removePreBootCurtain();
      if (event.persisted) {
        setIsExitingPage(false);
        setLoaderVisible(false);
      }
    };

    window.addEventListener(NAV_START_EVENT, handleNavStart);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener(NAV_START_EVENT, handleNavStart);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <CmsProvider>
          <BrowserRouter>{children}</BrowserRouter>

          <AnimatePresence>
            {loaderVisible && (
              <motion.div
                key="brand-page-loader"
                initial={isExitingPage ? { opacity: 0 } : { opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: isExitingPage ? 0.16 : 0.28,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`fixed inset-0 z-[80] ${
                  isExitingPage ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
                style={{ willChange: 'opacity' }}
              >
                <BrandLoader variant="splash" />
              </motion.div>
            )}
          </AnimatePresence>
        </CmsProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
};
