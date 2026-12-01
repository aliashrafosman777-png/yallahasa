import { describe, expect, it } from 'vitest';
import {
  LANDING_GUARANTEES,
  LANDING_GUARANTEES_SECTION,
  STUDENT_PLATFORM_GUARANTEES,
  TEACHER_OFF_PLATFORM_RULE,
} from './platformPolicies';

describe('platformPolicies', () => {
  it('keeps two student guarantees covering refund and teacher ban', () => {
    expect(STUDENT_PLATFORM_GUARANTEES).toHaveLength(2);
    expect(STUDENT_PLATFORM_GUARANTEES[0].ar).toMatch(/فلوس|رد/);
    expect(STUDENT_PLATFORM_GUARANTEES[0].ar).toMatch(/يحضر|تغي/);
    expect(STUDENT_PLATFORM_GUARANTEES[1].ar).toMatch(/حظر/);
    expect(STUDENT_PLATFORM_GUARANTEES[1].ar).toMatch(/إساءة|اساءة/);
    expect(STUDENT_PLATFORM_GUARANTEES[0].en.toLowerCase()).toMatch(/refund/);
    expect(STUDENT_PLATFORM_GUARANTEES[1].en.toLowerCase()).toMatch(/ban/);
  });

  it('keeps teacher off-platform dealing rule', () => {
    expect(TEACHER_OFF_PLATFORM_RULE.ar).toMatch(/خارج التطبيق/);
    expect(TEACHER_OFF_PLATFORM_RULE.ar).toMatch(/حظر/);
    expect(TEACHER_OFF_PLATFORM_RULE.ar).toMatch(/مستحق/);
    expect(TEACHER_OFF_PLATFORM_RULE.en.toLowerCase()).toMatch(/outside/);
    expect(TEACHER_OFF_PLATFORM_RULE.en.toLowerCase()).toMatch(/ban/);
  });

  it('exposes landing guarantee cards', () => {
    expect(LANDING_GUARANTEES_SECTION.title).toBe('ضمانات يلا حصة');
    expect(LANDING_GUARANTEES).toHaveLength(3);
    expect(LANDING_GUARANTEES.map((g) => g.index)).toEqual(['01', '02', '03']);
  });
});
