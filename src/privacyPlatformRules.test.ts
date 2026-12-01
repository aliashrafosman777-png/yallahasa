import { describe, expect, it } from 'vitest';
import { STUDENT_PLATFORM_GUARANTEES, TEACHER_OFF_PLATFORM_RULE } from './platformPolicies';

/** Mirror of PrivacyPolicyPage section 9 bullets for regression safety. */
function privacyPlatformRules(lang: 'ar' | 'en'): string[] {
  if (lang === 'ar') {
    return [
      STUDENT_PLATFORM_GUARANTEES[0].ar,
      STUDENT_PLATFORM_GUARANTEES[1].ar,
      TEACHER_OFF_PLATFORM_RULE.ar,
    ];
  }
  return [
    STUDENT_PLATFORM_GUARANTEES[0].en,
    STUDENT_PLATFORM_GUARANTEES[1].en,
    TEACHER_OFF_PLATFORM_RULE.en,
  ];
}

describe('privacy platform rules section', () => {
  it('includes student refund, abuse ban, and teacher off-platform rule (ar/en)', () => {
    for (const lang of ['ar', 'en'] as const) {
      const bullets = privacyPlatformRules(lang);
      expect(bullets).toHaveLength(3);
      const blob = bullets.join(' ');
      if (lang === 'ar') {
        expect(blob).toMatch(/فلوس|رد/);
        expect(blob).toMatch(/حظر/);
        expect(blob).toMatch(/خارج التطبيق/);
      } else {
        expect(blob.toLowerCase()).toMatch(/refund/);
        expect(blob.toLowerCase()).toMatch(/ban/);
        expect(blob.toLowerCase()).toMatch(/outside/);
      }
    }
  });
});
