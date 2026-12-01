import { describe, expect, it } from 'vitest';
import { isTermsPath, resolveTermsLang } from './TermsPage';

describe('terms public routes', () => {
  it('recognizes every supported terms URL', () => {
    expect(isTermsPath('/terms')).toBe(true);
    expect(isTermsPath('/terms/ar')).toBe(true);
    expect(isTermsPath('/terms/en')).toBe(true);
    expect(isTermsPath('/terms-of-service')).toBe(true);
    expect(isTermsPath('/privacy/ar')).toBe(false);
  });

  it('resolves English explicitly and Arabic by default', () => {
    expect(resolveTermsLang('/terms/en')).toBe('en');
    expect(resolveTermsLang('/terms/ar')).toBe('ar');
    expect(resolveTermsLang('/terms')).toBe('ar');
  });
});
