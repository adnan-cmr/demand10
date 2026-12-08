import { fetchTopLists, fetchDataFacets } from '@/services/publicDataApi';

const BASE_URL = 'https://rankb2b.com';

/**
 * Every URL Google Search Console reported as 404.
 * The sitemap must NEVER emit these — they are dead pages.
 * (If you later add middleware/410 handling, keep this list in sync.)
 */
const GONE_PATHS = new Set([
  // --- IT & services ---
  '/data/information-technology-and-services/novosibirsk/softaria',
  '/data/information-technology-and-services/unknown/gopas',
  '/data/information-technology-and-services/yverdon-les-bains/digital-convergence-solutions-sarl',
  '/data/information-technology-and-services/unknown/stratacent',
  '/data/information-technology-and-services/unknown/anura',
  '/data/information-technology-and-services/unknown/optalitix',
  '/data/information-technology-and-services/bucharest/web-synapse',
  '/data/information-technology-and-services/unknown/asure-as',
  '/data/information-technology-and-services/unknown/zyte',
  '/data/information-technology-and-services/amsterdam/smartlockr',
  '/data/information-technology-and-services/joenkoeping/yellow-solution-ab',

  // --- Accounting ---
  '/data/accounting/unknown/wilson-toellner-cpa',
  '/data/accounting/unknown/hireathena',

  // --- Animation / media ---
  '/data/animation/unknown/simply-explainer',
  '/data/animation/unknown/lightbox-animation-studios',
  '/data/media-production/unknown/lightstream-animation-studios',

  // --- Real estate ---
  '/data/real-estate/unknown/rumball-sedgwick',
  '/data/real-estate/unknown/faller-real-estate',

  // --- Construction ---
  '/data/construction/unknown/greenbrook-engineering-services',

  // --- Categories ---
  '/categories/architectural-services',
  '/categories/accounting-software',
]);

/** Normalize a path and check it against the 410 denylist. */
function isGone(path) {
  return GONE_PATHS.has(path.replace(/\/+$/, ''));
}

export default async function sitemap() {
  const now = new Date();

  // ---------- 1. Static pages ----------
  const routes = ['', '/data', '/categories', '/privacy-policy', '/term-policies'].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: route === '' ? 1.0 : 0.8,
  }));

  // ---------- 2. Dynamic Categories ----------
  // Skip deleted/archived records AND anything in the 410 denylist.
  const listsRes = await fetchTopLists();
  const lists = (listsRes?.lists || []).filter(
    (list) =>
      list?.slug &&
      list?.status !== 'deleted' &&
      list?.status !== 'archived' &&
      !isGone(`/categories/${list.slug}`)
  );

  const categoryRoutes = lists.map((list) => ({
    url: `${BASE_URL}/categories/${list.slug}`,
    lastModified: list.updatedAt ? new Date(list.updatedAt) : now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // ---------- 3. Dynamic Industries ----------
  // Clean path URLs (/data/:industry) — NOT query strings (/data?industry=).
  // Skips deleted/archived records and the 410 denylist.
  const facetsRes = await fetchDataFacets();
  const industries = (facetsRes?.industries || []).filter(
    (ind) =>
      ind?.slug &&
      ind?.status !== 'deleted' &&
      ind?.status !== 'archived' &&
      !isGone(`/data/${ind.slug}`)
  );

  const industryRoutes = industries.map((ind) => ({
    url: `${BASE_URL}/data/${ind.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // ---------- 4. Combine + de-dupe ----------
  const all = [...routes, ...categoryRoutes, ...industryRoutes];
  const seen = new Set();
  return all.filter((r) => {
    if (seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });
}