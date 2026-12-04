import React, { useEffect, useMemo, useState } from 'react';
import { trimTransparentLogoToDataUrl } from '../utils/logoTrim';

export interface OpticalLogoBox {
  /** Target visual pixel area (width * height) so square badges and wide wordmarks look equally sized. */
  targetArea: number;
  minW?: number;
  maxW: number;
  minH?: number;
  maxH: number;
}

interface AutoFitLogoProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
  disableTrim?: boolean;
  opticalBox?: OpticalLogoBox;
  align?: 'center' | 'left';
}

function computeOpticalDimensions(
  naturalW: number,
  naturalH: number,
  box: OpticalLogoBox
): { width: number; height: number } | null {
  if (naturalW <= 0 || naturalH <= 0) return null;

  const ratio = naturalW / naturalH;
  const minW = box.minW ?? 24;
  const maxW = box.maxW;
  const minH = box.minH ?? 20;
  const maxH = box.maxH;

  let width = Math.sqrt(box.targetArea * ratio);
  let height = Math.sqrt(box.targetArea / ratio);

  if (width > maxW) {
    width = maxW;
    height = width / ratio;
  } else if (width < minW) {
    width = minW;
    height = width / ratio;
  }

  if (height > maxH) {
    height = maxH;
    width = height * ratio;
  } else if (height < minH) {
    height = minH;
    width = height * ratio;
  }

  // Final safeguard inside bounds
  width = Math.min(maxW, Math.max(minW, width));
  height = Math.min(maxH, Math.max(minH, height));

  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Automatically trims excess transparent padding around uploaded PNG/WebP logos
 * and scales/centers the visible artwork cleanly inside its allocated box.
 * When `opticalBox` is provided, normalizes visual area across square & wide logos.
 */
export const AutoFitLogo: React.FC<AutoFitLogoProps> = ({
  src,
  alt,
  className = 'w-full h-full',
  imgClassName = '',
  loading = 'lazy',
  disableTrim = false,
  opticalBox,
  align = 'center',
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    setResolvedSrc(src);
    setNaturalSize(null);
    if (!src || disableTrim) return;

    let cancelled = false;
    void trimTransparentLogoToDataUrl(src).then((trimmed) => {
      if (!cancelled && trimmed) {
        setResolvedSrc(trimmed);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [src, disableTrim]);

  const opticalSize = useMemo(() => {
    if (!opticalBox || !naturalSize) return null;
    return computeOpticalDimensions(naturalSize.w, naturalSize.h, opticalBox);
  }, [opticalBox, naturalSize]);

  const justifyClass = align === 'left' ? 'justify-start' : 'justify-center';
  const objPosClass = align === 'left' ? 'object-left' : 'object-center';

  return (
    <span
      className={`relative inline-flex items-center ${justifyClass} overflow-hidden shrink-0 select-none ${className}`}
    >
      <img
        src={resolvedSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const nw = e.currentTarget.naturalWidth;
          const nh = e.currentTarget.naturalHeight;
          if (nw > 0 && nh > 0) {
            setNaturalSize({ w: nw, h: nh });
          }
        }}
        style={
          opticalSize
            ? { width: `${opticalSize.width}px`, height: `${opticalSize.height}px` }
            : undefined
        }
        className={`${
          opticalSize
            ? `object-contain ${objPosClass}`
            : `max-w-full max-h-full w-auto h-auto object-contain ${objPosClass}`
        } pointer-events-none ${imgClassName}`}
      />
    </span>
  );
};
