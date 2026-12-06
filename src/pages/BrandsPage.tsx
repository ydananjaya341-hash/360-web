import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PageMeta } from '../components/PageMeta';
import { EnquirySection } from '../components/EnquirySection';
import { AutoFitLogo } from '../components/AutoFitLogo';
import { BrandLogoMark } from '../components/BrandMarks';
import { EASE_CINEMATIC, EASE_HOVER, VIEWPORT_REVEAL } from '../components/MotionPrimitives';
import { useCms } from '../context/CmsContext';
import { sanitizeSafeUrl } from '../utils/cmsHelpers';

interface BrandPortfolioCard {
  id: string;
  name: string;
  categoryTitle: string;
  description: string;
  bullets: string[];
  exploreLabel: string;
  href: string;
}

const BRAND_PORTFOLIO_CARDS: BrandPortfolioCard[] = [
  {
    id: 'rewave-studio',
    name: 'Rewave Studio',
    categoryTitle: 'MARKETING SOLUTIONS',
    description:
      'Delivering creative marketing strategies, digital solutions, branding, and promotional services to build strong brand identities and drive business growth.',
    bullets: [
      'Social Media Marketing & Management.',
      'Website Design & Development.',
      'Corporate Photography & Videography.',
      'Corporate Podcast Production.',
      'Graphic Design & Creative Solutions.',
      'Printing & Product Services.',
    ],
    exploreLabel: 'Explore Rewave Studio',
    href: 'https://rewave.360management.lk',
  },
  {
    id: 'nexcen',
    name: 'NEXCEN',
    categoryTitle: 'DIGITAL & ADMIN SOLUTIONS',
    description:
      'Providing digital, ERP, web development, and administrative solutions to streamline business operations and improve organizational efficiency.',
    bullets: [
      'Website Development.',
      'Business Management Systems.',
      'Business Process Automation.',
      'Web & Mobile Applications.',
      'AI & Intelligent Solutions.',
      'Cloud & Digital Transformation.',
    ],
    exploreLabel: 'Explore Nexcen',
    href: 'https://nexcen.360management.lk',
  },
  {
    id: 'bizfin-corporate',
    name: 'BizFin Corporate',
    categoryTitle: 'ACCOUNTING & FINANCE SOLUTIONS',
    description:
      'Offering professional accounting, financial management, and business registration services to support financial stability and business success.',
    bullets: [
      'Management Accounting.',
      'Accounting Assignments.',
      'Tax – Personal & Corporate.',
      'Company Registrations – BR.',
      'Accounting Management Systems.',
      'EPF & ETF Services.',
      'Internal & External Audits.',
    ],
    exploreLabel: 'Explore BizFin Corporate',
    href: 'https://bizfin.360management.lk',
  },
  {
    id: 'hire-now-lanka',
    name: 'Hire Now Lanka',
    categoryTitle: 'HUMAN RESOURCE SOLUTIONS',
    description:
      'Providing comprehensive HR solutions, including recruitment and workforce management, to help businesses build and manage effective teams.',
    bullets: [
      'Man Power Services.',
      'Recruitment Services.',
      'Training Programs.',
      'Motivational Programs.',
      'Human Resource Management Systems.',
      'ETF & EPF Services.',
    ],
    exploreLabel: 'Explore Hire Now Lanka',
    href: 'https://hirenow.360management.lk',
  },
];

interface RippleWave {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

/**
 * Interactive Tablet Screen placed cleanly ON TOP of the tablet's inner display area (z-20 above z-10 bezel):
 * - Centered Poppins + Lucida Calligraphy typography ("Bringing Every Business Function Together.")
 * - Zero client logos inside the tablet
 * - Smooth crossfade to the official 360 Management logo when cursor enters / hovers (or taps on mobile)
 * - Exclusive kinetic cursor canvas inside the tablet screen:
 *   Multi-ribbon harmonic silk wave interference + magnetic geometric constellation + luminous crimson velocity trail & ripples
 */
const InteractiveTabletShowcase: React.FC<{ logo360Src: string }> = ({ logo360Src }) => {
  const prefersReduced = useReducedMotion();
  const screenRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isActive, setIsActive] = useState(false);

  const pointerRef = useRef<{
    x: number;
    y: number;
    smoothX: number;
    smoothY: number;
    vx: number;
    vy: number;
    active: boolean;
    energy: number;
  }>({
    x: 0,
    y: 0,
    smoothX: 0,
    smoothY: 0,
    vx: 0,
    vy: 0,
    active: false,
    energy: 0,
  });

  const trailRef = useRef<TrailPoint[]>([]);
  const ripplesRef = useRef<RippleWave[]>([]);
  const lastRipplePosRef = useRef<{ x: number; y: number }>({ x: -999, y: -999 });

  const touchDecayTimerRef = useRef<number | null>(null);
  const touchLogoTimerRef = useRef<number | null>(null);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
    wasActive: boolean;
    pointerType: string;
  }>({ startX: 0, startY: 0, moved: false, wasActive: false, pointerType: 'mouse' });
  const isActiveRef = useRef(isActive);
  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    if (prefersReduced) return;
    const canvas = canvasRef.current;
    const container = screenRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let isVisible = true;
    let width = 0;
    let height = 0;
    const startTime = performance.now();

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!pointerRef.current.active && pointerRef.current.x === 0 && pointerRef.current.y === 0) {
        pointerRef.current.x = width * 0.5;
        pointerRef.current.y = height * 0.5;
        pointerRef.current.smoothX = width * 0.5;
        pointerRef.current.smoothY = height * 0.5;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = Boolean(entry?.isIntersecting);
        if (nextVisible && !isVisible) {
          isVisible = true;
          rafId = requestAnimationFrame(render);
        } else {
          isVisible = nextVisible;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(container);

    const render = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      const t = (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      const p = pointerRef.current;
      // Ambient idle focal drift when user isn't hovering/touching so mobile sees continuous living kinetics
      const ambientX = width * (0.5 + Math.sin(t * 0.52) * 0.25);
      const ambientY = height * (0.5 + Math.cos(t * 0.38) * 0.14);
      const targetX = p.active ? p.x : ambientX;
      const targetY = p.active ? p.y : ambientY;

      const prevSmoothX = p.smoothX;
      const prevSmoothY = p.smoothY;
      p.smoothX += (targetX - p.smoothX) * (p.active ? 0.22 : 0.048);
      p.smoothY += (targetY - p.smoothY) * (p.active ? 0.22 : 0.048);
      p.vx = p.smoothX - prevSmoothX;
      p.vy = p.smoothY - prevSmoothY;
      const speed = Math.hypot(p.vx, p.vy);
      p.energy += ((p.active ? 1 : 0.42) - p.energy) * 0.085;

      const influenceRadius = width < 480 ? 124 : 184;

      // 1. Soft Luminous Crimson Aurora Gradient around active pointer/finger or ambient hub
      if (p.energy > 0.02) {
        const aura = ctx.createRadialGradient(
          p.smoothX,
          p.smoothY,
          4,
          p.smoothX,
          p.smoothY,
          influenceRadius * 1.2
        );
        aura.addColorStop(0, `rgba(229, 27, 50, ${(0.24 * p.energy).toFixed(3)})`);
        aura.addColorStop(0.45, `rgba(229, 27, 50, ${(0.1 * p.energy).toFixed(3)})`);
        aura.addColorStop(1, 'rgba(229, 27, 50, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Meaningful "Four Business Functions Converging Together" Orbital Streams
      const functionCorners = [
        { x: width * 0.14, y: height * 0.2 },
        { x: width * 0.86, y: height * 0.2 },
        { x: width * 0.14, y: height * 0.8 },
        { x: width * 0.86, y: height * 0.8 },
      ];
      functionCorners.forEach((corner, idx) => {
        const orbitX = corner.x + Math.sin(t * 1.05 + idx * 1.57) * (width * 0.05);
        const orbitY = corner.y + Math.cos(t * 0.9 + idx * 1.57) * (height * 0.06);
        const midX = (orbitX + p.smoothX) * 0.5 + Math.sin(t * 1.6 + idx * 2.1) * 26;
        const midY = (orbitY + p.smoothY) * 0.5 + Math.cos(t * 1.4 + idx * 2.1) * 20;

        const streamGrad = ctx.createLinearGradient(orbitX, orbitY, p.smoothX, p.smoothY);
        const baseAlpha = 0.08 + p.energy * 0.28;
        streamGrad.addColorStop(0, `rgba(40, 40, 48, ${(baseAlpha * 0.35).toFixed(3)})`);
        streamGrad.addColorStop(0.65, `rgba(229, 27, 50, ${(baseAlpha * 0.85).toFixed(3)})`);
        streamGrad.addColorStop(1, `rgba(229, 27, 50, ${(baseAlpha * 1.1).toFixed(3)})`);

        ctx.beginPath();
        ctx.moveTo(orbitX, orbitY);
        ctx.quadraticCurveTo(midX, midY, p.smoothX, p.smoothY);
        ctx.strokeStyle = streamGrad;
        ctx.lineWidth = p.active ? 1.5 : 1.05;
        ctx.stroke();

        const travel = (t * 0.48 + idx * 0.25) % 1;
        const inv = 1 - travel;
        const dotX = inv * inv * orbitX + 2 * inv * travel * midX + travel * travel * p.smoothX;
        const dotY = inv * inv * orbitY + 2 * inv * travel * midY + travel * travel * p.smoothY;
        ctx.beginPath();
        ctx.arc(dotX, dotY, p.active ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(229, 27, 50, ${(0.35 + p.energy * 0.55).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(orbitX, orbitY, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(229, 27, 50, ${(0.18 + p.energy * 0.26).toFixed(3)})`;
        ctx.fill();
      });

      // 3. Flowing Multi-Ribbon Harmonic Silk Waves reacting smoothly to cursor or finger
      const ribbonCount = 5;
      for (let r = 0; r < ribbonCount; r++) {
        const norm = r / (ribbonCount - 1);
        const baseY = height * (0.22 + norm * 0.56);
        const phase = t * (1.2 + r * 0.18) + r * 1.3;

        ctx.beginPath();
        const stepX = width < 480 ? 9 : 10;
        for (let x = 0; x <= width + stepX; x += stepX) {
          let y =
            baseY +
            Math.sin(x * 0.012 + phase) * (8.5 + r * 1.6) +
            Math.cos(x * 0.006 - t * 0.85 + r) * 5.5;

          if (p.energy > 0.01) {
            const dx = x - p.smoothX;
            const dy = baseY - p.smoothY;
            const dist = Math.hypot(dx, dy);
            if (dist < influenceRadius * 1.28) {
              const force = Math.pow(1 - dist / (influenceRadius * 1.28), 2) * p.energy;
              const pull = (p.smoothY - baseY) * 0.44;
              const ripple = Math.sin(dist * 0.07 - t * 6.5) * (15 + Math.min(speed, 18) * 0.6);
              y += (pull + ripple) * force;
            }
          }

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const ribbonGrad = ctx.createLinearGradient(0, baseY - 25, width, baseY + 25);
        const alphaBase = 0.055 + p.energy * 0.145;
        const focus = Math.max(0.15, Math.min(0.85, p.smoothX / Math.max(1, width)));
        ribbonGrad.addColorStop(0, `rgba(25, 25, 32, ${(alphaBase * 0.45).toFixed(3)})`);
        ribbonGrad.addColorStop(
          Math.max(0, focus - 0.18),
          `rgba(229, 27, 50, ${(alphaBase * 0.9).toFixed(3)})`
        );
        ribbonGrad.addColorStop(focus, `rgba(229, 27, 50, ${(alphaBase * 1.95).toFixed(3)})`);
        ribbonGrad.addColorStop(
          Math.min(1, focus + 0.18),
          `rgba(229, 27, 50, ${(alphaBase * 0.9).toFixed(3)})`
        );
        ribbonGrad.addColorStop(1, `rgba(25, 25, 32, ${(alphaBase * 0.45).toFixed(3)})`);
        ctx.strokeStyle = ribbonGrad;
        ctx.lineWidth = r === 2 ? 1.65 : 1.1;
        ctx.stroke();
      }

      // 4. Magnetic Constellation Grid + Dynamic Proximity Mesh Links
      const spacing = width < 480 ? 24 : 32;
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;
      const hotNodes: Array<{ x: number; y: number; force: number }> = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const baseX = offsetX + c * spacing;
          const baseY = offsetY + r * spacing;
          let drawX = baseX;
          let drawY = baseY;
          let dotRadius = 1.05;
          let dotAlpha = 0.085;
          let force = 0;

          if (p.energy > 0.01) {
            const dx = baseX - p.smoothX;
            const dy = baseY - p.smoothY;
            const dist = Math.hypot(dx, dy);
            if (dist < influenceRadius && dist > 0.001) {
              force = (1 - dist / influenceRadius) * p.energy;
              const swirl = Math.sin(force * Math.PI) * 10;
              drawX += (dx / dist) * swirl - (dy / dist) * force * 4.5;
              drawY += (dy / dist) * swirl + (dx / dist) * force * 4.5;
              dotRadius = 1.1 + force * 2.3;
              dotAlpha = 0.11 + force * 0.56;
              if (force > 0.28) {
                hotNodes.push({ x: drawX, y: drawY, force });
              }
            }
          }

          ctx.beginPath();
          ctx.arc(drawX, drawY, dotRadius, 0, Math.PI * 2);
          ctx.fillStyle =
            force > 0.18
              ? `rgba(229, 27, 50, ${dotAlpha.toFixed(3)})`
              : `rgba(32, 32, 38, ${dotAlpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      const linkDist = spacing * 1.48;
      for (let i = 0; i < hotNodes.length; i++) {
        for (let j = i + 1; j < hotNodes.length; j++) {
          const a = hotNodes[i];
          const b = hotNodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < linkDist) {
            const lineAlpha = Math.min(a.force, b.force) * (1 - d / linkDist) * 0.44;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(229, 27, 50, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.95;
            ctx.stroke();
          }
        }
      }

      // 5. Tapered Silk Ribbon Trail following pointer/finger velocity
      const trail = trailRef.current;
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += 1;
        if (trail[i].age > 26) {
          trail.splice(i, 1);
        }
      }
      if (trail.length > 2) {
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const life = 1 - curr.age / 26;
          if (life <= 0) continue;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = `rgba(229, 27, 50, ${(life * 0.46).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.2, life * 4.8);
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      // 6. Concentric Harmonic Ripple Pulses
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += rp.speed;
        rp.alpha *= 0.94;
        if (rp.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(229, 27, 50, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 7. Precision 360° Segmented Gyro Reticle beneath active pointer or fingertip
      if (p.active && p.energy > 0.15) {
        ctx.save();
        ctx.translate(p.smoothX, p.smoothY);
        ctx.rotate(t * 1.8);
        const segCount = 8;
        const rInner = 11 + Math.sin(t * 5) * 1.2;
        for (let s = 0; s < segCount; s++) {
          const angle = (s * Math.PI * 2) / segCount;
          ctx.beginPath();
          ctx.arc(0, 0, rInner, angle, angle + (Math.PI * 2) / segCount - 0.28);
          ctx.strokeStyle = `rgba(229, 27, 50, ${(0.55 * p.energy).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    const pushSample = (x: number, y: number, spawnRippleThreshold = 26) => {
      if (!pointerRef.current.active) {
        pointerRef.current.smoothX = x;
        pointerRef.current.smoothY = y;
      }
      pointerRef.current.x = x;
      pointerRef.current.y = y;
      pointerRef.current.active = true;

      trailRef.current.push({ x, y, age: 0 });
      if (trailRef.current.length > 32) {
        trailRef.current.shift();
      }

      const distFromLastRipple = Math.hypot(
        x - lastRipplePosRef.current.x,
        y - lastRipplePosRef.current.y
      );
      if (distFromLastRipple > spawnRippleThreshold) {
        ripplesRef.current.push({ x, y, r: 8, alpha: 0.48, speed: 2.2 });
        if (ripplesRef.current.length > 14) ripplesRef.current.shift();
        lastRipplePosRef.current = { x, y };
      }
    };

    const scheduleTouchReset = (delayMs = 1750) => {
      if (touchDecayTimerRef.current !== null) {
        window.clearTimeout(touchDecayTimerRef.current);
      }
      touchDecayTimerRef.current = window.setTimeout(() => {
        pointerRef.current.active = false;
      }, delayMs);

      if (touchLogoTimerRef.current !== null) {
        window.clearTimeout(touchLogoTimerRef.current);
      }
      touchLogoTimerRef.current = window.setTimeout(() => {
        setIsActive(false);
      }, delayMs);
    };

    const cancelTouchTimers = () => {
      if (touchDecayTimerRef.current !== null) {
        window.clearTimeout(touchDecayTimerRef.current);
        touchDecayTimerRef.current = null;
      }
      if (touchLogoTimerRef.current !== null) {
        window.clearTimeout(touchLogoTimerRef.current);
        touchLogoTimerRef.current = null;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      cancelTouchTimers();
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      gestureRef.current = {
        startX: x,
        startY: y,
        moved: false,
        wasActive: isActiveRef.current,
        pointerType: e.pointerType,
      };
      if (e.pointerType !== 'mouse') {
        try {
          container.setPointerCapture(e.pointerId);
        } catch {
          // Ignore browsers without synthetic pointer capture
        }
        // Switch immediately to 360 Management logo when touching/moving finger on mobile
        setIsActive(true);
      }
      pointerRef.current.x = x;
      pointerRef.current.y = y;
      pointerRef.current.smoothX = x;
      pointerRef.current.smoothY = y;
      pointerRef.current.active = true;
      ripplesRef.current.push({ x, y, r: 10, alpha: 0.58, speed: 2.7 });
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (e.pointerType !== 'mouse') {
        cancelTouchTimers();
        if (!isActiveRef.current) {
          setIsActive(true);
        }
        const dist = Math.hypot(x - gestureRef.current.startX, y - gestureRef.current.startY);
        if (dist > 8) {
          gestureRef.current.moved = true;
        }
      }
      pushSample(x, y, e.pointerType === 'mouse' ? 30 : 22);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        const rect = container.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (!gestureRef.current.moved && gestureRef.current.wasActive) {
          // If already open when user tapped without dragging, toggle cleanly back to typography
          cancelTouchTimers();
          setIsActive(false);
          pointerRef.current.active = false;
        } else {
          // Keep 360 logo & trailing kinetic wave visible briefly after finger release/swipe
          ripplesRef.current.push({ x, y, r: 12, alpha: 0.65, speed: 2.9 });
          scheduleTouchReset(gestureRef.current.moved ? 1600 : 2400);
        }
      }
    };

    const handleTouchMoveFallback = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      cancelTouchTimers();
      if (!isActiveRef.current) {
        setIsActive(true);
      }
      const rect = container.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, touch.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, touch.clientY - rect.top));
      const dist = Math.hypot(x - gestureRef.current.startX, y - gestureRef.current.startY);
      if (dist > 8) {
        gestureRef.current.moved = true;
      }
      pushSample(x, y, 22);
    };

    const handlePointerEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointerRef.current.x = x;
      pointerRef.current.y = y;
      pointerRef.current.smoothX = x;
      pointerRef.current.smoothY = y;
      pointerRef.current.active = true;
      setIsActive(true);
      ripplesRef.current.push({ x, y, r: 10, alpha: 0.52, speed: 2.5 });
    };

    const handlePointerLeave = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerRef.current.active = false;
      setIsActive(false);
    };

    container.addEventListener('pointerenter', handlePointerEnter);
    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('pointercancel', handlePointerUp);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('touchmove', handleTouchMoveFallback, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      cancelTouchTimers();
      ro.disconnect();
      io.disconnect();
      container.removeEventListener('pointerenter', handlePointerEnter);
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerUp);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('touchmove', handleTouchMoveFallback);
    };
  }, [prefersReduced]);

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.72, ease: EASE_CINEMATIC }}
      className="relative w-full max-w-[820px] mx-auto select-none"
    >
      <div className="relative w-full aspect-[3/2]">
        {/* Tablet Metallic Bezel Base Layer (z-10) */}
        <img
          src="/assets/360-management/TAB_Png_afcf1d23.png"
          alt="360 Management Tablet Showcase"
          fetchPriority="high"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          className="pointer-events-none relative z-10 w-full h-full object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.28)]"
        />

        {/* Interactive Screen Layer cleanly positioned INSIDE bezel over the opaque screen area (z-20) */}
        <div
          ref={screenRef}
          onClick={(e) => {
            // Desktop mouse click toggles headline <-> logo immediately; touch is handled cleanly via pointerdown/move/up
            if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
              if (e.detail > 0) {
                setIsActive((prev) => !prev);
              }
            }
          }}
          style={{ touchAction: 'none' }}
          role="region"
          aria-label="360 Management Interactive Brand Showcase"
          className="absolute left-[9.92%] right-[9.96%] top-[12.12%] bottom-[12.12%] rounded-[10px] sm:rounded-[20px] md:rounded-[24px] overflow-hidden bg-gradient-to-br from-[#f6f6f8] via-[#efefef] to-[#e7e7ec] flex items-center justify-center px-3 sm:px-8 cursor-pointer z-20"
        >
          {/* Interactive Cursor Silk Wave / 4-Function Convergence Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          />

          {/* Centered Typography <-> 360 Management Logo Crossfade */}
          <AnimatePresence mode="wait">
            {!isActive ? (
              <motion.div
                key="headline"
                initial={prefersReduced ? false : { opacity: 0, scale: 0.95, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -6 }}
                transition={{ duration: 0.3, ease: EASE_CINEMATIC }}
                className="relative z-10 w-full text-center pointer-events-none flex items-center justify-center"
              >
                <h1
                  className="text-center text-[#222226] font-light"
                  style={{ fontFamily: "'Poppins', sans-serif" }}
                >
                  <span className="block text-[14.5px] sm:text-[24px] md:text-[29px] leading-[1.2] tracking-[-0.01em] font-light">
                    Bringing Every Business
                  </span>
                  <span className="block -mt-0.5 sm:-mt-1 leading-[1.08]">
                    <span
                      className="inline-block text-[#e51b32] font-normal pr-1.5 sm:pr-2.5 text-[24px] sm:text-[42px] md:text-[52px]"
                      style={{
                        fontFamily:
                          "'Lucida Calligraphy', 'Apple Chancery', 'Lobster Two', cursive",
                        fontStyle: 'italic',
                      }}
                    >
                      Function
                    </span>
                    <span className="text-[21px] sm:text-[37px] md:text-[46px] font-light tracking-[-0.015em]">
                      Together.
                    </span>
                  </span>
                </h1>
              </motion.div>
            ) : (
              <motion.div
                key="logo360"
                initial={prefersReduced ? false : { opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.32, ease: EASE_CINEMATIC }}
                className="relative z-10 flex items-center justify-center pointer-events-none px-4"
              >
                <AutoFitLogo
                  src={logo360Src}
                  alt="360 Management — Solutions Beyond Boundaries"
                  className="w-[205px] sm:w-[330px] md:w-[390px] h-[68px] sm:h-[112px]"
                  loading="eager"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

export const BrandsPage: React.FC = () => {
  const { cms } = useCms();
  const prefersReduced = useReducedMotion();
  const [activeBrandId, setActiveBrandId] = useState<string>('rewave-studio');

  const logo360Src =
    sanitizeSafeUrl(cms.settings.branding.logoDarkUrl) ||
    '/assets/logo/360_Logo_-_Black_Text__PNG__a57518a5.png';

  const handleBrandsGridTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    const hitEl = document.elementFromPoint(touch.clientX, touch.clientY);
    const cardEl = hitEl?.closest<HTMLElement>('[data-brand-card-id]');
    const cardId = cardEl?.getAttribute('data-brand-card-id');
    if (cardId && cardId !== activeBrandId) {
      setActiveBrandId(cardId);
    }
  };

  const brandsShareDesc =
    'Bringing Every Business Function Together. A diverse portfolio of solutions delivered through our integrated management expertise across Rewave Studio, NEXCEN, BizFin Corporate, and Hire Now Lanka.';
  const brandsHeroImg =
    sanitizeSafeUrl(cms.settings.pageHeroes.brands.bannerImageUrl) ||
    '/assets/images/journal-corporate-overview.jpg';

  return (
    <>
      <PageMeta
        title="Our Ecosystem of Brands | 360 Management"
        description={brandsShareDesc}
        canonicalPath="/brands"
        ogImage={brandsHeroImg}
        seo={{
          metaDescription: brandsShareDesc,
          ogDescription: brandsShareDesc,
          ogImageUrl: brandsHeroImg,
        }}
      />

      {/* TOP HERO: CRIMSON RADIAL TOP TRANSITIONING TO WHITE WITH INTERACTIVE TABLET */}
      <section className="relative overflow-hidden bg-white pt-[86px] sm:pt-[116px] pb-5 sm:pb-10 px-3 sm:px-[5.5%]">
        {/* Crimson Radial Backdrop covering top 62% */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[62%] sm:h-[64%]"
          style={{
            background:
              'radial-gradient(ellipse at 68% 35%, #cf152c 0%, #860a19 36%, #2c0409 70%, #080808 100%)',
          }}
        />
        {/* Subtle architectural grid lines in crimson zone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[62%] sm:h-[64%] opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 max-w-[1160px] mx-auto">
          <InteractiveTabletShowcase logo360Src={logo360Src} />
        </div>
      </section>

      {/* PORTFOLIO HEADING & 2x2 SPECIALIZED BRANDS GRID */}
      <section className="bg-white text-[#161616] pt-3 sm:pt-6 pb-16 sm:pb-20 px-4 sm:px-[5.5%]">
        <div className="max-w-[1040px] mx-auto">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_REVEAL}
            transition={{ duration: 0.6, ease: EASE_CINEMATIC }}
            className="text-center max-w-[740px] mx-auto"
          >
            <h2
              className="text-[17.5px] sm:text-[28px] md:text-[34px] font-medium leading-[1.3] tracking-tight text-[#161616]"
              style={{ fontFamily: "'Poppins', 'Montserrat', sans-serif" }}
            >
              A diverse portfolio of solutions,
              <br className="hidden sm:inline" /> delivered through our{' '}
              <span className="font-bold text-[#e51b32]">integrated</span>
              <br className="hidden sm:inline" /> management expertise.
            </h2>
            <div className="mt-4 sm:mt-5 h-[1.5px] w-full max-w-[540px] mx-auto bg-[#e51b32]/80" />
          </motion.div>

          {/* 2x2 Brand Cards Grid — Dynamically Linked to CMS/Backend Uploaded Brand Logos + Desktop Hover & Mobile Touch Crimson Highlight */}
          <div
            onTouchMove={handleBrandsGridTouchMove}
            className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
          >
            {BRAND_PORTFOLIO_CARDS.map((brand, idx) => {
              const cmsBrand = cms.brands.find(
                (b) => b.id === brand.id || b.slug === brand.id
              );
              const isHighlighted = activeBrandId === brand.id;
              const tone = isHighlighted ? 'light' : 'dark';
              const customLightUrl = sanitizeSafeUrl(cmsBrand?.logoLightUrl);
              const customDarkUrl = sanitizeSafeUrl(cmsBrand?.logoDarkUrl);

              return (
                <motion.article
                  key={brand.id}
                  data-brand-card-id={brand.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_REVEAL}
                  transition={{
                    duration: 0.52,
                    delay: (idx % 2) * 0.08,
                    ease: EASE_CINEMATIC,
                  }}
                  whileHover={prefersReduced ? undefined : { y: -4 }}
                  onMouseEnter={() => setActiveBrandId(brand.id)}
                  onPointerDown={() => setActiveBrandId(brand.id)}
                  onTouchStart={() => setActiveBrandId(brand.id)}
                  onFocus={() => setActiveBrandId(brand.id)}
                  className={`group rounded-[16px] p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 ${
                    isHighlighted
                      ? 'text-white border border-[#b5152a] shadow-[0_20px_48px_-14px_rgba(140,12,28,0.45)]'
                      : 'bg-[#f6f6f7] text-[#161616] border border-[#e51b32]/75 hover:border-[#e51b32] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.08)]'
                  }`}
                  style={
                    isHighlighted
                      ? {
                          background:
                            'linear-gradient(155deg, #c41229 0%, #6d0816 44%, #120306 100%)',
                        }
                      : undefined
                  }
                >
                  <div>
                    {/* Brand Logo linked cleanly at balanced original size */}
                    <div className="min-h-[54px] flex items-center justify-start">
                      <BrandLogoMark
                        brandId={cmsBrand?.id || brand.id}
                        customLightUrl={customLightUrl}
                        customDarkUrl={customDarkUrl}
                        altName={cmsBrand?.name || brand.name}
                        tone={tone}
                        preferHorizontal
                        align="left"
                        className="w-[155px] sm:w-[190px] h-[48px] sm:h-[52px]"
                      />
                    </div>

                    {/* Category Heading */}
                    <h3
                      className={`mt-6 font-display text-[13px] sm:text-[14px] font-extrabold tracking-[0.06em] uppercase transition-colors duration-300 ${
                        isHighlighted ? 'text-white' : 'text-[#e51b32]'
                      }`}
                    >
                      {brand.categoryTitle}
                    </h3>

                    {/* Summary Description (Clean justified edges) */}
                    <p
                      className={`mt-2.5 text-[13px] leading-[1.65] text-justify transition-colors duration-300 ${
                        isHighlighted ? 'text-white/90' : 'text-[#2e2e32]'
                      }`}
                    >
                      {brand.description}
                    </p>

                    {/* Service Bullet List */}
                    <ul
                      className={`mt-4 space-y-1.5 pl-4 text-[12.5px] sm:text-[13px] leading-[1.55] list-disc transition-colors duration-300 ${
                        isHighlighted
                          ? 'text-white/90 marker:text-white/80'
                          : 'text-[#222226] marker:text-[#222226]'
                      }`}
                    >
                      {brand.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Explore External Brand Subdomain CTA */}
                  <div className="mt-7 pt-2 flex justify-end">
                    <motion.a
                      href={brand.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={prefersReduced ? undefined : { scale: 1.03 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                      transition={{ duration: 0.2, ease: EASE_HOVER }}
                      className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#e51b32] text-white font-display text-[12px] font-bold tracking-wide hover:bg-[#c91429] shadow-[0_8px_20px_-6px_rgba(229,27,50,0.55)] transition-colors"
                    >
                      <span>{brand.exploreLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </motion.a>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* BOTTOM ENQUIRY SECTION */}
      <EnquirySection />
    </>
  );
};
