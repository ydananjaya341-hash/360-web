import React, { useEffect, useLayoutEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig, useReducedMotion } from 'motion/react';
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
  const [overlayMounted, setOverlayMounted] = useState<boolean>(() => shouldShow && !prefersReduced);
  const [overlayOpaque, setOverlayOpaque] = useState<boolean>(() => shouldShow && !prefersReduced);
  const [isExitingPage, setIsExitingPage] = useState<boolean>(false);

  // Hand off from the synchronous HTML #pre-boot-curtain in the exact same paint frame
  useLayoutEffect(() => {
    removePreBootCurtain();
  }, []);

  // Dismiss the incoming loader curtain cleanly after underlying page paints
  useEffect(() => {
    if (!overlayMounted || isExitingPage) return;

    const holdMs = isRouteTransition ? 240 : 420;
    let raf1 = 0;
    let raf2 = 0;
    let unmountTimer = 0;

    const holdTimer = window.setTimeout(() => {
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setOverlayOpaque(false);
          unmountTimer = window.setTimeout(() => {
            setOverlayMounted(false);
          }, 290);
        });
      });
    }, holdMs);

    return () => {
      window.clearTimeout(holdTimer);
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(unmountTimer);
    };
  }, [overlayMounted, isExitingPage, isRouteTransition]);

  // Listen for outgoing multi-page navigation events and bfcache Back/Forward restores
  useEffect(() => {
    const handleNavStart = () => {
      setIsExitingPage(true);
      setOverlayMounted(true);
      setOverlayOpaque(false);
      window.requestAnimationFrame(() => {
        setOverlayOpaque(true);
      });
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      clearPendingNavigation();
      removePreBootCurtain();
      if (event.persisted) {
        setIsExitingPage(false);
        setOverlayOpaque(false);
        setOverlayMounted(false);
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

          {overlayMounted && (
            <div
              className={`fixed inset-0 z-[80] transition-opacity ${
                isExitingPage
                  ? 'duration-150 ease-out pointer-events-auto'
                  : 'duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none'
              } ${overlayOpaque ? 'opacity-100' : 'opacity-0'}`}
              style={{ willChange: 'opacity' }}
            >
              <BrandLoader variant="splash" />
            </div>
          )}
        </CmsProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
};
