import { describe, expect, it } from 'vitest';
import { STUDENT_PLATFORM_GUARANTEES, TEACHER_OFF_PLATFORM_RULE } from './platformPolicies';
import { isRefundPath, resolveRefundLang } from './RefundPolicyPage';

describe('refund policy routes', () => {
  it('detects refund public paths', () => {
    expect(isRefundPath('/refund')).toBe(true);
    expect(isRefundPath('/refund/ar')).toBe(true);
    expect(isRefundPath('/refund/en')).toBe(true);
    expect(isRefundPath('/refund-policy')).toBe(true);
    expect(isRefundPath('/refunds/ar')).toBe(true);
    expect(isRefundPath('/privacy/ar')).toBe(false);
  });

  it('resolves language from path', () => {
    expect(resolveRefundLang('/refund/en')).toBe('en');
    expect(resolveRefundLang('/refund/ar')).toBe('ar');
    expect(resolveRefundLang('/refund')).toBe('ar');
  });
});

describe('refund policy content anchors', () => {
  it('keeps student refund + teacher rules in shared policies', () => {
    expect(STUDENT_PLATFORM_GUARANTEES[0].ar).toMatch(/ردّ|فلوس|استرجاع/);
    expect(STUDENT_PLATFORM_GUARANTEES[0].en.toLowerCase()).toMatch(/refund/);
    expect(TEACHER_OFF_PLATFORM_RULE.ar).toMatch(/خارج التطبيق/);
    expect(TEACHER_OFF_PLATFORM_RULE.en.toLowerCase()).toMatch(/outside/);
  });
});
