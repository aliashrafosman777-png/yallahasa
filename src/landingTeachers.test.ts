import { describe, expect, it, vi } from 'vitest';
import {
  LANDING_TEACHERS_TAKE,
  buildLandingTeacherPriceLabel,
  buildLandingTeachersUrl,
  fetchLandingTeachers,
  formatLandingMoney,
  mapLandingTeacher,
  resolveLandingApiBase,
  resolveLandingTeacherPrices,
  teacherInitials,
  teacherSubjectLabel,
  toPositiveSessionPrice,
} from './landingTeachers';
import { extractUploadsPath, resolvePublicMediaUrl } from './publicMediaUrl';

describe('teacherInitials', () => {
  it('builds initials from one or more name parts', () => {
    expect(teacherInitials('أحمد')).toBe('أح');
    expect(teacherInitials('أحمد صابر')).toBe('أص');
    expect(teacherInitials('  منى   كمال  ')).toBe('مك');
    expect(teacherInitials('')).toBe('؟');
  });
});

describe('teacherSubjectLabel', () => {
  it('prefers subjects list, then subject, then langTrack', () => {
    expect(teacherSubjectLabel({ subjects: ['فيزياء', 'رياضيات', 'كيمياء'] })).toBe('فيزياء · رياضيات');
    expect(teacherSubjectLabel({ subject: 'إنجليزي', subjects: [] })).toBe('إنجليزي');
    expect(teacherSubjectLabel({ langTrack: 'ثانوي' })).toBe('ثانوي');
    expect(teacherSubjectLabel({})).toBe('معلم معتمد');
  });
});

describe('mapLandingTeacher', () => {
  it('maps happy path with avatar rewrite', () => {
    const card = mapLandingTeacher(
      {
        id: 't1',
        fullName: 'أحمد صابر',
        subjects: ['فيزياء'],
        rating: 4.9,
        reviewsCount: 12,
        badge: 'Top',
        avatarUrl: '/uploads/portfolios/a.jpg',
      },
      'https://api.example.com'
    );
    expect(card).toEqual({
      id: 't1',
      fullName: 'أحمد صابر',
      subjectLabel: 'فيزياء',
      rating: 4.9,
      reviewsCount: 12,
      badge: 'Top',
      avatarUrl: 'https://api.example.com/uploads/portfolios/a.jpg',
      initials: 'أص',
      priceLabel: null,
    });
  });

  it('rejects empty id/name and normalizes bad numbers', () => {
    expect(mapLandingTeacher({ id: '', fullName: 'X' })).toBeNull();
    expect(mapLandingTeacher({ id: '1', fullName: '  ' })).toBeNull();
    const card = mapLandingTeacher({ id: 9, fullName: 'نور', rating: 'x' as unknown as number, reviewsCount: -3 });
    expect(card?.rating).toBe(0);
    expect(card?.reviewsCount).toBe(0);
    expect(card?.priceLabel).toBeNull();
  });

  it('maps session prices onto the card without inventing amounts', () => {
    const card = mapLandingTeacher({
      id: 't2',
      fullName: 'هاجر',
      startingPrice: 80,
      offerOneToOne: true,
      oneToOnePrice: 200,
      offerGroup: true,
      groupPrice: 80,
    });
    expect(card?.priceLabel).toBe('فردية من 200 ج.م · جماعية من 80 ج.م');
  });
});

describe('landing teacher prices', () => {
  it('rejects zero, NaN, negative, and absurd amounts', () => {
    expect(toPositiveSessionPrice(0)).toBeNull();
    expect(toPositiveSessionPrice(-10)).toBeNull();
    expect(toPositiveSessionPrice(Number.NaN)).toBeNull();
    expect(toPositiveSessionPrice('x')).toBeNull();
    expect(toPositiveSessionPrice(1_000_000)).toBeNull();
    expect(toPositiveSessionPrice(200)).toBe(200);
  });

  it('formats Egyptian pounds without trailing zeros', () => {
    expect(formatLandingMoney(200)).toBe('200 ج.م');
    expect(formatLandingMoney(80.5)).toBe('80.5 ج.م');
    expect(formatLandingMoney(0)).toBe('');
  });

  it('prefers lowest prices from subjectOffers over profile-level fields', () => {
    const prices = resolveLandingTeacherPrices({
      startingPrice: 50,
      offerOneToOne: true,
      oneToOnePrice: 300,
      offerGroup: true,
      groupPrice: 120,
      subjectOffers: [
        { offerOneToOne: true, oneToOnePrice: 200, offerGroup: false, groupPrice: 0 },
        { offerOneToOne: false, oneToOnePrice: 999, offerGroup: true, groupPrice: 80 },
      ],
    });
    expect(prices).toEqual({ starting: 50, oneToOne: 200, group: 80 });
  });

  it('does not use disabled offer prices or zeros', () => {
    expect(
      buildLandingTeacherPriceLabel({
        startingPrice: 0,
        offerOneToOne: false,
        oneToOnePrice: 200,
        offerGroup: true,
        groupPrice: 0,
        subjectOffers: [{ offerOneToOne: true, oneToOnePrice: 0, offerGroup: false, groupPrice: 90 }],
      })
    ).toBeNull();
  });

  it('falls back to startingPrice when session types are missing', () => {
    expect(buildLandingTeacherPriceLabel({ startingPrice: 150 })).toBe('من 150 ج.م');
    expect(buildLandingTeacherPriceLabel({ offerOneToOne: true, oneToOnePrice: 200 })).toBe(
      'فردية من 200 ج.م'
    );
    expect(buildLandingTeacherPriceLabel({ offerGroup: true, groupPrice: 80 })).toBe(
      'جماعية من 80 ج.م'
    );
  });
});

describe('resolveLandingApiBase / buildLandingTeachersUrl', () => {
  it('uses explicit base and featured path by default', () => {
    expect(resolveLandingApiBase('https://api.example.com/')).toBe('https://api.example.com');
    expect(buildLandingTeachersUrl({ apiBase: 'https://api.example.com', take: 6 })).toBe(
      'https://api.example.com/api/teachers/featured?take=6'
    );
    expect(buildLandingTeachersUrl({ apiBase: '', take: LANDING_TEACHERS_TAKE, useListPath: true })).toBe(
      '/api/teachers?mode=all&sort=rating&take=6'
    );
  });

  it('clamps take to safe bounds', () => {
    expect(buildLandingTeachersUrl({ apiBase: '', take: 0 })).toContain('take=1');
    expect(buildLandingTeachersUrl({ apiBase: '', take: 999 })).toContain('take=100');
  });
});

describe('fetchLandingTeachers', () => {
  it('loads featured path first without credentials', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ id: 'a', fullName: 'Ali', subject: 'Math', rating: 5, reviewsCount: 1 }],
    });

    const rows = await fetchLandingTeachers({
      take: 3,
      apiBase: 'https://api.example.com',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://api.example.com/api/teachers/featured?take=3',
      expect.objectContaining({
        method: 'GET',
        credentials: 'omit',
      })
    );
    const init = fetchImpl.mock.calls[0]?.[1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
    expect(rows).toHaveLength(1);
    expect(rows[0].fullName).toBe('Ali');
  });

  it('falls back to list path when featured fails', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [{ id: 'b', fullName: 'Basma', subject: 'Physics' }],
      });

    const rows = await fetchLandingTeachers({
      take: 2,
      apiBase: '',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(fetchImpl).toHaveBeenNthCalledWith(
      1,
      '/api/teachers/featured?take=2',
      expect.any(Object)
    );
    expect(fetchImpl).toHaveBeenNthCalledWith(
      2,
      '/api/teachers?mode=all&sort=rating&take=2',
      expect.any(Object)
    );
    expect(rows[0].fullName).toBe('Basma');
  });

  it('throws when both featured and list fail', async () => {
    await expect(
      fetchLandingTeachers({
        apiBase: '',
        fetchImpl: vi.fn().mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch,
      })
    ).rejects.toThrow(/teachers_http_500/);
  });

  it('returns [] for non-array JSON', async () => {
    const empty = await fetchLandingTeachers({
      apiBase: '',
      fetchImpl: vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ items: [] }),
      }) as unknown as typeof fetch,
    });
    expect(empty).toEqual([]);
  });
});

describe('resolvePublicMediaUrl', () => {
  it('rewrites uploads paths and keeps external https', () => {
    expect(extractUploadsPath('https://old.host/uploads/avatars/x.png')).toBe('uploads/avatars/x.png');
    expect(resolvePublicMediaUrl('/uploads/avatars/x.png', 'https://api.example.com')).toBe(
      'https://api.example.com/uploads/avatars/x.png'
    );
    expect(resolvePublicMediaUrl('https://lh3.googleusercontent.com/a/x', 'https://api.example.com')).toBe(
      'https://lh3.googleusercontent.com/a/x'
    );
    expect(resolvePublicMediaUrl(null)).toBeNull();
    expect(resolvePublicMediaUrl('')).toBeNull();
  });
});
