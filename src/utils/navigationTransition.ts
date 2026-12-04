import { normalizeRoutePath, stripSitePrefix } from './cmsHelpers';

export const NAV_START_EVENT = '360:nav-start';
export const NAV_LOADING_STORAGE_KEY = '360_nav_loading';
export const INTRO_SEEN_STORAGE_KEY = '360_seen_intro';

let pendingNavigationTimer: number | null = null;

export function clearPendingNavigation(): void {
  if (pendingNavigationTimer !== null) {
    window.clearTimeout(pendingNavigationTimer);
    pendingNavigationTimer = null;
  }
}

export function isSamePageNavigation(targetPath: string): boolean {
  if (typeof window === 'undefined') return false;
  const currentNorm = stripSitePrefix(window.location.pathname);
  const targetNorm = stripSitePrefix(normalizeRoutePath(targetPath));
  return currentNorm === targetNorm;
}

/**
 * Triggers the signature 360 Management crimson aperture loader curtain
 * cleanly before navigating to another page's HTML entry point.
 */
export function navigateWithTransition(targetUrl: string): void {
  if (typeof window === 'undefined') return;

  // If navigating to the same page without a hash change, smoothly scroll to top.
  if (!targetUrl.includes('#') && isSamePageNavigation(targetUrl)) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  clearPendingNavigation();

  try {
    window.sessionStorage.setItem(NAV_LOADING_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in restricted contexts
  }

  window.dispatchEvent(new CustomEvent(NAV_START_EVENT, { detail: { targetUrl } }));

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const delayMs = prefersReduced ? 40 : 210;

  pendingNavigationTimer = window.setTimeout(() => {
    pendingNavigationTimer = null;
    window.location.assign(targetUrl);
  }, delayMs);
}
