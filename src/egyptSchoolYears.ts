/** Egypt MoE years — keep in sync with backend Helpers/EgyptSchoolYears.cs */
export type EgyptSchoolYear = {
  code: string;
  nameAr: string;
  nameEn: string;
  stage: 'kindergarten' | 'primary' | 'intermediate' | 'secondary' | 'vocational' | 'other';
  sortOrder: number;
  value: string;
};

export const EGYPT_SCHOOL_YEARS: readonly EgyptSchoolYear[] = [
  { code: 'EG-P1', nameAr: 'الصف الأول الابتدائي', nameEn: 'Primary 1', stage: 'primary', sortOrder: 1, value: 'الصف الأول الابتدائي' },
  { code: 'EG-P2', nameAr: 'الصف الثاني الابتدائي', nameEn: 'Primary 2', stage: 'primary', sortOrder: 2, value: 'الصف الثاني الابتدائي' },
  { code: 'EG-P3', nameAr: 'الصف الثالث الابتدائي', nameEn: 'Primary 3', stage: 'primary', sortOrder: 3, value: 'الصف الثالث الابتدائي' },
  { code: 'EG-P4', nameAr: 'الصف الرابع الابتدائي', nameEn: 'Primary 4', stage: 'primary', sortOrder: 4, value: 'الصف الرابع الابتدائي' },
  { code: 'EG-P5', nameAr: 'الصف الخامس الابتدائي', nameEn: 'Primary 5', stage: 'primary', sortOrder: 5, value: 'الصف الخامس الابتدائي' },
  { code: 'EG-P6', nameAr: 'الصف السادس الابتدائي', nameEn: 'Primary 6', stage: 'primary', sortOrder: 6, value: 'الصف السادس الابتدائي' },
  { code: 'EG-I1', nameAr: 'الصف الأول الإعدادي', nameEn: 'Intermediate 1', stage: 'intermediate', sortOrder: 7, value: 'الصف الأول الإعدادي' },
  { code: 'EG-I2', nameAr: 'الصف الثاني الإعدادي', nameEn: 'Intermediate 2', stage: 'intermediate', sortOrder: 8, value: 'الصف الثاني الإعدادي' },
  { code: 'EG-I3', nameAr: 'الصف الثالث الإعدادي', nameEn: 'Intermediate 3', stage: 'intermediate', sortOrder: 9, value: 'الصف الثالث الإعدادي' },
  { code: 'EG-S1', nameAr: 'الصف الأول الثانوي', nameEn: 'Secondary 1', stage: 'secondary', sortOrder: 10, value: 'الصف الأول الثانوي' },
  { code: 'EG-S2', nameAr: 'الصف الثاني الثانوي', nameEn: 'Secondary 2', stage: 'secondary', sortOrder: 11, value: 'الصف الثاني الثانوي' },
  { code: 'EG-S3', nameAr: 'الصف الثالث الثانوي', nameEn: 'Secondary 3', stage: 'secondary', sortOrder: 12, value: 'الصف الثالث الثانوي' },
];

export const STAGE_LABEL_AR: Record<EgyptSchoolYear['stage'], string> = {
  kindergarten: 'رياض أطفال',
  primary: 'ابتدائي',
  intermediate: 'إعدادي',
  secondary: 'ثانوي',
  vocational: 'فني / مهني',
  other: 'أخرى',
};
