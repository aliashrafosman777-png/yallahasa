import { describe, expect, it } from 'vitest';
import { EGYPT_SCHOOL_YEARS, STAGE_LABEL_AR } from './egyptSchoolYears';

describe('admin egyptSchoolYears', () => {
  it('matches backend catalog size and codes', () => {
    expect(EGYPT_SCHOOL_YEARS).toHaveLength(12);
    expect(EGYPT_SCHOOL_YEARS.map((y) => y.code)).toEqual([
      'EG-P1',
      'EG-P2',
      'EG-P3',
      'EG-P4',
      'EG-P5',
      'EG-P6',
      'EG-I1',
      'EG-I2',
      'EG-I3',
      'EG-S1',
      'EG-S2',
      'EG-S3',
    ]);
  });

  it('has Arabic stage labels for every stage', () => {
    expect(STAGE_LABEL_AR.primary).toBe('ابتدائي');
    expect(STAGE_LABEL_AR.intermediate).toBe('إعدادي');
    expect(STAGE_LABEL_AR.secondary).toBe('ثانوي');
  });

  it('value equals nameAr and sortOrder is sequential', () => {
    EGYPT_SCHOOL_YEARS.forEach((y, i) => {
      expect(y.value).toBe(y.nameAr);
      expect(y.sortOrder).toBe(i + 1);
      expect(['primary', 'intermediate', 'secondary']).toContain(y.stage);
    });
  });
});
