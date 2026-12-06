import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { PageMeta } from '../components/PageMeta';
import { PageLink } from '../components/PageLink';
import { EnquirySection } from '../components/EnquirySection';
import { EASE_CINEMATIC, EASE_HOVER, VIEWPORT_REVEAL } from '../components/MotionPrimitives';
import { DEFAULT_JOURNAL_ARTICLES } from '../data/newsJournal';
import { useCms } from '../context/CmsContext';

const ALL_NEWS_LABEL = 'All News';
const INITIAL_GRID_COUNT = 4;
const LOAD_MORE_STEP = 4;
const HERO_ARTICLE_ID = 'news-one-company-four-solutions';
const HERO_ARTICLE_SLUG = 'one-company-four-integrated-management-solutions';

export const NewsPage: React.FC = () => {
  const { cms } = useCms();
  const prefersReduced = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_NEWS_LABEL);
  const [visibleGridCount, setVisibleGridCount] = useState<number>(INITIAL_GRID_COUNT);
  const categoryBarRef = useRef<HTMLDivElement | null>(null);

  const publishedArticles = useMemo(
    () => cms.news.filter((a) => a.isPublished !== false),
    [cms.news]
  );

  // Dynamically combine CMS-defined news categories + any new categories from published articles
  const categoryOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [ALL_NEWS_LABEL];
    seen.add(ALL_NEWS_LABEL.toLowerCase());

    const orderedCmsCategories = [...cms.newsCategories].sort(
      (a, b) => a.displayOrder - b.displayOrder
    );
    for (const cat of orderedCmsCategories) {
      const label = (cat.label || '').trim();
      if (!label) continue;
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(label);
      }
    }

    for (const article of publishedArticles) {
      const label = (article.category || '').trim();
      if (!label) continue;
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(label);
      }
    }

    return list;
  }, [cms.newsCategories, publishedArticles]);

  // Always pin the company overview introduction article in the Hero slot;
  // any newly added CMS articles populate the grid below.
  const featuredArticle = useMemo(() => {
    const matchHero = (a: { id: string; slug: string; title: string }) =>
      a.id === HERO_ARTICLE_ID ||
      a.slug === HERO_ARTICLE_SLUG ||
      a.title.trim().toLowerCase() === 'one company, four integrated management solutions';

    const fromPublished = publishedArticles.find(matchHero);
    if (fromPublished) return fromPublished;

    const fromAllCms = cms.news.find(matchHero);
    if (fromAllCms) return fromAllCms;

    const fallback = DEFAULT_JOURNAL_ARTICLES[0];
    return fallback
      ? {
          ...fallback,
          displayOrder: 0,
          isPublished: true,
        }
      : publishedArticles[0] || null;
  }, [cms.news, publishedArticles]);

  const filteredGridArticles = useMemo(() => {
    const isHero = (a: { id: string; slug: string }) =>
      Boolean(featuredArticle && (a.id === featuredArticle.id || a.slug === featuredArticle.slug));

    const withoutHero = publishedArticles.filter((a) => !isHero(a));

    if (selectedCategory === ALL_NEWS_LABEL) {
      return withoutHero;
    }

    const target = selectedCategory.toLowerCase();
    const otherMatches = withoutHero.filter((a) => a.category.trim().toLowerCase() === target);
    if (otherMatches.length > 0) {
      return otherMatches;
    }
    return publishedArticles.filter((a) => a.category.trim().toLowerCase() === target);
  }, [publishedArticles, selectedCategory, featuredArticle]);

  const visibleGridArticles = useMemo(
    () => filteredGridArticles.slice(0, visibleGridCount),
    [filteredGridArticles, visibleGridCount]
  );
  const hasMoreArticles = visibleGridCount < filteredGridArticles.length;

  const handleSelectCategory = (category: string, buttonEl?: HTMLButtonElement | null) => {
    setSelectedCategory(category);
    setVisibleGridCount(INITIAL_GRID_COUNT);
    if (buttonEl && typeof buttonEl.scrollIntoView === 'function') {
      buttonEl.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  };

  const handleLoadMore = () => {
    setVisibleGridCount((prev) => prev + LOAD_MORE_STEP);
  };

  const newsShareDesc =
    featuredArticle?.shortIntro ||
    cms.settings.pageHeroes.news.subtitle ||
    '360 Management (Pvt) Ltd is a registered management solutions company bringing together four specialized brands under one corporate identity: Rewave Studio, Nexcen, BizFin Corporate, and Hire Now Lanka.';
  const newsShareImg =
    featuredArticle?.coverImage.src || '/assets/360-management/360.jpg_1aa42490.jpeg';

  return (
    <>
      <PageMeta
        title="News & Insights | 360 Management"
        description={newsShareDesc}
        canonicalPath="/news"
        ogImage={newsShareImg}
        seo={{
          metaDescription: newsShareDesc,
          ogDescription: newsShareDesc,
          ogImageUrl: newsShareImg,
        }}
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

        {/* Corporate Hero Overview Card */}
        {featuredArticle && (
          <div className="relative z-10 max-w-[1040px] mx-auto">
            <div className="group rounded-[16px] sm:rounded-[18px] bg-white border border-neutral-200/90 shadow-[0_18px_46px_-14px_rgba(0,0,0,0.2)] p-4 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6">
                <div className="rounded-[12px] sm:rounded-[14px] overflow-hidden bg-[#141417] aspect-[4/3] lg:aspect-[1.06/1]">
                  <img
                    src={featuredArticle.coverImage.src}
                    alt={featuredArticle.coverImage.alt}
                    fetchPriority="high"
                    loading="eager"
                    decoding="sync"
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
          </div>
        )}
      </section>

      {/* DYNAMIC NEWS CATEGORIES SLIDING BAR (SINGLE-ROW HORIZONTAL SLIDER ON MOBILE, CENTERED WRAP ON DESKTOP) */}
      <section
        aria-label="News categories"
        className="bg-white text-[#161616] pt-2 pb-4 sm:pb-6 px-4 sm:px-[5.5%]"
      >
        <div className="max-w-[1040px] mx-auto">
          <div
            ref={categoryBarRef}
            role="tablist"
            aria-label="Filter news by category"
            className="flex flex-nowrap md:flex-wrap items-center justify-start md:justify-center gap-2 sm:gap-2.5 overflow-x-auto md:overflow-visible no-scrollbar scroll-smooth snap-x snap-mandatory py-1.5"
          >
            {categoryOptions.map((category) => {
              const isActive =
                selectedCategory.toLowerCase() === category.toLowerCase();
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={(e) => handleSelectCategory(category, e.currentTarget)}
                  className={`shrink-0 snap-start whitespace-nowrap px-4 py-2 rounded-full font-display text-[12px] sm:text-[12.5px] font-semibold transition-colors duration-200 border cursor-pointer ${
                    isActive
                      ? 'bg-[#e51b32] text-white border-[#e51b32]'
                      : 'bg-white text-[#222226] border-neutral-200 hover:border-[#e51b32]/50 hover:text-[#e51b32]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2-COLUMN EDITORIAL NEWS GRID + INCREMENTAL "READ ALL ARTICLES" (+4 AT A TIME) */}
      <section className="bg-white text-[#161616] pt-2 sm:pt-4 pb-16 sm:pb-20 px-4 sm:px-[5.5%]">
        <div className="max-w-[1040px] mx-auto">
          {visibleGridArticles.length === 0 ? (
            <div className="rounded-[16px] border border-neutral-200 bg-[#f7f7f9] p-8 sm:p-10 text-center space-y-3">
              <p className="font-display text-base sm:text-lg font-bold text-[#161616]">
                No articles published in &ldquo;{selectedCategory}&rdquo; yet.
              </p>
              <button
                type="button"
                onClick={() => handleSelectCategory(ALL_NEWS_LABEL)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#e51b32] text-white font-display text-xs font-semibold hover:bg-[#c81529] transition-colors cursor-pointer"
              >
                <span>View All News</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div
              key={selectedCategory}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
            >
              {visibleGridArticles.map((article, idx) => (
                <motion.div
                  key={article.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_REVEAL}
                  transition={{
                    duration: 0.42,
                    delay: (idx % 2) * 0.06,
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
                          loading={idx < 2 ? 'eager' : 'lazy'}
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
          )}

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
