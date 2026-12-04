import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { buildDefaultPublicCmsData } from '../data/defaultCmsState';
import type { CmsPublicData } from '../types/cms';

const CMS_SESSION_CACHE_KEY = '360_cms_cache_v1';

interface CmsContextValue {
  cms: CmsPublicData;
  isLoaded: boolean;
  refreshCms: () => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

function cmsContentSignature(data: CmsPublicData): string {
  const { updatedAtIso: _ignored, ...rest } = data;
  return JSON.stringify(rest);
}

function readInitialCmsState(): { data: CmsPublicData; fromCache: boolean } {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(CMS_SESSION_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CmsPublicData;
        if (parsed && parsed.settings && Array.isArray(parsed.brands) && Array.isArray(parsed.news)) {
          return { data: parsed, fromCache: true };
        }
      }
    } catch {
      // Fall back to bundled defaults cleanly
    }
  }
  return { data: buildDefaultPublicCmsData(), fromCache: false };
}

export const CmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [{ data: initialData, fromCache }] = useState(() => readInitialCmsState());
  const [cms, setCms] = useState<CmsPublicData>(initialData);
  const [isLoaded, setIsLoaded] = useState<boolean>(fromCache);
  const signatureRef = useRef<string>('');

  if (!signatureRef.current) {
    signatureRef.current = cmsContentSignature(cms);
  }

  const refreshCms = useCallback(async () => {
    try {
      const response = await fetch('/api/cms/bootstrap', { cache: 'no-store' });
      if (!response.ok) return;
      const data = (await response.json()) as CmsPublicData;
      if (data && data.settings && Array.isArray(data.brands)) {
        try {
          window.sessionStorage.setItem(CMS_SESSION_CACHE_KEY, JSON.stringify(data));
        } catch {
          // Ignore storage quota errors
        }
        const nextSig = cmsContentSignature(data);
        if (nextSig !== signatureRef.current) {
          signatureRef.current = nextSig;
          setCms(data);
        }
      }
    } catch {
      // Keep bundled/cached data cleanly if API is unreachable during static fallback
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshCms();
  }, [refreshCms]);

  const value = useMemo(
    () => ({
      cms,
      isLoaded,
      refreshCms,
    }),
    [cms, isLoaded, refreshCms]
  );

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
};

export function useCms(): CmsContextValue {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error('useCms must be used within a CmsProvider');
  }
  return ctx;
}
