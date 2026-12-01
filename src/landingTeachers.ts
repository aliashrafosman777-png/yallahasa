import { API_BASE_URL } from './api';
import { resolvePublicMediaUrl } from './publicMediaUrl';

/** Subset of public `TeacherListItemDto` used on the landing (same as mobile marketplace). */
export type MarketplaceSubjectOffer = {
  offerOneToOne?: boolean | null;
  oneToOnePrice?: number | null;
  offerGroup?: boolean | null;
  groupPrice?: number | null;
};

export type MarketplaceTeacherDto = {
  id?: string | number;
  fullName?: string | null;
  subject?: string | null;
  subjects?: string[] | null;
  langTrack?: string | null;
  avatarUrl?: string | null;
  badge?: string | null;
  rating?: number | null;
  reviewsCount?: number | null;
  startingPrice?: number | null;
  offerOneToOne?: boolean | null;
  oneToOnePrice?: number | null;
  offerGroup?: boolean | null;
  groupPrice?: number | null;
  subjectOffers?: MarketplaceSubjectOffer[] | null;
};

export type LandingTeacherCard = {
  id: string;
  fullName: string;
  subjectLabel: string;
  rating: number;
  reviewsCount: number;
  badge: string;
  avatarUrl: string | null;
  initials: string;
  /** Compact Arabic price line, or null when the API has no valid session price. */
  priceLabel: string | null;
};

export const LANDING_TEACHERS_TAKE = 6;

/**
 * Browser landing should use same-origin `/api` (Vite + Vercel proxies).
 * That avoids CORS and matches production proxy behavior.
 */
export function resolveLandingApiBase(explicit?: string): string {
  if (typeof explicit === 'string') return explicit.replace(/\/+$/, '');
  if (typeof window !== 'undefined') return '';
  return String(API_BASE_URL || '').replace(/\/+$/, '');
}

export function teacherInitials(fullName: string): string {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`;
}

export function teacherSubjectLabel(teacher: Pick<MarketplaceTeacherDto, 'subject' | 'subjects' | 'langTrack'>): string {
  const subjects = Array.isArray(teacher.subjects)
    ? teacher.subjects.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
  if (subjects.length > 0) {
    return subjects.slice(0, 2).join(' · ');
  }
  const subject = String(teacher.subject || '').trim();
  if (subject) return subject;
  const track = String(teacher.langTrack || '').trim();
  return track || 'معلم معتمد';
}

/** Positive session price only — never 0, NaN, or absurd values from a bad payload. */
export function toPositiveSessionPrice(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0 || n >= 1_000_000) return null;
  return n;
}

export function formatLandingMoney(amount: number): string {
  const safe = toPositiveSessionPrice(amount);
  if (safe == null) return '';
  const text = Number.isInteger(safe) ? String(safe) : String(Math.round(safe * 100) / 100);
  return `${text} ج.م`;
}

function minPrice(...values: unknown[]): number | null {
  let min: number | null = null;
  for (const value of values) {
    const n = toPositiveSessionPrice(value);
    if (n == null) continue;
    if (min == null || n < min) min = n;
  }
  return min;
}

/**
 * Lowest 1:1 / group prices from the public teacher DTO.
 * Prefers `subjectOffers` (current commerce), then profile-level prices.
 */
export function resolveLandingTeacherPrices(teacher: MarketplaceTeacherDto): {
  starting: number | null;
  oneToOne: number | null;
  group: number | null;
} {
  const offerOneToOne: number[] = [];
  const offerGroup: number[] = [];

  if (Array.isArray(teacher.subjectOffers)) {
    for (const offer of teacher.subjectOffers) {
      if (!offer || typeof offer !== 'object') continue;
      if (offer.offerOneToOne === true) {
        const p = toPositiveSessionPrice(offer.oneToOnePrice);
        if (p != null) offerOneToOne.push(p);
      }
      if (offer.offerGroup === true) {
        const p = toPositiveSessionPrice(offer.groupPrice);
        if (p != null) offerGroup.push(p);
      }
    }
  }

  const oneToOne =
    minPrice(...offerOneToOne) ??
    (teacher.offerOneToOne === false ? null : toPositiveSessionPrice(teacher.oneToOnePrice));
  const group =
    minPrice(...offerGroup) ??
    (teacher.offerGroup === false ? null : toPositiveSessionPrice(teacher.groupPrice));

  const starting = toPositiveSessionPrice(teacher.startingPrice) ?? minPrice(oneToOne, group);

  return { starting, oneToOne, group };
}

/** Same “from lowest pack price” idea as the mobile listing, with 1:1 vs group when known. */
export function buildLandingTeacherPriceLabel(teacher: MarketplaceTeacherDto): string | null {
  const { starting, oneToOne, group } = resolveLandingTeacherPrices(teacher);
  if (oneToOne != null && group != null) {
    return `فردية من ${formatLandingMoney(oneToOne)} · جماعية من ${formatLandingMoney(group)}`;
  }
  if (oneToOne != null) return `فردية من ${formatLandingMoney(oneToOne)}`;
  if (group != null) return `جماعية من ${formatLandingMoney(group)}`;
  if (starting != null) return `من ${formatLandingMoney(starting)}`;
  return null;
}

export function mapLandingTeacher(raw: MarketplaceTeacherDto, apiBase = ''): LandingTeacherCard | null {
  const id = raw?.id != null ? String(raw.id).trim() : '';
  const fullName = String(raw?.fullName || '').trim();
  if (!id || !fullName) return null;

  const ratingNum = Number(raw?.rating);
  const reviewsNum = Number(raw?.reviewsCount);

  return {
    id,
    fullName,
    subjectLabel: teacherSubjectLabel(raw),
    rating: Number.isFinite(ratingNum) ? ratingNum : 0,
    reviewsCount: Number.isFinite(reviewsNum) ? Math.max(0, Math.floor(reviewsNum)) : 0,
    badge: String(raw?.badge || '').trim(),
    avatarUrl: resolvePublicMediaUrl(raw?.avatarUrl, apiBase),
    initials: teacherInitials(fullName),
    priceLabel: buildLandingTeacherPriceLabel(raw),
  };
}

export function buildLandingTeachersUrl(opts?: {
  take?: number;
  apiBase?: string;
  /** When true, uses mobile `GET /api/teachers` list contract. */
  useListPath?: boolean;
}): string {
  const take = Math.min(100, Math.max(1, Math.floor(opts?.take ?? LANDING_TEACHERS_TAKE)));
  const base = resolveLandingApiBase(opts?.apiBase);
  const qs = new URLSearchParams({ take: String(take) });
  const path = opts?.useListPath
    ? `/api/teachers?mode=all&sort=rating&${qs.toString()}`
    : `/api/teachers/featured?${qs.toString()}`;
  return base ? `${base}${path}` : path;
}

function parseTeacherCards(data: unknown, apiBase: string): LandingTeacherCard[] {
  if (!Array.isArray(data)) return [];
  const cards: LandingTeacherCard[] = [];
  for (const row of data) {
    const mapped = mapLandingTeacher(row as MarketplaceTeacherDto, apiBase);
    if (mapped) cards.push(mapped);
  }
  return cards;
}

/**
 * Public marketplace teachers for the landing page.
 * Uses token-free `fetch` + same-origin proxy (no admin JWT).
 */
export async function fetchLandingTeachers(opts?: {
  take?: number;
  signal?: AbortSignal;
  apiBase?: string;
  fetchImpl?: typeof fetch;
}): Promise<LandingTeacherCard[]> {
  const apiBase = resolveLandingApiBase(opts?.apiBase);
  const fetchFn = opts?.fetchImpl ?? fetch;
  const take = opts?.take ?? LANDING_TEACHERS_TAKE;

  const tryUrl = async (useListPath: boolean) => {
    const url = buildLandingTeachersUrl({ take, apiBase, useListPath });
    const res = await fetchFn(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: opts?.signal,
      credentials: 'omit',
    });
    if (!res.ok) {
      throw new Error(`teachers_http_${res.status}`);
    }
    return parseTeacherCards(await res.json(), apiBase);
  };

  try {
    return await tryUrl(false);
  } catch (err) {
    if (opts?.signal?.aborted) throw err;
    // Older API hosts may not have /featured yet — fall back to mobile list contract.
    return await tryUrl(true);
  }
}
