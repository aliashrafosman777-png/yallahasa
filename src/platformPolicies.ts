/** Public platform guarantees & teacher conduct rules (landing + privacy). */

export type PolicyBullet = { ar: string; en: string };

export const STUDENT_PLATFORM_GUARANTEES: PolicyBullet[] = [
  {
    ar: 'إذا لم يحضر المدرّس الحصة أو تغيّب عن البرنامج، تضمن المنصة ردّ فلوس الطالب وفق مراجعة الإدارة وسياسات الاسترجاع.',
    en: 'If a teacher does not attend a session or is absent from the program, the platform guarantees a student refund subject to admin review and refund policy.',
  },
  {
    ar: 'عند حدوث إساءة من مدرّس، تتخذ المنصة إجراءً يشمل إمكانية حظر المدرّس من التطبيق.',
    en: 'If a teacher mistreats a student, the platform will take action — including banning the teacher from the app.',
  },
];

export const TEACHER_OFF_PLATFORM_RULE: PolicyBullet = {
  ar: 'التعامل مع طلاب التطبيق خارج التطبيق يؤدي إلى الحظر النهائي وخصم باقي المستحقات المالية المتواجدة في التطبيق.',
  en: 'Dealing with app students outside the app results in a permanent ban and forfeiture of remaining in-app dues.',
};

export const LANDING_GUARANTEES_SECTION = {
  kicker: 'حماية الطالب',
  title: 'ضمانات يلا حصة',
  lead: 'التزام واضح أثناء استخدام المنصة — للطالب وولي الأمر.',
} as const;

export const LANDING_GUARANTEES = [
  {
    title: 'ردّ الفلوس عند الغياب',
    desc: STUDENT_PLATFORM_GUARANTEES[0].ar,
    index: '01',
    tone: 'teal' as const,
  },
  {
    title: 'حظر عند الإساءة',
    desc: STUDENT_PLATFORM_GUARANTEES[1].ar,
    index: '02',
    tone: 'navy' as const,
  },
  {
    title: 'قواعد صارمة للمعلمين',
    desc: TEACHER_OFF_PLATFORM_RULE.ar,
    index: '03',
    tone: 'blue' as const,
  },
];
