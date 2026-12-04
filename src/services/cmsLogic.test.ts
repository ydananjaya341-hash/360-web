import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeEffectiveStats,
  filterBrandsByCategory,
  filterNewsByCategory,
  normalizeRoutePath,
  resolvePublicSitePath,
  resolveSeoMeta,
  sanitizeSafeUrl,
  sanitizeSlug,
  stripSitePrefix,
} from '../utils/cmsHelpers';
import {
  sanitizeSupabaseBucketName,
  validateSafeExternalBackendOrigin,
} from '../../server/supabaseServer';
import { normalizeNetlifyFunctionUrl } from '../../netlify/functions/api';
import { buildDefaultPublicCmsData } from '../data/defaultCmsState';
import { computeOpaqueBounds, shouldTrimBounds } from '../utils/logoTrim';
import {
  buildCookiePreferences,
  parseCookieConsent,
  serializeCookieConsent,
} from '../utils/cookieConsent';

const DEFAULT_CMS_DATA = buildDefaultPublicCmsData();

test('sanitizeSlug normalizes custom URL paths into SEO-safe slugs', () => {
  assert.equal(
    sanitizeSlug('  /Aligning Technology & Financial Governance/  '),
    'aligning-technology-financial-governance'
  );
  assert.equal(sanitizeSlug('!!!', 'fallback-slug'), 'fallback-slug');
});

test('normalizeRoutePath cleans slashes and strips query/hash fragments', () => {
  assert.equal(normalizeRoutePath('news/my-post/?utm=1#top'), '/news/my-post');
  assert.equal(normalizeRoutePath('/'), '/');
  assert.equal(normalizeRoutePath('//brands//rewave-studio/'), '/brands/rewave-studio');
});

test('sanitizeSafeUrl blocks javascript:, vbscript:, and non-image data URLs', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeUrl('//evil.example/payload.js'), '');
  assert.equal(sanitizeSafeUrl('https://360management.lk/about'), 'https://360management.lk/about');
  assert.equal(sanitizeSafeUrl('/assets/logo/360.png'), '/assets/logo/360.png');
  assert.equal(
    sanitizeSafeUrl('mailto:contact@360management.lk', { allowMailtoTel: true }),
    'mailto:contact@360management.lk'
  );
});

test('resolvePublicSitePath produces clean root SEO paths and blocks unsafe schemes', () => {
  assert.equal(resolvePublicSitePath('/'), '/');
  assert.equal(resolvePublicSitePath('/news'), '/news');
  assert.equal(resolvePublicSitePath('/brands/rewave-studio'), '/brands/rewave-studio');
  assert.equal(resolvePublicSitePath('/site/about'), '/about');
  assert.equal(resolvePublicSitePath('/site'), '/');
  assert.equal(resolvePublicSitePath('#contact'), '#contact');
  assert.equal(resolvePublicSitePath('https://360management.lk'), 'https://360management.lk');
  assert.equal(resolvePublicSitePath('javascript:alert(1)'), '/');
  assert.equal(resolvePublicSitePath('//evil.example/phish'), '/');

  assert.equal(stripSitePrefix('/site'), '/');
  assert.equal(stripSitePrefix('/site/news/article-1/'), '/news/article-1');
  assert.equal(stripSitePrefix('/brands'), '/brands');
});

test('computeEffectiveStats dynamically updates autoBrandCount metrics', () => {
  const effective = computeEffectiveStats(DEFAULT_CMS_DATA.settings.whyChooseUs.stats, 7);
  const first = effective.find((s) => s.autoBrandCount);
  assert.ok(first);
  assert.equal(first.value, '7');
});

test('resolveSeoMeta prioritizes item SEO, then route page SEO, then defaults', () => {
  const resolved = resolveSeoMeta(
    '/news/custom-article',
    {
      title: 'Fallback Title',
      description: 'Fallback Desc',
      ogImage: '/default.jpg',
    },
    DEFAULT_CMS_DATA.pageSeo,
    {
      metaTitle: 'Custom SEO Title',
      canonicalPath: '/news/custom-article/',
    }
  );
  assert.equal(resolved.title, 'Custom SEO Title');
  assert.equal(resolved.description, 'Fallback Desc');
  assert.equal(resolved.canonicalPath, '/news/custom-article');

  const homeResolved = resolveSeoMeta(
    '/',
    { title: 'Default Home', description: 'Default Home Desc' },
    DEFAULT_CMS_DATA.pageSeo
  );
  assert.equal(homeResolved.title, DEFAULT_CMS_DATA.pageSeo[0].metaTitle);
});

test('brand and news category filters respect active/published flags', () => {
  const allBrands = filterBrandsByCategory(DEFAULT_CMS_DATA.brands, 'all');
  assert.equal(allBrands.length, 4);

  const corporateBrands = filterBrandsByCategory(DEFAULT_CMS_DATA.brands, 'corporate');
  assert.equal(corporateBrands.length, 3);

  const creativeBrands = filterBrandsByCategory(DEFAULT_CMS_DATA.brands, 'creative');
  assert.equal(creativeBrands.length, 1);

  const techNews = filterNewsByCategory(DEFAULT_CMS_DATA.news, 'Technology & Transformation');
  assert.ok(techNews.length >= 1);
  assert.ok(techNews.every((a) => a.category === 'Technology & Transformation'));
});

test('normalizeNetlifyFunctionUrl maps Netlify Function redirect paths cleanly to Express routes', () => {
  assert.equal(normalizeNetlifyFunctionUrl('/api/cms/bootstrap'), '/api/cms/bootstrap');
  assert.equal(
    normalizeNetlifyFunctionUrl('/.netlify/functions/api/api/cms/bootstrap'),
    '/api/cms/bootstrap'
  );
  assert.equal(
    normalizeNetlifyFunctionUrl('/.netlify/functions/api/enquiries'),
    '/api/enquiries'
  );
  assert.equal(normalizeNetlifyFunctionUrl('/.netlify/functions/api/sitemap.xml'), '/sitemap.xml');
  assert.equal(normalizeNetlifyFunctionUrl('/sitemap.xml'), '/sitemap.xml');
});

test('sanitizeSupabaseBucketName ignores S3 URLs and falls back safely to bucket 360', () => {
  assert.equal(
    sanitizeSupabaseBucketName('https://sxcjzmturppwznspfeti.storage.supabase.co/storage/v1/s3'),
    '360'
  );
  assert.equal(sanitizeSupabaseBucketName(''), '360');
  assert.equal(sanitizeSupabaseBucketName('360'), '360');
  assert.equal(sanitizeSupabaseBucketName('custom-bucket'), 'custom-bucket');
});

test('validateSafeExternalBackendOrigin allows public HTTPS backends and blocks SSRF private/loopback targets', () => {
  assert.equal(
    validateSafeExternalBackendOrigin('https://360backend.netlify.app/'),
    'https://360backend.netlify.app'
  );
  assert.equal(
    validateSafeExternalBackendOrigin('https://backend.360management.lk'),
    'https://backend.360management.lk'
  );
  assert.equal(validateSafeExternalBackendOrigin('http://360backend.netlify.app'), null);
  assert.equal(validateSafeExternalBackendOrigin('https://localhost:3000'), null);
  assert.equal(validateSafeExternalBackendOrigin('https://127.0.0.1'), null);
  assert.equal(validateSafeExternalBackendOrigin('https://169.254.169.254'), null);
  assert.equal(validateSafeExternalBackendOrigin('https://10.0.0.5'), null);
  assert.equal(validateSafeExternalBackendOrigin('https://192.168.1.10'), null);
});

test('computeOpaqueBounds crops uneven transparent padding around logo artwork accurately', () => {
  const width = 100;
  const height = 80;
  const rgba = new Uint8ClampedArray(width * height * 4);

  for (let y = 25; y < 35; y++) {
    for (let x = 30; x < 50; x++) {
      const idx = (y * width + x) * 4;
      rgba[idx] = 229;
      rgba[idx + 1] = 27;
      rgba[idx + 2] = 42;
      rgba[idx + 3] = 255;
    }
  }

  const bounds = computeOpaqueBounds(rgba, width, height, 12, 2);
  assert.deepEqual(bounds, { x: 28, y: 23, width: 24, height: 14 });
  assert.equal(shouldTrimBounds(bounds!, width, height), true);

  const emptyRgba = new Uint8ClampedArray(40 * 40 * 4);
  assert.equal(computeOpaqueBounds(emptyRgba, 40, 40), null);
});

test('cookie consent preferences serialize, parse, and always enforce strictly necessary cookies', () => {
  const prefs = buildCookiePreferences(
    { functional: true, analytics: false, marketing: true },
    '2026-11-28T10:00:00.000Z'
  );
  assert.equal(prefs.necessary, true);

  const raw = serializeCookieConsent(prefs);
  const parsed = parseCookieConsent(raw);
  assert.ok(parsed);
  assert.equal(parsed.necessary, true);
  assert.equal(parsed.functional, true);
  assert.equal(parsed.analytics, false);
  assert.equal(parsed.marketing, true);
  assert.equal(parsed.decidedAtIso, '2026-11-28T10:00:00.000Z');

  assert.equal(parseCookieConsent('{bad-json'), null);
  assert.equal(parseCookieConsent(null), null);
});

test('public frontend removes all CMS admin files and ships hardened Netlify _redirects & _headers', () => {
  const removedPaths = [
    'src/pages/AdminPage.tsx',
    'src/components/admin',
    'src/services/adminApi.ts',
    'src/services/supabaseSync.ts',
    'server/auth.ts',
    'server/excelExport.ts',
  ];
  for (const rel of removedPaths) {
    assert.equal(
      fs.existsSync(path.resolve(process.cwd(), rel)),
      false,
      `Expected backend/admin path "${rel}" to be removed from public frontend`
    );
  }

  const redirectsContent = fs.readFileSync(path.resolve(process.cwd(), 'public', '_redirects'), 'utf8');
  assert.ok(redirectsContent.indexOf('/api/*') < redirectsContent.indexOf('/* '));

  const headersContent = fs.readFileSync(path.resolve(process.cwd(), 'public', '_headers'), 'utf8');
  assert.match(headersContent, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headersContent, /Referrer-Policy:/);
});
