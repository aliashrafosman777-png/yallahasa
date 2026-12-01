import { useEffect, useMemo } from 'react';
import { STUDENT_PLATFORM_GUARANTEES, TEACHER_OFF_PLATFORM_RULE } from './platformPolicies';

export type RefundLang = 'ar' | 'en';

const UPDATED = '2026-10-15';
const CONTACT_EMAIL = 'ahmexhemdan@gmail.com';
const APP_NAME_AR = 'يلا حصة';
const APP_NAME_EN = 'YallaHesa';
const PACKAGE_ID = 'com.ahmedhemdan.yallahesa';
const ADMIN_URL = 'https://yallahesa-admin.vercel.app';

export const REFUND_URL_AR = `${ADMIN_URL}/refund/ar`;
export const REFUND_URL_EN = `${ADMIN_URL}/refund/en`;

export function isRefundPath(pathname = window.location.pathname): boolean {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  return (
    p === '/refund' ||
    p === '/refunds' ||
    p === '/refund-policy' ||
    p === '/refund/ar' ||
    p === '/refund/en' ||
    p === '/refunds/ar' ||
    p === '/refunds/en' ||
    p === '/refund-ar' ||
    p === '/refund-en'
  );
}

export function resolveRefundLang(pathname = window.location.pathname): RefundLang {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  if (p.endsWith('/en') || p.endsWith('-en')) return 'en';
  if (p.endsWith('/ar') || p.endsWith('-ar')) return 'ar';
  return 'ar';
}

function isEmbedMode(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('embed') === '1';
  } catch {
    return false;
  }
}

type Section = { h: string; body: string[] };

function sectionsFor(lang: RefundLang): Section[] {
  if (lang === 'ar') {
    return [
      {
        h: '1. نظرة عامة',
        body: [
          `توضح هذه الصفحة سياسة الاسترجاع في منصة ${APP_NAME_AR} (${APP_NAME_EN}) للطلاب والمعلمين.`,
          `معرّف تطبيق أندرويد: ${PACKAGE_ID}.`,
          `موقع السياسة: ${ADMIN_URL}/refund`,
          'تتم جميع المدفوعات عبر صفحة كاشير الآمنة؛ ولا يُفعّل الاشتراك أو المحتوى إلا بعد تحقق الخادم من نجاح العملية.',
        ],
      },
      {
        h: '2. متى يستحق الطالب استرجاعاً؟',
        body: [
          STUDENT_PLATFORM_GUARANTEES[0].ar,
          'عند إلغاء اشتراك نشط وبقيت حصص غير مستهلكة وفق قواعد المنصة ومراجعة الإدارة، قد يُنشأ مستحق استرجاع للحصص المتبقية.',
          'حالات الغياب أو عدم أداء الحصة من طرف المعلم تُراجع تشغيلياً؛ الاسترجاع ليس تلقائياً بدون تحقق.',
          STUDENT_PLATFORM_GUARANTEES[1].ar,
        ],
      },
      {
        h: '3. كيف يُحسب مبلغ الاسترجاع؟',
        body: [
          'يعتمد المبلغ المستحق على الحصص المتبقية غير المستهلكة من الباقة وقت الإلغاء أو التحقق، وفق حساب المنصة.',
          'لا يشمل الاسترجاع عادةً الحصص التي أُنجزت أو استُهلكت ضمن الاشتراك.',
          'قد تختلف التفاصيل حسب نوع الباقة (فردي / مجموعة) وسعر الحصة المسجّل عند الاشتراك.',
          'المبلغ النهائي الظاهر للطالب في التطبيق هو المرجع بعد اعتماد الإدارة.',
        ],
      },
      {
        h: '4. خطوات الاسترجاع',
        body: [
          'يُراجع الطلب أو الحالة من الإدارة (إلغاء اشتراك، بلاغ غياب، أو تحقق تشغيلي).',
          'عند الاستحقاق يُنشأ سجل استرجاع بحالة «بانتظار التحويل».',
          'تحوّل الإدارة المبلغ عبر وسيلة التحويل المعتمدة (مثل InstaPay أو فودافون كاش) ثم تسجّل الاسترجاع كـ «تم التحويل» مع إيصال عند اللزوم.',
          'يمكنك متابعة حالة الاسترجاع من نشاطك داخل تطبيق الموبايل (تبويب الاشتراكات / الاسترجاعات).',
        ],
      },
      {
        h: '5. المدة المتوقعة',
        body: [
          'نسعى لمراجعة الحالات خلال مدة معقولة بعد الإبلاغ أو اعتماد الإلغاء.',
          'تنفيذ التحويل يعتمد على اكتمال بيانات التواصل ووسيلة الدفع المتاحة للطالب ومراجعة الإدارة.',
          'التأخيرات البنكية أو مزوّدي المحافظ خارج سيطرة المنصة بالكامل.',
        ],
      },
      {
        h: '6. ما لا يُسترجع عادةً',
        body: [
          'الحصص المكتملة أو المستهلكة ضمن الاشتراك.',
          'المبالغ المرتبطة بطلبات ما زالت قيد المراجعة ولم تُعتمد بعد.',
          'حالات إساءة الاستخدام أو مخالفة قواعد المنصة بعد التحقق.',
          'مشتريات الملازم الرقمية بعد إتاحة المحتوى، إلا إذا تطلب قانون المستهلك أو سياسة كاشير خلاف ذلك.',
        ],
      },
      {
        h: '7. قواعد المعلمين ذات الصلة',
        body: [
          TEACHER_OFF_PLATFORM_RULE.ar,
          'غياب المعلم عن الحصة أو البرنامج قد يؤدي إلى استرجاع للطالب وإجراءات على حساب المعلم وفق مراجعة الإدارة.',
        ],
      },
      {
        h: '8. التعديلات على هذه السياسة',
        body: [
          'قد نحدّث هذه الصفحة من وقت لآخر. تاريخ آخر تحديث يظهر أسفل الصفحة.',
          'استمرار استخدام التطبيق بعد التحديث يعني الاطلاع على النسخة المحدّثة.',
        ],
      },
      {
        h: '9. التواصل',
        body: [
          `للاستفسارات المتعلقة بالاسترجاع: ${CONTACT_EMAIL}`,
          `النسخة العربية: ${REFUND_URL_AR}`,
          `English version: ${REFUND_URL_EN}`,
        ],
      },
    ];
  }

  return [
    {
      h: '1. Overview',
      body: [
        `This page explains the refund policy for ${APP_NAME_EN} (${APP_NAME_AR}) for students and teachers.`,
        `Android package: ${PACKAGE_ID}.`,
        `Policy site: ${ADMIN_URL}/refund`,
        'All payments use Kashier secure checkout. A subscription or purchase is activated only after server verification.',
      ],
    },
    {
      h: '2. When is a student refund due?',
      body: [
        STUDENT_PLATFORM_GUARANTEES[0].en,
        'When an active subscription is cancelled and unused sessions remain under platform rules and admin review, a refund due may be created for remaining sessions.',
        'Teacher no-shows or unperformed sessions are reviewed operationally; refunds are not automatic without verification.',
        STUDENT_PLATFORM_GUARANTEES[1].en,
      ],
    },
    {
      h: '3. How is the refund amount calculated?',
      body: [
        'The due amount is based on unused remaining sessions in the pack at cancel/verification time, per platform calculation.',
        'Completed or consumed sessions are generally not refunded.',
        'Details may vary by pack type (one-to-one / group) and the session price recorded at subscription.',
        'The final amount shown to the student in the app after admin confirmation is the reference.',
      ],
    },
    {
      h: '4. Refund process',
      body: [
        'Admin reviews the case (subscription cancel, absence report, or operational check).',
        'When due, a refund record is created with status “Awaiting transfer”.',
        'Admin transfers the amount via the supported method (e.g. InstaPay or Vodafone Cash) and marks it “Paid”, with a receipt when required.',
        'You can track refund status in the mobile app Activity tab (subscriptions / refunds).',
      ],
    },
    {
      h: '5. Expected timing',
      body: [
        'We aim to review cases within a reasonable period after a report or approved cancel.',
        'Transfer timing depends on complete student payout details and admin processing.',
        'Bank or wallet provider delays are outside full platform control.',
      ],
    },
    {
      h: '6. What is usually not refunded',
      body: [
        'Completed or consumed sessions within a subscription.',
        'Amounts tied to requests still pending admin approval.',
        'Abuse or policy-violation cases after verification.',
        'Digital books after the content is made available, except where consumer law or Kashier policy requires otherwise.',
      ],
    },
    {
      h: '7. Related teacher rules',
      body: [
        TEACHER_OFF_PLATFORM_RULE.en,
        'Teacher absence from a session or the program may lead to a student refund and teacher-account actions after admin review.',
      ],
    },
    {
      h: '8. Changes to this policy',
      body: [
        'We may update this page from time to time. The last-updated date appears at the bottom.',
        'Continued use of the app after changes means you have reviewed the updated policy.',
      ],
    },
    {
      h: '9. Contact',
      body: [
        `Refund questions: ${CONTACT_EMAIL}`,
        `Arabic version: ${REFUND_URL_AR}`,
        `English version: ${REFUND_URL_EN}`,
      ],
    },
  ];
}

export function RefundPolicyPage() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();

  useEffect(() => {
    if (
      path === '/refund' ||
      path === '/refunds' ||
      path === '/refund-policy'
    ) {
      const embed = isEmbedMode() ? '?embed=1' : '';
      window.history.replaceState({}, '', `/refund/ar${embed}`);
    }
  }, [path]);

  const lang = resolveRefundLang(window.location.pathname);
  const isAr = lang === 'ar';
  const embed = isEmbedMode();
  const sections = useMemo(() => sectionsFor(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.title = isAr
      ? `سياسة الاسترجاع — ${APP_NAME_AR}`
      : `Refund Policy — ${APP_NAME_EN}`;
  }, [lang, isAr]);

  return (
    <div className={`privacy-page${embed ? ' privacy-embed' : ''}`} dir={isAr ? 'rtl' : 'ltr'} lang={lang}>
      <header className="privacy-top">
        <div className="privacy-brand">
          <img src="/logo.jpg" alt={APP_NAME_AR} className="privacy-logo" />
          <div>
            <p className="privacy-kicker">{isAr ? 'مستند قانوني' : 'Legal'}</p>
            <h1>{isAr ? 'سياسة الاسترجاع' : 'Refund Policy'}</h1>
          </div>
        </div>
      </header>

      <main className="privacy-content">
        <p className="privacy-lead">
          {isAr
            ? 'توضح هذه السياسة متى وكيف تتم عمليات الاسترجاع للطلاب في يلا حصة، بما يتوافق مع ضمانات المنصة ومراجعة الإدارة.'
            : 'This policy explains when and how student refunds work on YallaHesa, aligned with platform guarantees and admin review.'}
        </p>

        <div className="privacy-chips" aria-hidden>
          <span className="privacy-chip">{isAr ? 'استرجاع الطلاب' : 'Student refunds'}</span>
          <span className="privacy-chip">{isAr ? 'مراجعة الإدارة' : 'Admin review'}</span>
          <span className="privacy-chip">Kashier · EGP</span>
          <span className="privacy-chip">{isAr ? 'حصص متبقية' : 'Remaining sessions'}</span>
        </div>

        {sections.map((s) => (
          <section key={s.h} className="privacy-section">
            <h2>{s.h}</h2>
            <ul>
              {s.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}

        <p className="privacy-meta privacy-meta-end">
          {isAr ? `آخر تحديث: ${UPDATED}` : `Last updated: ${UPDATED}`}
          {' · '}
          {APP_NAME_EN}
        </p>
      </main>

      {!embed ? (
        <footer className="privacy-foot">
          <a href="/privacy/ar" className="privacy-home-link">
            {isAr ? 'الخصوصية' : 'Privacy'}
          </a>
          <a href="/delete-account" className="privacy-home-link">
            {isAr ? 'حذف الحساب' : 'Delete account'}
          </a>
          <a href="/" className="privacy-home-link">
            {isAr ? 'الصفحة الرئيسية' : 'Home'}
          </a>
          <a href="/admin" className="privacy-home-link">
            {isAr ? 'دخول الإدارة' : 'Admin login'}
          </a>
        </footer>
      ) : null}
    </div>
  );
}
