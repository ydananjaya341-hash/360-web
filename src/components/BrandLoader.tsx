import React, { useMemo } from 'react';

interface BrandLoaderProps {
  variant?: 'splash' | 'route';
}

const PETAL_COUNT = 8;

function createPetalPath(index: number, total = PETAL_COUNT): string {
  const center = 54;
  const innerR = 16.5;
  const outerR = 38;
  const stepAngle = (Math.PI * 2) / total;
  const baseAngle = index * stepAngle;
  const halfInner = 0.175;
  const halfOuter = 0.23;

  const p1x = center + innerR * Math.cos(baseAngle - halfInner);
  const p1y = center + innerR * Math.sin(baseAngle - halfInner);
  const p2x = center + outerR * Math.cos(baseAngle - halfOuter);
  const p2y = center + outerR * Math.sin(baseAngle - halfOuter);
  const p3x = center + outerR * Math.cos(baseAngle + halfOuter);
  const p3y = center + outerR * Math.sin(baseAngle + halfOuter);
  const p4x = center + innerR * Math.cos(baseAngle + halfInner);
  const p4y = center + innerR * Math.sin(baseAngle + halfInner);

  return `M ${p1x.toFixed(2)} ${p1y.toFixed(2)} L ${p2x.toFixed(2)} ${p2y.toFixed(
    2
  )} A ${outerR} ${outerR} 0 0 1 ${p3x.toFixed(2)} ${p3y.toFixed(2)} L ${p4x.toFixed(
    2
  )} ${p4y.toFixed(2)} A ${innerR} ${innerR} 0 0 0 ${p1x.toFixed(2)} ${p1y.toFixed(2)} Z`;
}

const PETAL_PATHS = Array.from({ length: PETAL_COUNT }, (_, i) => createPetalPath(i));

/**
 * Pure GPU-composited vector loader modeled after the 360 Management mark:
 * Uses CSS transform/opacity keyframes synchronized to wall-clock phase so the
 * spinning gear & directional pointer stay silky smooth (60/120fps) even across
 * multi-page navigation and React hydration.
 */
export const BrandApertureMark: React.FC<{ size?: number; className?: string }> = ({
  size,
  className = 'w-[66px] h-[66px] sm:w-[90px] sm:h-[90px] md:w-[104px] md:h-[104px]',
}) => {
  // Synchronize CSS keyframe phase with wall-clock time so pre-boot HTML curtain
  // and React BrandLoader match seamlessly without rotation reset/jump.
  const phase = useMemo(() => {
    const now = Date.now();
    return {
      spinDelay: `-${now % 6400}ms`,
      pulseDelay: `-${now % 1650}ms`,
      haloDelay: `-${now % 2200}ms`,
    };
  }, []);

  return (
    <div
      className={`relative flex items-center justify-center select-none ${size ? '' : className}`}
      style={size ? { width: size, height: size } : undefined}
      aria-label="Loading 360 Management"
      role="status"
    >
      {/* Subtle Crimson Ambient Halo */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full loader-360-halo"
        style={{
          animationDelay: phase.haloDelay,
          background:
            'radial-gradient(circle at 46% 52%, rgba(229,27,50,0.4) 0%, rgba(229,27,50,0.08) 54%, transparent 74%)',
        }}
      />

      <svg viewBox="0 0 120 120" className="relative z-10 w-full h-full overflow-visible">
        {/* Precision Dashed Outer Guide Arc around the 8-tooth wheel */}
        <circle
          cx="54"
          cy="64"
          r="43.5"
          fill="none"
          stroke="rgba(229,27,50,0.18)"
          strokeWidth="1.1"
          strokeDasharray="3 5"
        />

        {/* Rotating 8-Tooth Crimson Gear/Sun Wheel */}
        <g transform="translate(0, 10)">
          <g className="loader-360-wheel" style={{ animationDelay: phase.spinDelay }}>
            {PETAL_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="#e51b32"
                className="loader-360-petal"
                style={{ animationDelay: `${idx * 0.14}s` }}
              />
            ))}
          </g>

          {/* Inner Core Accent Ring */}
          <circle
            cx="54"
            cy="54"
            r="13.5"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
        </g>

        {/* Upper-Right Directional Arrow Emblem */}
        <g transform="translate(93, 25)">
          <circle
            cx="0"
            cy="0"
            r="10.5"
            fill="none"
            stroke="#e51b32"
            strokeWidth="1.4"
            className="loader-360-beacon"
            style={{ animationDelay: phase.pulseDelay }}
          />
          <circle
            cx="0"
            cy="0"
            r="10.5"
            fill="none"
            stroke="#ff5c6f"
            strokeWidth="1"
            className="loader-360-beacon"
            style={{ animationDelay: `calc(${phase.pulseDelay} - 550ms)` }}
          />

          <circle cx="0" cy="0" r="10.5" fill="#e51b32" />

          <g className="loader-360-arrow" style={{ animationDelay: phase.pulseDelay }}>
            <path d="M -4.8 -1.2 L 5.0 -4.8 L 1.2 5.0 L -0.4 0.6 Z" fill="#FFFFFF" />
          </g>
        </g>
      </svg>
    </div>
  );
};

export const BrandLoader: React.FC<BrandLoaderProps> = ({ variant = 'route' }) => {
  if (variant === 'splash') {
    return (
      <div
        className="fixed inset-0 z-[80] flex flex-col items-center justify-center px-6 select-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, #30050b 0%, #120306 45%, #080808 100%)',
        }}
      >
        <BrandApertureMark className="w-[64px] h-[64px] sm:w-[90px] sm:h-[90px] md:w-[108px] md:h-[108px]" />
      </div>
    );
  }

  return (
    <div className="min-h-[55vh] sm:min-h-[65vh] bg-[#080808] flex items-center justify-center px-6">
      <BrandApertureMark className="w-[54px] h-[54px] sm:w-[74px] sm:h-[74px] md:w-[86px] md:h-[86px]" />
    </div>
  );
};
