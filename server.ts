import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createApiApp } from './server/createApp';
import { ensurePublicCmsLoaded, getPublicCmsPayload } from './server/store';
import { normalizeRoutePath, resolveSeoMeta, stripSitePrefix } from './src/utils/cmsHelpers';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolvePageHtmlPath(baseDir: string, reqPath: string): string {
  const cleanPath = stripSitePrefix(normalizeRoutePath(reqPath));

  // In production, prefer an exact pre-generated sub-page HTML (e.g. dist/news/<slug>/index.html)
  if (cleanPath !== '/') {
    const exactCandidate = path.resolve(baseDir, cleanPath.slice(1), 'index.html');
    if (fs.existsSync(exactCandidate)) {
      return exactCandidate;
    }
  }

  if (cleanPath === '/about') {
    return path.resolve(baseDir, 'about', 'index.html');
  }
  if (cleanPath === '/brands' || cleanPath.startsWith('/brands/')) {
    return path.resolve(baseDir, 'brands', 'index.html');
  }
  if (cleanPath === '/services') {
    return path.resolve(baseDir, 'brands', 'index.html');
  }
  if (cleanPath === '/news' || cleanPath.startsWith('/news/')) {
    return path.resolve(baseDir, 'news', 'index.html');
  }

  return path.resolve(baseDir, 'index.html');
}

function isPageHtmlRequest(reqPath: string): boolean {
  if (
    reqPath.startsWith('/api/') ||
    reqPath.startsWith('/@') ||
    reqPath.startsWith('/src/') ||
    reqPath.startsWith('/node_modules/') ||
    reqPath.startsWith('/assets/') ||
    reqPath === '/sitemap.xml' ||
    reqPath === '/robots.txt' ||
    reqPath === '/news-journal.json'
  ) {
    return false;
  }

  // Allow extensionless page routes or explicit .html files; let all other file extensions pass to static/Vite middleware
  const hasFileExt = /\.[a-z0-9]+$/i.test(reqPath);
  if (hasFileExt && !reqPath.endsWith('.html')) {
    return false;
  }
  return true;
}

function injectDynamicSeoIntoHtml(baseHtml: string, reqPath: string): string {
  const cms = getPublicCmsPayload();
  const normalizedPath = stripSitePrefix(normalizeRoutePath(reqPath));
  const siteOrigin = (cms.settings.company.siteOrigin || 'https://360management.lk').replace(
    /\/+$/,
    ''
  );

  const homeIntro =
    cms.settings.homeHero.introParagraph ||
    'We provide end-to-end management solutions that empower your people, streamline your operations and drive sustainable growth.';
  const homeHeroImage =
    cms.settings.homeHero.heroImageUrl || '/assets/logo/Crimson_Gallery_of_Light__1__5e7c4d74.png';

  let defaultTitle = `${cms.settings.company.name} | ${cms.settings.company.tagline}`;
  let defaultDesc = homeIntro;
  let defaultOgImage = homeHeroImage;
  let itemSeo = undefined;
  let ogType: 'website' | 'article' = 'website';

  if (normalizedPath === '/') {
    itemSeo = {
      metaDescription: homeIntro,
      ogDescription: homeIntro,
      ogImageUrl: homeHeroImage,
    };
  } else if (normalizedPath === '/news') {
    const heroArticle =
      cms.news.find(
        (n) =>
          n.id === 'news-one-company-four-solutions' ||
          n.slug === 'one-company-four-integrated-management-solutions'
      ) || cms.news[0];
    defaultTitle = `News & Insights | ${cms.settings.company.name}`;
    defaultDesc = heroArticle?.shortIntro || cms.settings.pageHeroes.news.subtitle || homeIntro;
    defaultOgImage = heroArticle?.coverImage.src || '/assets/360-management/360.jpg_1aa42490.jpeg';
    itemSeo = {
      metaDescription: defaultDesc,
      ogDescription: defaultDesc,
      ogImageUrl: defaultOgImage,
    };
  } else if (normalizedPath === '/brands') {
    defaultTitle = `Our Ecosystem of Brands | ${cms.settings.company.name}`;
    defaultDesc =
      'Bringing Every Business Function Together. A diverse portfolio of solutions delivered through our integrated management expertise across Rewave Studio, NEXCEN, BizFin Corporate, and Hire Now Lanka.';
    defaultOgImage =
      cms.settings.pageHeroes.brands.bannerImageUrl || '/assets/images/journal-corporate-overview.jpg';
    itemSeo = {
      metaDescription: defaultDesc,
      ogDescription: defaultDesc,
      ogImageUrl: defaultOgImage,
    };
  } else if (normalizedPath === '/about') {
    defaultTitle = `About Us | ${cms.settings.company.name}`;
    defaultDesc =
      'Bringing Your Vision to Life with Expertise and Dedication. 360 Management (Pvt) Ltd was established with a vision to simplify business management by bringing essential business solutions together under one corporate identity.';
    defaultOgImage =
      '/assets/360-management/future-visions-business-technology-concept.jpg_c7a93b23.jpeg';
    itemSeo = {
      metaDescription: defaultDesc,
      ogDescription: defaultDesc,
      ogImageUrl: defaultOgImage,
    };
  } else if (normalizedPath.startsWith('/brands/')) {
    const slug = normalizedPath.slice('/brands/'.length);
    const brand = cms.brands.find((b) => b.slug === slug);
    if (brand) {
      defaultTitle = `${brand.name} — ${brand.shortCategory} | ${cms.settings.company.name}`;
      defaultDesc = brand.summary || brand.overview;
      defaultOgImage = brand.bannerImage.src;
      itemSeo = brand.seo;
    }
  } else if (normalizedPath.startsWith('/news/')) {
    const slug = normalizedPath.slice('/news/'.length);
    const article = cms.news.find((n) => n.slug === slug);
    if (article) {
      defaultTitle = `${article.title} | ${cms.settings.company.name} Journal`;
      defaultDesc = article.shortIntro;
      defaultOgImage = article.coverImage.src;
      itemSeo = article.seo;
      ogType = 'article';
    }
  }

  const resolved = resolveSeoMeta(
    normalizedPath,
    {
      title: defaultTitle,
      description: defaultDesc,
      ogImage: defaultOgImage,
      canonicalPath: normalizedPath,
    },
    cms.pageSeo,
    itemSeo
  );

  const canonicalUrl = `${siteOrigin}${resolved.canonicalPath}`;
  const fullOgImage = resolved.ogImage
    ? resolved.ogImage.startsWith('http')
      ? resolved.ogImage
      : `${siteOrigin}${resolved.ogImage}`
    : `${siteOrigin}/assets/logo/Crimson_Gallery_of_Light__1__5e7c4d74.png`;

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(resolved.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${escapeHtmlAttr(resolved.description)}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(resolved.ogTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(resolved.ogDescription)}" />`
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${ogType}" />`
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?\/>/i,
      `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/i,
      `<meta property="og:image" content="${escapeHtmlAttr(fullOgImage)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(resolved.ogTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(resolved.ogDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
      `<meta name="twitter:image" content="${escapeHtmlAttr(fullOgImage)}" />`
    );

  const extraHeadTags: string[] = [];
  if (resolved.keywords) {
    extraHeadTags.push(
      `<meta name="keywords" content="${escapeHtmlAttr(resolved.keywords)}" />`
    );
  }
  if (resolved.robots && resolved.robots !== 'index, follow') {
    extraHeadTags.push(`<meta name="robots" content="${escapeHtmlAttr(resolved.robots)}" />`);
  }
  if (extraHeadTags.length > 0) {
    html = html.replace('</head>', `    ${extraHeadTags.join('\n    ')}\n  </head>`);
  }

  return html;
}

async function startServer() {
  await ensurePublicCmsLoaded();

  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Mount public read-only API routes + dynamic sitemap.xml
  app.use(createApiApp());

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    // Handle HTML page routes BEFORE vite.middlewares so Vite's static server
    // never serves raw untransformed subdirectory index.html files directly.
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || !isPageHtmlRequest(req.path)) return next();
      try {
        await ensurePublicCmsLoaded();
        const pageHtmlPath = resolvePageHtmlPath(process.cwd(), req.path);
        const fallbackIndex = path.resolve(process.cwd(), 'index.html');
        const targetPath = fs.existsSync(pageHtmlPath) ? pageHtmlPath : fallbackIndex;
        let template = fs.readFileSync(targetPath, 'utf8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        const html = injectDynamicSeoIntoHtml(template, req.path);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const fallbackIndex = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir, { index: false, maxAge: '7d' }));

    app.use(async (req, res, next) => {
      if (req.method !== 'GET') return next();
      if (!fs.existsSync(fallbackIndex)) {
        res.status(500).send('Production build not found. Run npm run build first.');
        return;
      }
      await ensurePublicCmsLoaded();
      const pageHtmlPath = resolvePageHtmlPath(distDir, req.path);
      const targetPath = fs.existsSync(pageHtmlPath) ? pageHtmlPath : fallbackIndex;
      const template = fs.readFileSync(targetPath, 'utf8');
      const html = injectDynamicSeoIntoHtml(template, req.path);
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`360 Management public website running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start 360 Management website server:', err);
  process.exit(1);
});
