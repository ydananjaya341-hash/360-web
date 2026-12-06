import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

interface SeoRouteMeta {
  route: string;
  baseHtmlKey: 'brands' | 'news';
  title: string;
  description: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
}

const STATIC_BRAND_ROUTES: SeoRouteMeta[] = [
  {
    route: '/brands/rewave-studio',
    baseHtmlKey: 'brands',
    title: 'Rewave Studio — Marketing, Creative & Digital Content | 360 Management',
    description:
      'Rewave Studio delivers brand identity systems, commercial video production, and strategic digital marketing campaigns.',
    ogImage: '/assets/images/rewave-studio-creative.jpg',
  },
  {
    route: '/brands/nexcen',
    baseHtmlKey: 'brands',
    title: 'NEXCEN — Technology & Digital Solutions | 360 Management',
    description:
      'NEXCEN delivers custom web engineering, enterprise resource planning, and workflow automation as part of 360 Management.',
    ogImage: '/assets/images/nexcen-digital-solutions.jpg',
  },
  {
    route: '/brands/bizfin-corporate',
    baseHtmlKey: 'brands',
    title: 'BizFin Corporate — Finance, Accounting & Corporate Services | 360 Management',
    description:
      'BizFin Corporate delivers structured bookkeeping, management accounting, statutory compliance support, and financial planning.',
    ogImage: '/assets/images/bizfin-corporate-finance.jpg',
  },
  {
    route: '/brands/hire-now-lanka',
    baseHtmlKey: 'brands',
    title: 'Hire Now Lanka — HR, Recruitment & Manpower Solutions | 360 Management',
    description:
      'Hire Now Lanka delivers end-to-end talent acquisition, HR policy structuring, and dependable manpower coordination across Sri Lanka.',
    ogImage: '/assets/images/hire-now-lanka-hr.jpg',
  },
];

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function injectSeoMeta(baseHtml: string, meta: SeoRouteMeta): string {
  const siteOrigin = 'https://360management.lk';
  const canonicalUrl = `${siteOrigin}${meta.route}`;
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const ogType = meta.ogType ?? 'website';
  const fullOgImage = meta.ogImage
    ? meta.ogImage.startsWith('http')
      ? meta.ogImage
      : `${siteOrigin}${meta.ogImage.startsWith('/') ? '' : '/'}${meta.ogImage}`
    : `${siteOrigin}/assets/logo/Crimson_Gallery_of_Light__1__5e7c4d74.png`;
  const safeOgImage = escapeHtmlAttr(fullOgImage);

  return baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/i,
      `<link rel="canonical" href="${canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${ogType}" />`
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?\/>/i,
      `<meta property="og:url" content="${canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/i,
      `<meta property="og:image" content="${safeOgImage}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
      `<meta name="twitter:image" content="${safeOgImage}" />`
    );
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      // Generates dedicated SEO HTML sub-pages for brand details and news articles
      // using their matching section HTML bundle (/brands/index.html or /news/index.html).
      {
        name: 'generate-seo-route-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const rootIndexPath = path.resolve(distDir, 'index.html');
          const brandsIndexPath = path.resolve(distDir, 'brands', 'index.html');
          const newsIndexPath = path.resolve(distDir, 'news', 'index.html');
          if (!fs.existsSync(rootIndexPath)) {
            return;
          }

          const rootHtml = fs.readFileSync(rootIndexPath, 'utf-8');
          const brandsHtml = fs.existsSync(brandsIndexPath)
            ? fs.readFileSync(brandsIndexPath, 'utf-8')
            : rootHtml;
          const newsHtml = fs.existsSync(newsIndexPath)
            ? fs.readFileSync(newsIndexPath, 'utf-8')
            : rootHtml;

          const routes: SeoRouteMeta[] = [...STATIC_BRAND_ROUTES];

          // Include all published news articles from public/news-journal.json
          const journalPath = path.resolve(__dirname, 'public/news-journal.json');
          if (fs.existsSync(journalPath)) {
            try {
              const payload = JSON.parse(fs.readFileSync(journalPath, 'utf-8')) as {
                articles?: Array<{
                  slug?: string;
                  title?: string;
                  shortIntro?: string;
                  coverImage?: { src?: string };
                }>;
              };
              for (const article of payload.articles ?? []) {
                if (article.slug && article.title) {
                  routes.push({
                    route: `/news/${article.slug}`,
                    baseHtmlKey: 'news',
                    title: `${article.title} | 360 Management Journal`,
                    description:
                      article.shortIntro ||
                      'Official corporate briefing from 360 Management (Pvt) Ltd.',
                    ogImage: article.coverImage?.src || '/assets/360-management/360.jpg_1aa42490.jpeg',
                    ogType: 'article',
                  });
                }
              }
            } catch {
              // Ignore malformed JSON during static route emission
            }
          }

          for (const meta of routes) {
            const cleanRoute = meta.route.replace(/^\/+|\/+$/g, '');
            if (!cleanRoute) continue;
            const routeDir = path.resolve(distDir, cleanRoute);
            fs.mkdirSync(routeDir, { recursive: true });
            const templateHtml = meta.baseHtmlKey === 'brands' ? brandsHtml : newsHtml;
            fs.writeFileSync(path.resolve(routeDir, 'index.html'), injectSeoMeta(templateHtml, meta));
          }

          // Write 404.html copy cleanly
          fs.writeFileSync(path.resolve(distDir, '404.html'), rootHtml);
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          about: path.resolve(__dirname, 'about/index.html'),
          brands: path.resolve(__dirname, 'brands/index.html'),
          news: path.resolve(__dirname, 'news/index.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
