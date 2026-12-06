import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PageMeta } from '../components/PageMeta';
import { PageLink } from '../components/PageLink';
import type { JournalMediaAsset } from '../data/newsJournal';
import { BrandLogoMark, BrandWordmark360 } from '../components/BrandMarks';
import { AutoFitLogo } from '../components/AutoFitLogo';
import { EnquirySection } from '../components/EnquirySection';
import { DarkSectionShell } from '../components/DesignSystem';
import { EASE_CINEMATIC, VIEWPORT_REVEAL } from '../components/MotionPrimitives';
import { useCms } from '../context/CmsContext';
import type { CmsNewsArticle } from '../types/cms';
import { sanitizeSafeUrl, sanitizeSlug } from '../utils/cmsHelpers';

/**
 * Continuous Auto-Scrolling "More News" Carousel rendered below individual News articles (/news/:slug).
 * - Smoothly auto-scrolls continuously on BOTH mobile and desktop viewports
 * - Pauses automatically when scrolled out of view to keep mobile scrolling fast
 * - Strictly overflow-contained so mobile viewports never zoom out or overflow horizontally
 */
const MoreNewsCard: React.FC<{ item: CmsNewsArticle }> = ({ item }) => (
  <div className="shrink-0 w-[76vw] max-w-[285px] sm:w-[270px] md:w-[290px] lg:w-[310px] flex select-none">
    <PageLink
      to={`/news/${item.slug}`}
      className="group w-full rounded-[14px] sm:rounded-[16px] bg-white border border-neutral-200/90 p-3.5 sm:p-4 flex flex-col justify-between shadow-[0_8px_24px_-10px_rgba(0,0,0,0.12)] hover:border-neutral-300 hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.18)] transition-all duration-300 text-left"
    >
      <div>
        <div className="rounded-[10px] sm:rounded-[12px] overflow-hidden bg-neutral-100 aspect-[16/10]">
          <img
            src={item.coverImage.src}
            alt={item.coverImage.alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
              item.coverImage.focalPointClass || 'object-center'
            }`}
          />
        </div>

        <h3 className="mt-3 sm:mt-3.5 font-display text-[14px] sm:text-[15px] font-bold text-[#161616] leading-snug line-clamp-2 group-hover:text-[#e51b32] transition-colors">
          {item.title}
        </h3>

        <p className="mt-1 text-[11px] font-medium text-[#55555a]">
          {item.publishedLabel}
        </p>

        <div className="mt-2">
          <span className="inline-block px-3 sm:px-3.5 py-0.5 rounded-full bg-[#e51b32] text-white font-display text-[10px] font-semibold">
            {item.category}
          </span>
        </div>

        <p className="mt-2 text-[12px] text-[#3a3a40] leading-relaxed line-clamp-3 text-justify">
          {item.shortIntro}
        </p>
      </div>

      <div className="mt-3 pt-1 flex justify-end">
        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#e51b32] group-hover:translate-x-0.5 transition-transform">
          <span>Read More</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </span>
      </div>
    </PageLink>
  </div>
);

const MoreNewsAutoSlider: React.FC<{ articles: CmsNewsArticle[] }> = ({ articles }) => {
  const prefersReduced = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<HTMLDivElement | null>(null);

  const loopWidthRef = useRef(0);
  const offsetRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isVisibleRef = useRef(true);
  const pausedUntilRef = useRef(0);
  const nudgeAnimRef = useRef<{
    active: boolean;
    startTime: number;
    duration: number;
    startOffset: number;
    delta: number;
  } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    lockedAxis: 'none' | 'x' | 'y';
    moved: boolean;
    startX: number;
    startY: number;
    startOffset: number;
  }>({
    active: false,
    lockedAxis: 'none',
    moved: false,
    startX: 0,
    startY: 0,
    startOffset: 0,
  });

  const wrapOffset = (val: number, loopWidth: number): number => {
    if (loopWidth <= 0) return 0;
    return ((val % loopWidth) + loopWidth) % loopWidth;
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const group = groupRef.current;
    if (!viewport || !track || !group || prefersReduced || articles.length === 0) return;

    const updateWidth = () => {
      const w = group.getBoundingClientRect().width;
      if (w > 0) {
        loopWidthRef.current = w;
        offsetRef.current = wrapOffset(offsetRef.current, w);
        track.style.transform = `translate3d(${-offsetRef.current.toFixed(3)}px, 0, 0)`;
      }
    };
    updateWidth();

    const ro = new ResizeObserver(updateWidth);
    ro.observe(group);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (!isVisibleRef.current) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const loopWidth = loopWidthRef.current;
      if (loopWidth > 0) {
        const nudgeAnim = nudgeAnimRef.current;
        if (nudgeAnim?.active) {
          const progress = Math.min(1, (now - nudgeAnim.startTime) / nudgeAnim.duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          offsetRef.current = wrapOffset(
            nudgeAnim.startOffset + nudgeAnim.delta * eased,
            loopWidth
          );
          if (progress >= 1) {
            nudgeAnimRef.current = null;
          }
          track.style.transform = `translate3d(${-offsetRef.current.toFixed(3)}px, 0, 0)`;
        } else {
          const isPaused =
            isHoveredRef.current ||
            (dragRef.current.active && dragRef.current.lockedAxis === 'x') ||
            now < pausedUntilRef.current;

          if (!isPaused) {
            offsetRef.current = wrapOffset(offsetRef.current + dt * 34, loopWidth);
            track.style.transform = `translate3d(${-offsetRef.current.toFixed(3)}px, 0, 0)`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        isVisibleRef.current = visible;
        if (visible && !rafId) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.01 }
    );
    io.observe(viewport);

    rafId = requestAnimationFrame(tick);

    return () => {
      ro.disconnect();
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [articles.length, prefersReduced]);

  if (articles.length === 0) return null;

  const pauseBriefly = (ms = 1800) => {
    pausedUntilRef.current = performance.now() + ms;
  };

  const nudge = (dir: 'prev' | 'next') => {
    const viewport = viewportRef.current;
    const step = viewport ? Math.min(340, Math.max(240, viewport.clientWidth * 0.55)) : 290;
    pauseBriefly(2200);
    nudgeAnimRef.current = {
      active: true,
      startTime: performance.now(),
      duration: 420,
      startOffset: offsetRef.current,
      delta: dir === 'next' ? step : -step,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    nudgeAnimRef.current = null;
    dragRef.current = {
      active: true,
      lockedAxis: 'none',
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: offsetRef.current,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.lockedAxis === 'none') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      drag.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (drag.lockedAxis === 'y') {
        drag.active = false;
        return;
      }
      drag.moved = true;
    }

    if (drag.lockedAxis === 'x') {
      const loopWidth = loopWidthRef.current;
      const track = trackRef.current;
      if (loopWidth > 0 && track) {
        offsetRef.current = wrapOffset(drag.startOffset - dx, loopWidth);
        track.style.transform = `translate3d(${-offsetRef.current.toFixed(3)}px, 0, 0)`;
      }
    }
  };

  const endDrag = () => {
    const drag = dragRef.current;
    if (drag.active) {
      if (drag.lockedAxis === 'x') {
        pauseBriefly(1600);
      }
      drag.active = false;
      drag.lockedAxis = 'none';
    }
  };

  return (
    <section
      id="more-news"
      aria-label="More News"
      className="bg-white text-[#161616] pt-4 pb-16 sm:pb-20 px-4 sm:px-[5.5%] overflow-hidden"
    >
      <div className="max-w-[1040px] mx-auto min-w-0">
        <div className="flex items-center justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
          <div className="flex items-center gap-3 sm:gap-5 flex-1 min-w-0">
            <h2 className="font-display text-[20px] sm:text-[26px] font-extrabold text-[#161616] tracking-tight shrink-0">
              More <span className="text-[#e51b32]">News</span>
            </h2>
            <div
              aria-hidden="true"
              className="h-[1.5px] flex-1 max-w-[110px] sm:max-w-[260px]"
              style={{
                background:
                  'linear-gradient(90deg, #e51b32 0%, rgba(229,27,50,0.45) 50%, rgba(229,27,50,0) 100%)',
              }}
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => nudge('prev')}
              aria-label="Previous news articles"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#e51b32]/65 text-[#161616] hover:bg-[#e51b32] hover:text-white hover:border-[#e51b32] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => nudge('next')}
              aria-label="Next news articles"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#e51b32]/65 text-[#161616] hover:bg-[#e51b32] hover:text-white hover:border-[#e51b32] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {prefersReduced ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {articles.map((item) => (
              <MoreNewsCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div
            ref={viewportRef}
            onMouseEnter={() => {
              isHoveredRef.current = true;
            }}
            onMouseLeave={() => {
              isHoveredRef.current = false;
              endDrag();
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onClickCapture={(e) => {
              if (dragRef.current.moved) {
                e.preventDefault();
                e.stopPropagation();
                dragRef.current.moved = false;
              }
            }}
            style={{ touchAction: 'pan-y' }}
            className="relative w-full overflow-hidden py-2 cursor-grab active:cursor-grabbing"
            aria-label="More News auto-scrolling showcase"
          >
            <div ref={trackRef} className="flex w-max items-stretch will-change-transform">
              <div ref={groupRef} className="flex items-stretch shrink-0 gap-3.5 sm:gap-5 pr-3.5 sm:pr-5">
                {articles.map((item) => (
                  <MoreNewsCard key={`mn-a-${item.id}`} item={item} />
                ))}
              </div>
              <div
                className="flex items-stretch shrink-0 gap-3.5 sm:gap-5 pr-3.5 sm:pr-5"
                aria-hidden="true"
              >
                {articles.map((item) => (
                  <MoreNewsCard key={`mn-b-${item.id}`} item={item} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export const NewsDetailPage: React.FC = () => {
  const { articleSlug } = useParams<{ articleSlug: string }>();
  const prefersReduced = useReducedMotion();
  const { cms, isLoaded } = useCms();
  const [lightboxMedia, setLightboxMedia] = useState<JournalMediaAsset | null>(null);

  useEffect(() => {
    setLightboxMedia(null);
  }, [articleSlug]);

  useEffect(() => {
    if (!lightboxMedia) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxMedia(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxMedia]);

  const publishedArticles = useMemo(
    () => cms.news.filter((item) => item.isPublished !== false),
    [cms.news]
  );

  const normalizedParam = sanitizeSlug(articleSlug || '', '');
  const article = useMemo(
    () =>
      publishedArticles.find(
        (item) => item.slug === articleSlug || sanitizeSlug(item.slug, '') === normalizedParam
      ),
    [publishedArticles, articleSlug, normalizedParam]
  );

  const moreNewsArticles = useMemo(() => {
    if (!article) return publishedArticles;
    const others = publishedArticles.filter((item) => item.id !== article.id);
    return others.length >= 2 ? others : publishedArticles;
  }, [publishedArticles, article]);

  const bodyParagraphs = useMemo(() => {
    if (!article) return [];
    const paras = [...article.content];
    if (
      article.subtitle &&
      paras.length > 0 &&
      paras[0].trim().toLowerCase() !== article.subtitle.trim().toLowerCase()
    ) {
      return [article.subtitle, ...paras];
    }
    return paras;
  }, [article]);

  const galleryItems = useMemo(
    () =>
      (article?.gallery || []).filter((media) => Boolean(sanitizeSafeUrl(media?.src))),
    [article]
  );

  if (!article && isLoaded) {
    return <Navigate to="/news" replace />;
  }

  if (!article) {
    return (
      <DarkSectionShell variant="burgundy-left" className="pt-[140px] min-h-[60vh]">
        <div className="max-w-3xl space-y-4 animate-pulse">
          <div className="h-4 w-32 rounded bg-white/15" />
          <div className="h-10 w-3/4 rounded bg-white/15" />
          <div className="h-5 w-2/3 rounded bg-white/10" />
        </div>
      </DarkSectionShell>
    );
  }

  const linkedBrand = cms.brands.find((b) => b.id === article.brandId);

  return (
    <>
      <PageMeta
        title={`${article.title} | ${cms.settings.company.name} Journal`}
        description={article.shortIntro}
        canonicalPath={`/news/${article.slug}`}
        ogType="article"
        ogImage={article.coverImage.src}
        seo={article.seo}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: article.title,
          description: article.shortIntro,
          datePublished: article.publishedAt,
          publisher: {
            '@type': 'Organization',
            name: cms.settings.company.legalName,
          },
        }}
      />

      {/* TOP SECTION: CRIMSON RADIAL TOP TRANSITIONING INTO WHITE + STRUCTURED ARTICLE VIEW */}
      <section className="relative overflow-hidden bg-white pt-[88px] sm:pt-[118px] pb-8 sm:pb-14 px-3.5 sm:px-[5.5%]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[280px] sm:h-[380px] md:h-[420px]"
          style={{
            background:
              'radial-gradient(ellipse at 68% 35%, #cf152c 0%, #860a19 36%, #2c0409 70%, #080808 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[280px] sm:h-[380px] md:h-[420px] opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 max-w-[1000px] mx-auto">
          <PageLink
            to="/news"
            className="inline-flex items-center gap-2 text-xs font-semibold text-white/85 hover:text-white transition-colors mb-4 sm:mb-5"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to All News</span>
          </PageLink>

          <motion.article
            key={article.id}
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_CINEMATIC }}
            className="rounded-[16px] sm:rounded-[20px] bg-[#f4f4f6] text-[#161616] border border-neutral-200/90 p-4 sm:p-8 lg:p-10 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.28)]"
          >
            {/* 2-Column Editorial Header (1 column on mobile, 2 columns on md+) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 md:gap-8 items-center">
              <div className="md:col-span-6">
                <div className="group rounded-[12px] sm:rounded-[14px] overflow-hidden bg-neutral-200 aspect-[16/10] shadow-sm">
                  <img
                    src={article.coverImage.src}
                    alt={article.coverImage.alt}
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                      article.coverImage.focalPointClass || 'object-center'
                    }`}
                  />
                </div>
              </div>

              <div className="md:col-span-6 space-y-2.5 sm:space-y-3 text-left">
                <h1 className="font-display text-[19px] sm:text-[26px] lg:text-[28px] font-bold text-[#161616] leading-[1.24]">
                  {article.title}
                </h1>

                <p className="text-[12px] sm:text-[13.5px] font-medium text-[#44444a]">
                  {article.publishedLabel}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                  <span className="inline-block px-4 py-1 rounded-full bg-[#e51b32] text-white font-display text-[11px] font-semibold tracking-wide">
                    {article.category}
                  </span>

                  {sanitizeSafeUrl(article.logoUrl) ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-neutral-200 shadow-xs">
                      <AutoFitLogo
                        src={sanitizeSafeUrl(article.logoUrl)}
                        alt={article.divisionName || article.title}
                        className="h-5 max-w-[110px]"
                      />
                    </span>
                  ) : article.brandId === '360' || article.brandId === '360-management' ? (
                    <BrandWordmark360 tone="dark" size="xs" />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-neutral-200 text-neutral-700 font-display text-[11px] font-semibold">
                      <BrandLogoMark
                        brandId={article.brandId}
                        customLightUrl={linkedBrand?.logoLightUrl}
                        customDarkUrl={linkedBrand?.logoDarkUrl}
                        altName={article.divisionName}
                        tone="dark"
                        className="w-4 h-4"
                      />
                      <span>{article.divisionName}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Full-Width Article Content */}
            <div className="mt-6 sm:mt-8 space-y-4 text-[13.5px] sm:text-[15px] leading-[1.74] text-[#1f1f24] text-justify">
              {bodyParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={idx === 0 && article.subtitle ? 'font-semibold text-[#161616]' : ''}
                >
                  {paragraph}
                </p>
              ))}

              {article.keyHighlights && article.keyHighlights.length > 0 && (
                <div className="pt-2 space-y-2 text-justify">
                  <p className="font-semibold text-[#161616] text-left">
                    {article.highlightsHeading || 'Key Highlights:'}
                  </p>
                  <ul className="list-disc pl-5 sm:pl-6 space-y-1.5 text-[#1f1f24] text-justify">
                    {article.keyHighlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>
              )}

              {article.closingNote && <p>{article.closingNote}</p>}
            </div>

            {/* Related News Photo Gallery */}
            {galleryItems.length > 0 && (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_REVEAL}
                transition={{ duration: 0.44, ease: EASE_CINEMATIC }}
                className="mt-7 sm:mt-8 pt-5 sm:pt-6 border-t border-neutral-200 space-y-3.5 sm:space-y-4"
              >
                <h2 className="font-display text-[15.5px] sm:text-lg font-bold text-[#161616]">
                  Event &amp; Project Gallery
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  {galleryItems.map((media, idx) => (
                    <button
                      key={`${media.src}-${idx}`}
                      type="button"
                      onClick={() => setLightboxMedia(media)}
                      className="group relative text-left rounded-xl overflow-hidden border border-neutral-200 bg-white shadow-xs hover:border-[#e51b32]/60 transition-all cursor-pointer"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-neutral-100">
                        <img
                          src={media.src}
                          alt={media.alt}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                            media.focalPointClass || 'object-center'
                          }`}
                        />
                      </div>
                      <span className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/55 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                        <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      {media.caption && (
                        <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 text-[11.5px] sm:text-xs text-neutral-600 font-medium leading-snug">
                          {media.caption}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.article>
        </div>
      </section>

      {/* AUTO-SCROLLING MORE NEWS SECTION DIRECTLY UNDER INDIVIDUAL ARTICLE */}
      <MoreNewsAutoSlider articles={moreNewsArticles} />

      {/* Gallery Lightbox Modal */}
      <AnimatePresence>
        {lightboxMedia && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxMedia.alt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setLightboxMedia(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.26, ease: EASE_CINEMATIC }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-xl sm:rounded-2xl overflow-hidden bg-[#111111] border border-white/15 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxMedia(null)}
                aria-label="Close image preview"
                className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#e51b32] text-white flex items-center justify-center hover:bg-[#c81529] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <img
                src={lightboxMedia.src}
                alt={lightboxMedia.alt}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] sm:max-h-[75vh] object-contain bg-black"
              />
              {lightboxMedia.caption && (
                <div className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-neutral-300 border-t border-white/10">
                  {lightboxMedia.caption}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CONTACT ENQUIRY */}
      <EnquirySection />
    </>
  );
};
