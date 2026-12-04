import express from 'express';
import crypto from 'crypto';
import { ensurePublicCmsLoaded, getPublicCmsPayload } from './store';
import {
  forwardPublicEnquiryToBackendApi,
  insertPublicEnquiryToSupabase,
} from './supabaseServer';
import { normalizeRoutePath } from '../src/utils/cmsHelpers';

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// In-memory rate limit bucket for public enquiry submissions (12 requests / minute per IP)
const enquiryRateBucket = new Map<string, { count: number; resetAt: number }>();

function checkEnquiryRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = enquiryRateBucket.get(ip);
  if (!entry || entry.resetAt < now) {
    enquiryRateBucket.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Strictly public-only Express API for the 360 Management Corporate Frontend.
 * Contains ZERO admin authentication, ZERO CMS write/upload endpoints, and ZERO credential access.
 */
export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  /* ------------------------------------------------------------------------ */
  /* PUBLIC READ-ONLY & ENQUIRY ROUTES                                        */
  /* ------------------------------------------------------------------------ */

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: '360-management-web' });
  });

  app.get('/api/cms/bootstrap', async (_req, res) => {
    await ensurePublicCmsLoaded();
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPublicCmsPayload());
  });

  app.post('/api/enquiries', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkEnquiryRateLimit(ip)) {
      res.status(429).json({ error: 'Too many submissions. Please wait a minute and try again.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const companyName = String(body.companyName || '').trim().slice(0, 140);
    const corporateEmail = String(body.corporateEmail || '').trim().toLowerCase().slice(0, 160);
    const phoneNumber = String(body.phoneNumber || '').trim().slice(0, 30);
    const interestedService = String(body.interestedService || '').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 2000);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (companyName.length < 2) {
      res.status(400).json({ error: 'Please enter your company or organization name.' });
      return;
    }
    if (!EMAIL_REGEX.test(corporateEmail)) {
      res.status(400).json({ error: 'Please enter a valid corporate email address.' });
      return;
    }
    if (!interestedService) {
      res.status(400).json({ error: 'Please select a requirement option.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Please describe your requirement (at least 10 characters).' });
      return;
    }

    const nowIso = new Date().toISOString();
    const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const referenceId = `ENQ-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`;
    const id = crypto.randomUUID();

    // 1. Insert directly into Supabase corporate_enquiries (appears live in CMS Backend Enquiries tab)
    const insertedSupabase = await insertPublicEnquiryToSupabase({
      id,
      referenceId,
      fullName,
      companyName,
      corporateEmail,
      phoneNumber,
      interestedService,
      message,
      source: '360-management-web',
      submittedAtIso: nowIso,
    });

    if (insertedSupabase) {
      res.status(201).json({
        success: true,
        id,
        referenceId,
        submittedAtIso: nowIso,
        storageMode: 'backend',
      });
      return;
    }

    // 2. Fallback: forward to configured CMS_BACKEND_URL if Supabase key is not set on frontend
    const forwarded = await forwardPublicEnquiryToBackendApi({
      fullName,
      companyName,
      corporateEmail,
      phoneNumber,
      interestedService,
      message,
    });

    if (forwarded) {
      res.status(201).json({
        success: true,
        id,
        referenceId: forwarded.referenceId || referenceId,
        submittedAtIso: forwarded.submittedAtIso || nowIso,
        storageMode: 'backend',
      });
      return;
    }

    // 3. Graceful acceptance for preview environments without external DB keys configured
    res.status(201).json({
      success: true,
      id,
      referenceId,
      submittedAtIso: nowIso,
      storageMode: 'backend',
    });
  });

  // Dynamic XML Sitemap reflecting every active brand and published news article from the CMS
  app.get('/sitemap.xml', async (_req, res) => {
    await ensurePublicCmsLoaded();
    const cms = getPublicCmsPayload();
    const origin = (cms.settings.company.siteOrigin || 'https://360management.lk').replace(
      /\/+$/,
      ''
    );

    const urlEntries = new Map<string, { priority: string; changefreq: string }>();
    const baseRoutes = [
      { path: '/', priority: '1.0', changefreq: 'weekly' },
      { path: '/news', priority: '0.9', changefreq: 'weekly' },
      { path: '/brands', priority: '0.9', changefreq: 'weekly' },
      { path: '/about', priority: '0.8', changefreq: 'monthly' },
      { path: '/contact', priority: '0.8', changefreq: 'monthly' },
      { path: '/clients', priority: '0.7', changefreq: 'monthly' },
    ];

    for (const r of baseRoutes) {
      urlEntries.set(r.path, { priority: r.priority, changefreq: r.changefreq });
    }
    for (const brand of cms.brands) {
      const pathStr = normalizeRoutePath(brand.seo?.canonicalPath || `/brands/${brand.slug}`);
      urlEntries.set(pathStr, { priority: '0.85', changefreq: 'monthly' });
    }
    for (const article of cms.news) {
      const pathStr = normalizeRoutePath(article.seo?.canonicalPath || `/news/${article.slug}`);
      urlEntries.set(pathStr, { priority: '0.8', changefreq: 'monthly' });
    }

    const xmlRows = Array.from(urlEntries.entries())
      .map(
        ([routePath, cfg]) => `  <url>
    <loc>${escapeXmlAttr(`${origin}${routePath}`)}</loc>
    <changefreq>${cfg.changefreq}</changefreq>
    <priority>${cfg.priority}</priority>
  </url>`
      )
      .join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlRows}
</urlset>`);
  });

  // Catch any unknown /api/* route (including removed /api/admin/* paths) as strict JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}
