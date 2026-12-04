import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  BrandCategoryEntity,
  CmsBrandEntity,
  CmsNewsArticle,
  CmsPublicData,
  FeedbackEntity,
  NewsCategoryEntity,
  PageSeoRecord,
  SiteSettings,
} from '../src/types/cms';
import type { ClientEntity } from '../src/data/clients';

export const DEFAULT_SUPABASE_URL = 'https://sxcjzmturppwznspfeti.supabase.co';
export const DEFAULT_SUPABASE_BUCKET = '360';

const PLACEHOLDER_RE = /^(my_|your_|replace_|change_me|todo|placeholder)/i;

export function sanitizeSupabaseBucketName(rawBucket: string | undefined): string {
  const value = (rawBucket || '').trim();
  if (
    !value ||
    PLACEHOLDER_RE.test(value) ||
    /^https?:\/\//i.test(value) ||
    value.includes('/') ||
    value.includes(' ')
  ) {
    return DEFAULT_SUPABASE_BUCKET;
  }
  return value;
}

export function getResolvedSupabaseUrl(): string {
  const envUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl) && !PLACEHOLDER_RE.test(envUrl)) {
    return envUrl;
  }
  return DEFAULT_SUPABASE_URL;
}

export function getResolvedSupabaseBucket(): string {
  const envBucket =
    process.env.SUPABASE_STORAGE_BUCKET || process.env.VITE_SUPABASE_STORAGE_BUCKET || '';
  return sanitizeSupabaseBucketName(envBucket);
}

/**
 * Validates an optional external CMS Backend origin strictly to public HTTPS hosts,
 * blocking loopback, private RFC1918, and link-local metadata addresses against SSRF.
 */
export function validateSafeExternalBackendOrigin(rawUrl: string | undefined): string | null {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed || PLACEHOLDER_RE.test(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;

    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^0\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^fc00:/i.test(host) ||
      /^fe80:/i.test(host)
    ) {
      return null;
    }

    return parsed.origin;
  } catch {
    return null;
  }
}

export function getConfiguredCmsBackendOrigin(): string | null {
  return validateSafeExternalBackendOrigin(
    process.env.CMS_BACKEND_URL || process.env.VITE_CMS_API_URL
  );
}

export interface ServerSupabaseConfig {
  url: string;
  apiKey: string;
  bucket: string;
}

export function getServerSupabaseConfig(): ServerSupabaseConfig | null {
  const url = getResolvedSupabaseUrl();
  const apiKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!url || !/^https?:\/\//i.test(url) || !apiKey || PLACEHOLDER_RE.test(apiKey)) {
    return null;
  }

  return {
    url,
    apiKey,
    bucket: getResolvedSupabaseBucket(),
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedClientKey = '';

function getSupabasePublicReaderClient(): SupabaseClient | null {
  const cfg = getServerSupabaseConfig();
  if (!cfg) return null;

  const cacheSignature = `${cfg.url}|${cfg.apiKey.slice(0, 12)}|${cfg.apiKey.length}`;
  if (cachedClient && cachedClientKey === cacheSignature) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.apiKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        'X-Client-Info': '360-management-web-public/1.0',
      },
    },
  });
  cachedClientKey = cacheSignature;
  return cachedClient;
}

/* -------------------------------------------------------------------------- */
/* READ-ONLY PUBLIC ROW MAPPERS                                               */
/* -------------------------------------------------------------------------- */

function fromBrandRow(r: Record<string, unknown>, idx: number): CmsBrandEntity {
  const group =
    r.brand_group === 'creative' ? 'creative' : r.brand_group === 'corporate' ? 'corporate' : 'other';
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    cardTitle: String(r.card_title || String(r.name).toUpperCase()),
    cardSubtitle: String(r.card_subtitle || r.short_category || 'Business Solutions'),
    shortCategory: String(r.short_category || r.card_subtitle || 'Specialized Solutions'),
    brandGroup: group,
    categoryId: String(r.category_id || group || 'corporate'),
    tagline: String(r.tagline || ''),
    summary: String(r.summary || ''),
    overview: String(r.overview || ''),
    capabilities: Array.isArray(r.capabilities) ? (r.capabilities as CmsBrandEntity['capabilities']) : [],
    keyOutcomes: Array.isArray(r.key_outcomes) ? (r.key_outcomes as string[]) : [],
    idealFor: Array.isArray(r.ideal_for) ? (r.ideal_for as string[]) : [],
    accentTint: String(r.accent_tint || '#E51B2A'),
    logoLightUrl: r.logo_light_url ? String(r.logo_light_url) : undefined,
    logoDarkUrl: r.logo_dark_url ? String(r.logo_dark_url) : undefined,
    bannerImage: {
      src: String(r.banner_image_url || '/assets/images/journal-corporate-overview.jpg'),
      alt: String(r.banner_image_alt || `${String(r.name)} banner`),
      focalPointClass: String(r.banner_focal_point || 'object-center'),
    },
    gallery: Array.isArray(r.gallery) ? (r.gallery as CmsBrandEntity['gallery']) : [],
    seo: r.seo && typeof r.seo === 'object' ? (r.seo as CmsBrandEntity['seo']) : {},
    displayOrder: typeof r.display_order === 'number' ? r.display_order : idx + 1,
    isActive: r.is_active !== false,
  };
}

function fromNewsRow(r: Record<string, unknown>): CmsNewsArticle {
  const rawSeo =
    r.seo && typeof r.seo === 'object' ? { ...(r.seo as Record<string, unknown>) } : {};
  const embeddedLogo =
    typeof rawSeo._logoUrl === 'string' && rawSeo._logoUrl.trim()
      ? rawSeo._logoUrl.trim()
      : undefined;
  delete rawSeo._logoUrl;

  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    category: String(r.category || 'Corporate Structure'),
    divisionName: String(r.division_name || '360 Management'),
    brandId: String(r.brand_id || '360'),
    logoUrl: embeddedLogo,
    publishedAt: String(r.published_at || '2026-01-01'),
    publishedLabel: String(r.published_label || 'Official Group Briefing'),
    readTime: String(r.read_time || '3 min read'),
    isSampleEntry: Boolean(r.is_sample_entry),
    isPublished: r.is_published !== false,
    coverImage: {
      src: String(r.cover_image_url || '/assets/images/journal-corporate-overview.jpg'),
      alt: String(r.cover_image_alt || String(r.title)),
      focalPointClass: String(r.cover_focal_point || 'object-center'),
    },
    shortIntro: String(r.short_intro || ''),
    content: Array.isArray(r.content) ? (r.content as string[]) : [],
    keyHighlights: Array.isArray(r.key_highlights) ? (r.key_highlights as string[]) : [],
    gallery: Array.isArray(r.gallery) ? (r.gallery as CmsNewsArticle['gallery']) : [],
    relatedSlugs: Array.isArray(r.related_slugs) ? (r.related_slugs as string[]) : [],
    seo: rawSeo as CmsNewsArticle['seo'],
  };
}

function fromClientRow(r: Record<string, unknown>, idx: number): ClientEntity {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    subtitle: r.subtitle ? String(r.subtitle) : '',
    accentColor: String(r.accent_color || '#1c4779'),
    logoUrl: r.logo_url ? String(r.logo_url) : undefined,
    websiteUrl: r.website_url ? String(r.website_url) : undefined,
    displayOrder: typeof r.display_order === 'number' ? r.display_order : idx + 1,
    isActive: r.is_active !== false,
  };
}

function fromFeedbackRow(r: Record<string, unknown>, idx: number): FeedbackEntity {
  return {
    id: String(r.id),
    company: String(r.company),
    quote: String(r.quote),
    author: String(r.author),
    role: String(r.role || 'Client Partner'),
    initials: String(r.initials || 'CM'),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    displayOrder: typeof r.display_order === 'number' ? r.display_order : idx + 1,
    isActive: r.is_active !== false,
  };
}

function fromSeoRow(r: Record<string, unknown>): PageSeoRecord {
  return {
    id: String(r.id),
    routePath: String(r.route_path),
    pageLabel: String(r.page_label || r.route_path),
    metaTitle: r.meta_title ? String(r.meta_title) : '',
    metaDescription: r.meta_description ? String(r.meta_description) : '',
    ogTitle: r.og_title ? String(r.og_title) : '',
    ogDescription: r.og_description ? String(r.og_description) : '',
    ogImageUrl: r.og_image_url ? String(r.og_image_url) : undefined,
    keywords: r.keywords ? String(r.keywords) : '',
    canonicalPath: r.canonical_path ? String(r.canonical_path) : String(r.route_path),
    robots: r.robots ? String(r.robots) : 'index, follow',
  };
}

/* -------------------------------------------------------------------------- */
/* PUBLIC READ-ONLY HYDRATION & ENQUIRY SUBMISSION                            */
/* -------------------------------------------------------------------------- */

export async function fetchPublicCmsFromSupabase(): Promise<Partial<CmsPublicData> | null> {
  const supabase = getSupabasePublicReaderClient();
  if (!supabase) return null;

  try {
    // Strictly read ONLY public website rows — NEVER query admin_users, cms_admin_auth, or corporate_enquiries.
    const [
      settingsRes,
      brandCatsRes,
      brandsRes,
      newsCatsRes,
      newsRes,
      clientsRes,
      feedbacksRes,
      seoRes,
    ] = await Promise.all([
      supabase.from('cms_settings').select('id, settings, updated_at').eq('id', 'global').maybeSingle(),
      supabase.from('brand_categories').select('*').order('display_order', { ascending: true }),
      supabase.from('brands').select('*').eq('is_active', true).order('display_order', { ascending: true }),
      supabase.from('news_categories').select('*').order('display_order', { ascending: true }),
      supabase.from('news_articles').select('*').eq('is_published', true).order('published_at', { ascending: false }),
      supabase.from('clients').select('*').eq('is_active', true).order('display_order', { ascending: true }),
      supabase.from('feedbacks').select('*').eq('is_active', true).order('display_order', { ascending: true }),
      supabase.from('page_seo').select('*'),
    ]);

    if (settingsRes.error && brandsRes.error) {
      return null;
    }

    const partial: Partial<CmsPublicData> = {
      updatedAtIso: settingsRes.data?.updated_at
        ? String(settingsRes.data.updated_at)
        : new Date().toISOString(),
    };

    if (settingsRes.data?.settings) {
      partial.settings = settingsRes.data.settings as SiteSettings;
    }
    if (!brandCatsRes.error && Array.isArray(brandCatsRes.data) && brandCatsRes.data.length > 0) {
      partial.brandCategories = brandCatsRes.data.map((r, idx): BrandCategoryEntity => ({
        id: String(r.id),
        slug: String(r.slug),
        label: String(r.label),
        displayOrder: typeof r.display_order === 'number' ? r.display_order : idx + 1,
      }));
    }
    if (!brandsRes.error && Array.isArray(brandsRes.data) && brandsRes.data.length > 0) {
      partial.brands = brandsRes.data.map((r, idx) => fromBrandRow(r as Record<string, unknown>, idx));
    }
    if (!newsCatsRes.error && Array.isArray(newsCatsRes.data) && newsCatsRes.data.length > 0) {
      partial.newsCategories = newsCatsRes.data.map((r, idx): NewsCategoryEntity => ({
        id: String(r.id),
        slug: String(r.slug),
        label: String(r.label),
        displayOrder: typeof r.display_order === 'number' ? r.display_order : idx + 1,
      }));
    }
    if (!newsRes.error && Array.isArray(newsRes.data) && newsRes.data.length > 0) {
      partial.news = newsRes.data.map((r) => fromNewsRow(r as Record<string, unknown>));
    }
    if (!clientsRes.error && Array.isArray(clientsRes.data) && clientsRes.data.length > 0) {
      partial.clients = clientsRes.data.map((r, idx) => fromClientRow(r as Record<string, unknown>, idx));
    }
    if (!feedbacksRes.error && Array.isArray(feedbacksRes.data) && feedbacksRes.data.length > 0) {
      partial.feedbacks = feedbacksRes.data.map((r, idx) =>
        fromFeedbackRow(r as Record<string, unknown>, idx)
      );
    }
    if (!seoRes.error && Array.isArray(seoRes.data) && seoRes.data.length > 0) {
      partial.pageSeo = seoRes.data.map((r) => fromSeoRow(r as Record<string, unknown>));
    }

    return partial;
  } catch {
    return null;
  }
}

export async function fetchPublicCmsFromBackendApi(): Promise<Partial<CmsPublicData> | null> {
  const origin = getConfiguredCmsBackendOrigin();
  if (!origin) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${origin}/api/cms/bootstrap`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<CmsPublicData>;
    return data && data.settings ? data : null;
  } catch {
    return null;
  }
}

export interface PublicEnquirySubmissionPayload {
  id: string;
  referenceId: string;
  fullName: string;
  companyName: string;
  corporateEmail: string;
  phoneNumber: string;
  interestedService: string;
  message: string;
  source: string;
  submittedAtIso: string;
}

export async function insertPublicEnquiryToSupabase(
  enquiry: PublicEnquirySubmissionPayload
): Promise<boolean> {
  const supabase = getSupabasePublicReaderClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase.from('corporate_enquiries').insert({
      id: enquiry.id,
      reference_id: enquiry.referenceId,
      full_name: enquiry.fullName,
      company_name: enquiry.companyName,
      corporate_email: enquiry.corporateEmail,
      phone_number: enquiry.phoneNumber,
      interested_service: enquiry.interestedService,
      message: enquiry.message,
      status: 'new',
      notes: '',
      source: enquiry.source,
      submitted_at: enquiry.submittedAtIso,
      updated_at: enquiry.submittedAtIso,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function forwardPublicEnquiryToBackendApi(
  enquiry: Pick<
    PublicEnquirySubmissionPayload,
    'fullName' | 'companyName' | 'corporateEmail' | 'phoneNumber' | 'interestedService' | 'message'
  >
): Promise<{ referenceId?: string; submittedAtIso?: string } | null> {
  const origin = getConfiguredCmsBackendOrigin();
  if (!origin) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${origin}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(enquiry),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as { referenceId?: string; submittedAtIso?: string };
  } catch {
    return null;
  }
}
