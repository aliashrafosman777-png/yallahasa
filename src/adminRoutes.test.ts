import { describe, expect, it } from 'vitest';
import {
  ADMIN_BASE_PATH,
  buildAdminUrl,
  ensureAdminPathname,
  hasLegacyAdminQuery,
  isAdminPath,
  isLandingPath,
  normalizePathname,
  resolveLegacyAdminRedirect,
} from './adminRoutes';

describe('normalizePathname', () => {
  it('normalizes empty, trailing slashes, and case', () => {
    expect(normalizePathname('/')).toBe('/');
    expect(normalizePathname('')).toBe('/');
    expect(normalizePathname('/Admin/')).toBe('/admin');
    expect(normalizePathname('/HOME')).toBe('/home');
  });
});

describe('isAdminPath', () => {
  it('matches /admin and nested admin paths only', () => {
    expect(isAdminPath('/admin')).toBe(true);
    expect(isAdminPath('/admin/')).toBe(true);
    expect(isAdminPath('/Admin')).toBe(true);
    expect(isAdminPath('/admin/anything')).toBe(true);
    expect(isAdminPath('/')).toBe(false);
    expect(isAdminPath('/home')).toBe(false);
    expect(isAdminPath('/privacy/ar')).toBe(false);
    expect(isAdminPath('/administrator')).toBe(false);
  });
});

describe('isLandingPath', () => {
  it('matches public marketing entry paths', () => {
    expect(isLandingPath('/')).toBe(true);
    expect(isLandingPath('/home')).toBe(true);
    expect(isLandingPath('/landing')).toBe(true);
    expect(isLandingPath('/admin')).toBe(false);
    expect(isLandingPath('/privacy')).toBe(false);
  });
});

describe('hasLegacyAdminQuery', () => {
  it('detects tab and entity deep-link keys', () => {
    expect(hasLegacyAdminQuery('?tab=payments')).toBe(true);
    expect(hasLegacyAdminQuery('?paymentId=1')).toBe(true);
    expect(hasLegacyAdminQuery('?foo=bar')).toBe(false);
    expect(hasLegacyAdminQuery('')).toBe(false);
  });
});

describe('buildAdminUrl', () => {
  it('builds /admin with optional search and hash', () => {
    expect(buildAdminUrl()).toBe(ADMIN_BASE_PATH);
    expect(buildAdminUrl('?tab=payments')).toBe('/admin?tab=payments');
    expect(buildAdminUrl('tab=payments', '#x')).toBe('/admin?tab=payments#x');
  });
});

describe('resolveLegacyAdminRedirect', () => {
  it('redirects root + admin query to /admin preserving qs/hash', () => {
    expect(resolveLegacyAdminRedirect('/', '?tab=payments&paymentId=9', '#focus')).toBe(
      '/admin?tab=payments&paymentId=9#focus'
    );
  });

  it('does not redirect when already on /admin', () => {
    expect(resolveLegacyAdminRedirect('/admin', '?tab=payments')).toBeNull();
  });

  it('does not redirect landing without admin query', () => {
    expect(resolveLegacyAdminRedirect('/', '')).toBeNull();
    expect(resolveLegacyAdminRedirect('/', '?utm=1')).toBeNull();
  });

  it('never steals privacy, refund, or delete-account paths', () => {
    expect(resolveLegacyAdminRedirect('/privacy/ar', '?tab=payments')).toBeNull();
    expect(resolveLegacyAdminRedirect('/refund/ar', '?tab=payments')).toBeNull();
    expect(resolveLegacyAdminRedirect('/delete-account', '?tab=teachers')).toBeNull();
    expect(resolveLegacyAdminRedirect('/account-deletion/en', '?sessionId=1')).toBeNull();
  });
});

describe('ensureAdminPathname', () => {
  it('forces admin base when not already admin', () => {
    expect(ensureAdminPathname('/')).toBe('/admin');
    expect(ensureAdminPathname('/home')).toBe('/admin');
    expect(ensureAdminPathname('/admin')).toBe('/admin');
    expect(ensureAdminPathname('/admin/')).toBe('/admin');
  });
});
