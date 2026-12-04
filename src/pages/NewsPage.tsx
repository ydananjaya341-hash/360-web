import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { PageMeta } from '../components/PageMeta';
import { PageLink } from '../components/PageLink';
import { EnquirySection } from '../components/EnquirySection';
import { EASE_CINEMATIC, EASE_HOVER, VIEWPORT_REVEAL } from '../components/MotionPrimitives';
import { useCms } from '../context/CmsContext';

const INITIAL_GRID_COUNT = 4;
const LOAD_MORE_STEP = 4;

export const NewsPage: React.FC = () => {
  const { cms } = useCms();
  const prefersReduced = useReducedMotion();
  const [visibleGridCount, setVisibleGridCount] = useState<number>(INITIAL_GRID_COUNT);

  const publishedArticles = useMemo(
    () => cms.news.filter((a) => a.isPublished !== false),
    [cms.news]
  );

  const featuredArticle = publishedArticles[0] || null;
  const allGridArticles = useMemo(() => publishedArticles.slice(1), [publishedArticles]);
  const visibleGridArticles = useMemo(
    () => allGridArticles.slice(0, visibleGridCount),
    [allGridArticles, visibleGridCount]
  );
  const hasMoreArticles = visibleGridCount < allGridArticles.length;

  const handleLoadMore = () => {
    setVisibleGridCount((prev) => prev + LOAD_MORE_STEP);
  };

  return (
    <>
      <PageMeta
        title="News & Insights | 360 Management"
        description="Official 360 Management Corporate News & Briefings across creative marketing, digital transformation, finance, and human resources."
        canonicalPath="/news"
      />

      {/* TOP SECTION: CRIMSON RADIAL TOP TRANSITIONING INTO WHITE WITH FEATURED STORY */}
      <section className="relative overflow-hidden bg-white pt-[96px] sm:pt-[118px] pb-6 sm:pb-10 px-4 sm:px-[5.5%]">
        {/* Deep Crimson Radial Backdrop over upper ~58% */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[56%] sm:h-[60%]"
          style={{
            background:
              'radial-gradient(ellipse at 68% 35%, #cf152c 0%, #860a19 36%, #2c0409 70%, #080808 100%)',
          }}
        />
        {/* Subtle grid lines overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[56%] sm:h-[60%] opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Corporate Hero Overview Card (Non-linked Hero Banner matching 360 News UI Design V1) */}
        {featuredArticle && (
          <div className="relative z-10 max-w-[1040px] mx-auto">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EASE_CINEMATIC }}
            >
              <div className="group rounded-[16px] sm:rounded-[18px] bg-white border border-neutral-200/90 shadow-[0_18px_46px_-14px_rgba(0,0,0,0.2)] p-4 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-center">
                <div className="lg:col-span-6">
                  <div className="rounded-[12px] sm:rounded-[14px] overflow-hidden bg-neutral-100 aspect-[4/3] lg:aspect-[1.06/1]">
                    <img
                      src={featuredArticle.coverImage.src}
                      alt={featuredArticle.coverImage.alt}
                      fetchPriority="high"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] group-active:scale-[1.02] ${
                        featuredArticle.coverImage.focalPointClass || 'object-center'
                      }`}
                    />
                  </div>
                </div>

                <div className="lg:col-span-6 flex flex-col justify-center space-y-2.5 sm:space-y-3 text-left">
                  <h1 className="font-display text-[20px] sm:text-[26px] lg:text-[28px] font-bold text-[#161616] leading-[1.24]">
                    {featuredArticle.title}
                  </h1>

                  <p className="text-[12px] sm:text-[13px] font-medium text-[#44444a]">
                    {featuredArticle.publishedLabel}
                  </p>

                  <div>
                    <span className="inline-block px-4 py-1 rounded-full bg-[#e51b32] text-white font-display text-[11px] font-semibold tracking-wide">
                      {featuredArticle.category}
                    </span>
                  </div>

                  {featuredArticle.subtitle && (
                    <p className="pt-2 text-[13.5px] sm:text-[14px] font-semibold text-[#161616] leading-snug text-justify">
                      {featuredArticle.subtitle}
                    </p>
                  )}

                  <div className="space-y-2.5 text-[12.5px] sm:text-[13.5px] text-[#35353a] leading-[1.68] text-justify">
                    {featuredArticle.content
                      .filter(
                        (para) =>
                          !featuredArticle.subtitle ||
                          para.trim().toLowerCase() !== featuredArticle.subtitle.trim().toLowerCase()
                      )
                      .slice(0, 3)
                      .map((paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </section>

      {/* 2-COLUMN EDITORIAL NEWS GRID + INCREMENTAL "READ ALL ARTICLES" (+4 AT A TIME) */}
      <section className="bg-white text-[#161616] pt-4 sm:pt-6 pb-16 sm:pb-20 px-4 sm:px-[5.5%]">
        <div className="max-w-[1040px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {visibleGridArticles.map((article, idx) => (
              <motion.div
                key={article.id}
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_REVEAL}
                transition={{
                  duration: 0.48,
                  delay: (idx % 2) * 0.07,
                  ease: EASE_CINEMATIC,
                }}
                whileHover={prefersReduced ? undefined : { y: -3 }}
                className="flex"
              >
                <PageLink
                  to={`/news/${article.slug}`}
                  className="group w-full rounded-[16px] bg-white border border-neutral-200/90 p-4 sm:p-5 flex flex-col justify-between shadow-[0_10px_28px_-10px_rgba(0,0,0,0.12)] hover:border-neutral-300 hover:shadow-[0_16px_36px_-12px_rgba(0,0,0,0.18)] transition-all duration-300 text-left"
                >
                  <div>
                    <div className="rounded-[12px] overflow-hidden bg-neutral-100 aspect-[16/10]">
                      <img
                        src={article.coverImage.src}
                        alt={article.coverImage.alt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                          article.coverImage.focalPointClass || 'object-center'
                        }`}
                      />
                    </div>

                    <h2 className="mt-4 font-display text-[17px] sm:text-[19px] font-bold text-[#161616] leading-snug group-hover:text-[#e51b32] transition-colors">
                      {article.title}
                    </h2>

                    <p className="mt-1 text-[11.5px] font-medium text-[#44444a]">
                      {article.publishedLabel}
                    </p>

                    <div className="mt-2">
                      <span className="inline-block px-4 py-0.5 rounded-full bg-[#e51b32] text-white font-display text-[10.5px] font-semibold">
                        {article.category}
                      </span>
                    </div>

                    {article.subtitle && (
                      <p className="mt-3.5 text-[12.5px] sm:text-[13px] font-semibold text-[#161616] leading-snug text-justify">
                        {article.subtitle}
                      </p>
                    )}

                    <p className="mt-2 text-[12px] sm:text-[12.5px] text-[#3a3a40] leading-[1.65] text-justify">
                      {article.shortIntro}
                    </p>
                  </div>

                  <div className="mt-4 pt-2 flex justify-end">
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#e51b32] group-hover:translate-x-1 transition-transform">
                      <span>Read More</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </PageLink>
              </motion.div>
            ))}
          </div>

          {/* Centered "Read all articles ->" Button (Loads 4 more articles below per click) */}
          {hasMoreArticles && (
            <div className="mt-10 flex justify-center">
              <motion.button
                type="button"
                onClick={handleLoadMore}
                whileHover={prefersReduced ? undefined : { scale: 1.03 }}
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.2, ease: EASE_HOVER }}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#e51b32] text-white font-display text-[13px] font-semibold shadow-[0_10px_24px_-6px_rgba(229,27,50,0.5)] hover:bg-[#c81529] transition-colors cursor-pointer"
              >
                <span>Read all articles</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </motion.button>
            </div>
          )}
        </div>
      </section>

      {/* BOTTOM ENQUIRY SECTION */}
      <EnquirySection />
    </>
  );
};
