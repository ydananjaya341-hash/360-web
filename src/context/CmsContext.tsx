import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { buildDefaultPublicCmsData } from '../data/defaultCmsState';
import type { CmsPublicData } from '../types/cms';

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

export const CmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cms, setCms] = useState<CmsPublicData>(() => buildDefaultPublicCmsData());
  const [isLoaded, setIsLoaded] = useState(false);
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
        const nextSig = cmsContentSignature(data);
        if (nextSig !== signatureRef.current) {
          signatureRef.current = nextSig;
          setCms(data);
        }
      }
    } catch {
      // Keep bundled defaults cleanly if API is unreachable during static fallback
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
