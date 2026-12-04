import { buildDefaultPublicCmsData } from '../src/data/defaultCmsState';
import type { CmsPublicData } from '../src/types/cms';
import {
  fetchPublicCmsFromBackendApi,
  fetchPublicCmsFromSupabase,
  getConfiguredCmsBackendOrigin,
  getServerSupabaseConfig,
} from './supabaseServer';

let cachedPublicCms: CmsPublicData | null = null;
let lastRemoteRefreshMs = 0;
let activeRefreshPromise: Promise<CmsPublicData> | null = null;

const REMOTE_CACHE_TTL_MS = 15_000;

function mergePublicCmsWithDefaults(partial: Partial<CmsPublicData>): CmsPublicData {
  const fresh = buildDefaultPublicCmsData();
  return {
    settings: {
      ...fresh.settings,
      ...(partial.settings ?? {}),
      company: { ...fresh.settings.company, ...(partial.settings?.company ?? {}) },
      branding: { ...fresh.settings.branding, ...(partial.settings?.branding ?? {}) },
      homeHero: { ...fresh.settings.homeHero, ...(partial.settings?.homeHero ?? {}) },
      watchStory: { ...fresh.settings.watchStory, ...(partial.settings?.watchStory ?? {}) },
      whoWeAre: { ...fresh.settings.whoWeAre, ...(partial.settings?.whoWeAre ?? {}) },
      ecosystemSection: {
        ...fresh.settings.ecosystemSection,
        ...(partial.settings?.ecosystemSection ?? {}),
      },
      whyChooseUs: { ...fresh.settings.whyChooseUs, ...(partial.settings?.whyChooseUs ?? {}) },
      workflowSection: {
        ...fresh.settings.workflowSection,
        ...(partial.settings?.workflowSection ?? {}),
      },
      clientsSection: {
        ...fresh.settings.clientsSection,
        ...(partial.settings?.clientsSection ?? {}),
      },
      feedbacksSection: {
        ...fresh.settings.feedbacksSection,
        ...(partial.settings?.feedbacksSection ?? {}),
      },
      enquiryForm: { ...fresh.settings.enquiryForm, ...(partial.settings?.enquiryForm ?? {}) },
      whatsapp: { ...fresh.settings.whatsapp, ...(partial.settings?.whatsapp ?? {}) },
      socials: Array.isArray(partial.settings?.socials)
        ? partial.settings.socials
        : fresh.settings.socials,
      pageHeroes: {
        news: { ...fresh.settings.pageHeroes.news, ...(partial.settings?.pageHeroes?.news ?? {}) },
        brands: {
          ...fresh.settings.pageHeroes.brands,
          ...(partial.settings?.pageHeroes?.brands ?? {}),
        },
        about: {
          ...fresh.settings.pageHeroes.about,
          ...(partial.settings?.pageHeroes?.about ?? {}),
        },
        contact: {
          ...fresh.settings.pageHeroes.contact,
          ...(partial.settings?.pageHeroes?.contact ?? {}),
        },
        clients: {
          ...fresh.settings.pageHeroes.clients,
          ...(partial.settings?.pageHeroes?.clients ?? {}),
        },
      },
      aboutPage: { ...fresh.settings.aboutPage, ...(partial.settings?.aboutPage ?? {}) },
    },
    brandCategories:
      Array.isArray(partial.brandCategories) && partial.brandCategories.length > 0
        ? [...partial.brandCategories].sort((a, b) => a.displayOrder - b.displayOrder)
        : fresh.brandCategories,
    brands:
      Array.isArray(partial.brands) && partial.brands.length > 0
        ? [...partial.brands]
            .filter((b) => b.isActive !== false)
            .sort((a, b) => a.displayOrder - b.displayOrder)
        : fresh.brands,
    newsCategories:
      Array.isArray(partial.newsCategories) && partial.newsCategories.length > 0
        ? [...partial.newsCategories].sort((a, b) => a.displayOrder - b.displayOrder)
        : fresh.newsCategories,
    news:
      Array.isArray(partial.news) && partial.news.length > 0
        ? [...partial.news]
            .filter((n) => n.isPublished !== false)
            .map((item) => {
              if (Array.isArray(item.gallery) && item.gallery.length > 1) return item;
              const fallback = fresh.news.find((d) => d.id === item.id || d.slug === item.slug);
              if (!fallback) return item;
              return {
                ...item,
                gallery:
                  Array.isArray(item.gallery) && item.gallery.length > 0
                    ? [
                        ...item.gallery,
                        ...fallback.gallery.filter(
                          (fg) => !item.gallery.some((ig) => ig.src === fg.src)
                        ),
                      ]
                    : fallback.gallery,
              };
            })
            .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        : fresh.news,
    clients:
      Array.isArray(partial.clients) && partial.clients.length > 0
        ? [...partial.clients]
            .filter((c) => c.isActive !== false)
            .sort((a, b) => a.displayOrder - b.displayOrder)
        : fresh.clients,
    feedbacks:
      Array.isArray(partial.feedbacks) && partial.feedbacks.length > 0
        ? [...partial.feedbacks]
            .filter((f) => f.isActive !== false)
            .sort((a, b) => a.displayOrder - b.displayOrder)
        : fresh.feedbacks,
    pageSeo:
      Array.isArray(partial.pageSeo) && partial.pageSeo.length > 0
        ? partial.pageSeo
        : fresh.pageSeo,
    updatedAtIso: partial.updatedAtIso || fresh.updatedAtIso,
  };
}

export function getPublicCmsPayload(): CmsPublicData {
  if (!cachedPublicCms) {
    cachedPublicCms = buildDefaultPublicCmsData();
  }
  return cachedPublicCms;
}

/**
 * Refreshes public website content from Supabase (preferred) or CMS_BACKEND_URL
 * with short in-memory caching so CMS backend updates appear live on the frontend.
 */
export async function ensurePublicCmsLoaded(forceRefresh = false): Promise<CmsPublicData> {
  const current = getPublicCmsPayload();
  const hasRemoteSource = Boolean(getServerSupabaseConfig() || getConfiguredCmsBackendOrigin());
  if (!hasRemoteSource) {
    return current;
  }

  const now = Date.now();
  if (!forceRefresh && lastRemoteRefreshMs > 0 && now - lastRemoteRefreshMs < REMOTE_CACHE_TTL_MS) {
    return current;
  }

  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const fromSupabase = await fetchPublicCmsFromSupabase();
      const remoteData = fromSupabase ?? (await fetchPublicCmsFromBackendApi());
      if (remoteData) {
        cachedPublicCms = mergePublicCmsWithDefaults(remoteData);
      }
      lastRemoteRefreshMs = Date.now();
      return getPublicCmsPayload();
    } catch {
      return current;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}
