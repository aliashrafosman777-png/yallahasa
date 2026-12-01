/** Landing “why Yalla Hesa” showcase copy. */

export type LandingBenefitCard = {
  title: string;
  desc: string;
  /** Zero-padded visual index, e.g. "01". */
  index: string;
  /** Icon glyph key rendered via CSS / aria-hidden span. */
  icon: 'live' | 'ask' | 'teachers' | 'stages' | 'mobile' | 'trial';
  /** Accent tone for card border / glow. */
  tone: 'blue' | 'cyan' | 'teal' | 'sky' | 'navy' | 'mint';
};

export const LANDING_BENEFITS: LandingBenefitCard[] = [
  {
    title: 'حصص مباشرة تفاعلية',
    desc: 'شرح حي مع معلمين خبراء — مش فيديو مسجّل فقط.',
    index: '01',
    icon: 'live',
    tone: 'blue',
  },
  {
    title: 'اسأل في لحظتها',
    desc: 'ارفع يدك واحصل على توضيح فوري أثناء الحصة.',
    index: '02',
    icon: 'ask',
    tone: 'cyan',
  },
  {
    title: 'معلمون معتمدون',
    desc: 'نفس المعلمون الظاهرون في التطبيق بعد مراجعة الإدارة.',
    index: '03',
    icon: 'teachers',
    tone: 'navy',
  },
  {
    title: 'مناسب لكل المراحل',
    desc: 'محتوى ومسارات للابتدائي والإعدادي والثانوي.',
    index: '04',
    icon: 'stages',
    tone: 'sky',
  },
  {
    title: 'تعلّم من موبايلك',
    desc: 'الحصص والاشتراكات والمتابعة كلها في تطبيق واحد.',
    index: '05',
    icon: 'mobile',
    tone: 'teal',
  },
  {
    title: 'ابدأ بتجربة مجانية',
    desc: 'جرّب المنصة قبل الالتزام — خطوة واضحة وبسيطة.',
    index: '06',
    icon: 'trial',
    tone: 'mint',
  },
];

export const LANDING_BENEFITS_SECTION = {
  kicker: 'لماذا نحن',
  title: 'لماذا يلا حصة؟',
  lead: 'تجربة تعليمية مباشرة وواضحة — مصممة للطالب وولي الأمر.',
} as const;
