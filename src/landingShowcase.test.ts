import { describe, expect, it } from 'vitest';
import { LANDING_BENEFITS, LANDING_BENEFITS_SECTION } from './landingShowcase';

describe('landing showcase — benefits', () => {
  it('keeps six why-us benefits with stable indices, icons, and tones', () => {
    expect(LANDING_BENEFITS).toHaveLength(6);
    expect(LANDING_BENEFITS.map((b) => b.title)).toEqual([
      'حصص مباشرة تفاعلية',
      'اسأل في لحظتها',
      'معلمون معتمدون',
      'مناسب لكل المراحل',
      'تعلّم من موبايلك',
      'ابدأ بتجربة مجانية',
    ]);
    expect(LANDING_BENEFITS.map((b) => b.index)).toEqual(['01', '02', '03', '04', '05', '06']);
    const icons = new Set(LANDING_BENEFITS.map((b) => b.icon));
    expect(icons.size).toBe(6);
    const tones = new Set(LANDING_BENEFITS.map((b) => b.tone));
    expect(tones.size).toBe(6);
    for (const b of LANDING_BENEFITS) {
      expect(b.desc.trim().length).toBeGreaterThan(10);
      expect(b.tone).toMatch(/^(blue|cyan|teal|sky|navy|mint)$/);
    }
  });

  it('exposes section copy for لماذا يلا حصة', () => {
    expect(LANDING_BENEFITS_SECTION.title).toBe('لماذا يلا حصة؟');
    expect(LANDING_BENEFITS_SECTION.lead).toMatch(/تجربة تعليمية/);
    expect(LANDING_BENEFITS_SECTION.kicker).toBe('لماذا نحن');
  });
});
