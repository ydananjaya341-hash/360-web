import React, { useEffect, useLayoutEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig, useReducedMotion } from 'motion/react';
import { ErrorBoundary } from './ErrorBoundary';
import { CmsProvider, useCms } from '../context/CmsContext';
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

const PageTransitionCoordinator: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prefersReduced = useReducedMotion();
  const { isLoaded } = useCms();
  const [{ shouldShow, isRouteTransition }] = useState(() => consumeInitialLoaderFlag());
  const [overlayMounted, setOverlayMounted] = useState<boolean>(() => shouldShow && !prefersReduced);
  const [overlayOpaque, setOverlayOpaque] = useState<boolean>(() => shouldShow && !prefersReduced);
  const [isExitingPage, setIsExitingPage] = useState<boolean>(false);
  const [minHoldElapsed, setMinHoldElapsed] = useState<boolean>(false);
  const [maxHoldElapsed, setMaxHoldElapsed] = useState<boolean>(false);

  // Hand off from the synchronous HTML #pre-boot-curtain in the exact same paint frame
  useLayoutEffect(() => {
    removePreBootCurtain();
  }, []);

  // Track minimum graceful hold & safety max wait
  useEffect(() => {
    if (!overlayMounted || isExitingPage) return;

    const minMs = isRouteTransition ? 300 : 440;
    const maxMs = 680;

    const minTimer = window.setTimeout(() => setMinHoldElapsed(true), minMs);
    const maxTimer = window.setTimeout(() => setMaxHoldElapsed(true), maxMs);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [overlayMounted, isExitingPage, isRouteTransition]);

  // Dismiss smoothly once minimum hold has passed AND CMS data is ready (or max hold reached)
  useEffect(() => {
    if (!overlayMounted || isExitingPage) return;
    if (!minHoldElapsed || (!isLoaded && !maxHoldElapsed)) return;

    let raf1 = 0;
    let raf2 = 0;
    let unmountTimer = 0;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setOverlayOpaque(false);
        unmountTimer = window.setTimeout(() => {
          setOverlayMounted(false);
        }, 400);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(unmountTimer);
    };
  }, [overlayMounted, isExitingPage, minHoldElapsed, isLoaded, maxHoldElapsed]);

  // Listen for outgoing navigation events (double-rAF guaranteed smooth fade-in) & bfcache restore
  useEffect(() => {
    let exitRaf1 = 0;
    let exitRaf2 = 0;

    const handleNavStart = () => {
      window.cancelAnimationFrame(exitRaf1);
      window.cancelAnimationFrame(exitRaf2);
      setIsExitingPage(true);
      setOverlayMounted(true);
      setOverlayOpaque(false);
      exitRaf1 = window.requestAnimationFrame(() => {
        exitRaf2 = window.requestAnimationFrame(() => {
          setOverlayOpaque(true);
        });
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
      window.cancelAnimationFrame(exitRaf1);
      window.cancelAnimationFrame(exitRaf2);
      window.removeEventListener(NAV_START_EVENT, handleNavStart);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  return (
    <>
      <BrowserRouter>{children}</BrowserRouter>

      {overlayMounted && (
        <div
          className={`fixed inset-0 z-[80] transition-[opacity,transform] ${
            isExitingPage
              ? 'duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto'
              : 'duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none'
          } ${overlayOpaque ? 'opacity-100 scale-100' : isExitingPage ? 'opacity-0 scale-100' : 'opacity-0 scale-[1.025]'}`}
          style={{ willChange: 'opacity, transform' }}
        >
          <BrandLoader variant="splash" />
        </div>
      )}
    </>
  );
};

export const PageShell: React.FC<PageShellProps> = ({ children }) => {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <CmsProvider>
          <PageTransitionCoordinator>{children}</PageTransitionCoordinator>
        </CmsProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
};
