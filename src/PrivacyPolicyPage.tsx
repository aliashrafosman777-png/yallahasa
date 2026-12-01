import { useEffect, useMemo } from 'react';
import { STUDENT_PLATFORM_GUARANTEES, TEACHER_OFF_PLATFORM_RULE } from './platformPolicies';

export type PrivacyLang = 'ar' | 'en';

const UPDATED = '2026-11-16';
const CONTACT_EMAIL = 'ahmexhemdan@gmail.com';
const APP_NAME_AR = 'يلا حصة';
const APP_NAME_EN = 'YallaHesa';
const PACKAGE_ID = 'com.ahmedhemdan.yallahesa';
const ADMIN_URL = 'https://yallahesa-admin.vercel.app';
const API_HOST = 'attractive-clarity-production-4390.up.railway.app';

export const PRIVACY_URL_AR = `${ADMIN_URL}/privacy/ar`;
export const PRIVACY_URL_EN = `${ADMIN_URL}/privacy/en`;

export { STUDENT_PLATFORM_GUARANTEES, TEACHER_OFF_PLATFORM_RULE } from './platformPolicies';

export function isPrivacyPath(pathname = window.location.pathname): boolean {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  return (
    p === '/privacy' ||
    p === '/privacy-policy' ||
    p === '/privacy/ar' ||
    p === '/privacy/en' ||
    p === '/privacy-ar' ||
    p === '/privacy-en'
  );
}

export function resolvePrivacyLang(pathname = window.location.pathname): PrivacyLang {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  if (p.endsWith('/en') || p.endsWith('-en')) return 'en';
  if (p.endsWith('/ar') || p.endsWith('-ar')) return 'ar';
  // Default Arabic for Play / region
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

function sectionsFor(lang: PrivacyLang): Section[] {
  if (lang === 'ar') {
    return [
      {
        h: '1. من نحن',
        body: [
          `${APP_NAME_AR} (${APP_NAME_EN}) منصة تعليمية تربط الطلاب بالمعلمين عبر تطبيق الموبايل ولوحة إدارة على الويب.`,
          `معرّف تطبيق أندرويد: ${PACKAGE_ID}.`,
          `خادم الواجهة البرمجية: ${API_HOST}`,
          `موقع السياسة: ${ADMIN_URL}/privacy`,
        ],
      },
      {
        h: '2. البيانات التي نجمعها',
        body: [
          'بيانات الحساب: الاسم، البريد الإلكتروني، كلمة المرور (مشفّرة)، رقم الهاتف، الدولة، والصورة الشخصية إن رُفعت.',
          'بيانات حماية الطلاب: تاريخ الميلاد ورقم هاتف ولي الأمر لكل حساب طالب، وبريد ولي الأمر ورمز التحقق وسجل الموافقة للطلاب دون 13 عاماً.',
          'بيانات تسجيل الدخول عبر Google عند اختيارك ذلك (البريد والاسم والمعرّف من Google).',
          'بيانات الملف التعليمي للمعلمين: المواد، الصفوف، الأسعار، النبذة، روابط Zoom، صور المعرض، وأرقام التحويل للمستحقات.',
          'بيانات الاشتراك والدفع: تعالج كاشير جميع مدفوعات باقات الحصص والملازم الرقمية والظهور المميز. نحتفظ بمرجع الطلب وحالة العملية ومعرّف معاملة المزود للتحقق، ولا نخزّن أرقام البطاقات.',
          'محتوى تشغيلي: طلبات الحصص، الجلسات، التقييمات، الملازم وطلبات شرائها عند تفعيلها.',
          'بيانات الجهاز للإشعارات: رمز Expo Push، نوع النظام (Android/iOS)، واللغة المفضّلة.',
          'سجلات تقنية محدودة: عناوين IP وسجلات أخطاء السيرفر لأغراض الأمان والاستقرار.',
          'لا نجمع معرّف الإعلانات، ولا نطلب الموقع الجغرافي أو الميكروفون أو وصولاً واسعاً إلى ملفات الجهاز.',
        ],
      },
      {
        h: '3. كيف نستخدم البيانات',
        body: [
          'إنشاء وتشغيل حسابات الطلاب والمعلمين والإدارة.',
          'عرض المعلمين المعتمدين وإدارة الاشتراكات والحصص.',
          'إنشاء عمليات الدفع والتحقق منها عبر كاشير، وإدارة طلبات تعديل ملفات المعلمين.',
          'إرسال إشعارات داخل التطبيق وإشعارات دفع حول الاشتراك والمدفوعات والحصص والطلبات.',
          'تحسين الأمان ومنع إساءة الاستخدام.',
          'الامتثال للمتطلبات القانونية عند اللزوم.',
        ],
      },
      {
        h: '4. الإشعارات والصلاحيات',
        body: [
          'قد نطلب إذن الإشعارات على Android وiOS لإرسال تنبيهات الخدمة بعد تسجيل الدخول.',
          'يمكنك رفض الإذن أو إلغاؤه لاحقاً من إعدادات الجهاز؛ تبقى إشعارات داخل التطبيق متاحة وأنت مسجّل الدخول.',
          'تُطلب الكاميرا فقط إذا اخترت التقاط صورة شخصية. اختيار صورة موجودة يستخدم منتقي الصور الآمن في النظام دون وصول واسع إلى مكتبة الصور، ولا تُطلب هذه الصلاحيات عند فتح التطبيق.',
        ],
      },
      {
        h: '5. المشاركة مع أطراف ثالثة',
        body: [
          'لا نبيع بياناتك الشخصية.',
          'قد تُعالج بعض البيانات عبر مزودين ضروريين للتشغيل مثل: Railway للاستضافة وقاعدة البيانات والملفات، كاشير لمعالجة الدفع، Resend لرسائل التحقق والخدمة، Expo وApple وGoogle لتوجيه الإشعارات، Firebase/Google لتسجيل الدخول الاختياري، وZoom لروابط الحصص التي يوفّرها المعلمون.',
          'بيانات الملف العام للمعلم المعتمد تظهر لطلاب المنصة حسب إعدادات النشر.',
        ],
      },
      {
        h: '6. الاحتفاظ بالبيانات والأمان',
        body: [
          'نحتفظ بالبيانات طالما الحساب نشط أو حسب الحاجة لتقديم الخدمة والالتزامات القانونية.',
          'نستخدم HTTPS ورموز JWT لحماية الجلسات، مع تخزين آمن لرمز الجلسة على الجهاز قدر الإمكان.',
          'لا توجد حماية مطلقة على الإنترنت؛ نطبّق ضوابط معقولة لتقليل المخاطر.',
        ],
      },
      {
        h: '7. حقوقك وخياراتك',
        body: [
          'يمكنك تحديث بيانات ملفك من داخل التطبيق.',
          'يمكنك طلب تصحيح أو حذف بياناتك عبر البريد أدناه، مع مراعاة الالتزامات التشغيلية والقانونية.',
          'يمكنك تسجيل الخروج في أي وقت؛ يُلغى تفعيل رمز الإشعارات عند الخروج قدر الإمكان.',
        ],
      },
      {
        h: '8. خصوصية الأطفال',
        body: [
          'تخدم المنصة طلابًا في سن الدراسة، بمن فيهم أطفال دون 13 عاماً. نطلب تاريخ الميلاد بصورة محايدة ورقم ولي الأمر لكل طالب، ونطلب التحقق من بريد ولي الأمر وموافقته قبل إكمال إعداد حساب طالب دون 13 عاماً. لا يظهر تاريخ الميلاد أو بيانات ولي الأمر للمعلمين، ويمكن لولي الأمر طلب الوصول أو التصحيح أو الحذف عبر بريد التواصل.',
        ],
      },
      {
        h: '9. ضمانات الاستخدام وقواعد المعلمين',
        body: [
          STUDENT_PLATFORM_GUARANTEES[0].ar,
          STUDENT_PLATFORM_GUARANTEES[1].ar,
          TEACHER_OFF_PLATFORM_RULE.ar,
          'تُنفَّذ الاسترجاعات والحظر عبر مراجعة الإدارة عند الإبلاغ أو التحقق التشغيلي؛ استمرار استخدام المنصة يعني الموافقة على هذه القواعد.',
        ],
      },
      {
        h: '10. التعديلات على هذه السياسة',
        body: [
          'قد نحدّث هذه الصفحة من وقت لآخر. تاريخ آخر تحديث يظهر أسفل الصفحة. استمرار استخدام التطبيق بعد التحديث يعني الاطلاع على النسخة المحدّثة.',
        ],
      },
      {
        h: '11. التواصل',
        body: [
          `للاستفسارات المتعلقة بالخصوصية: ${CONTACT_EMAIL}`,
          `النسخة العربية: ${PRIVACY_URL_AR}`,
          `English version: ${PRIVACY_URL_EN}`,
        ],
      },
    ];
  }

  return [
    {
      h: '1. Who we are',
      body: [
        `${APP_NAME_EN} (${APP_NAME_AR}) is an education marketplace connecting students and teachers via a mobile app and an admin web console.`,
        `Android package: ${PACKAGE_ID}.`,
        `API host: ${API_HOST}`,
        `Policy site: ${ADMIN_URL}/privacy`,
      ],
    },
    {
      h: '2. Data we collect',
      body: [
        'Account data: name, email, password (hashed), phone, country, and optional profile photo.',
        'Student safety data: date of birth and a guardian phone for every student account, plus guardian email, verification code, and consent record for students under 13.',
        'Google Sign-In data when you choose that option (email, name, and Google subject id).',
        'Teacher profile data: subjects, grades, prices, bio, Zoom links, portfolio images, and payout transfer numbers.',
        'Subscription and payment data: Kashier processes all lesson-pack, digital-book, and featured-placement payments. We retain order references, transaction state, and provider transaction identifiers for verification, but do not store card numbers.',
        'Operational content: session requests, class sessions, reviews, books and book orders when enabled.',
        'Device data for push: Expo push token, platform (Android/iOS), and preferred locale.',
        'Limited technical logs: IP addresses and server error logs for security and reliability.',
        'We do not collect an advertising ID and do not request location, microphone, or broad device-file access.',
      ],
    },
    {
      h: '3. How we use data',
      body: [
        'Create and operate student, teacher, and admin accounts.',
        'Show approved teachers and manage subscriptions and sessions.',
        'Create and verify Kashier payments, and manage teacher profile change requests.',
        'Send in-app and push notifications about subscriptions, payments, sessions, and requests.',
        'Improve security and prevent abuse.',
        'Comply with legal obligations when required.',
      ],
    },
    {
      h: '4. Notifications and permissions',
      body: [
        'We may request notification permission on Android and iOS for service alerts after you sign in.',
        'You can deny or later revoke permission in system settings; in-app notifications remain available while signed in.',
        'Camera permission is requested only if you choose to take a profile photo. Choosing an existing image uses the system photo picker without broad photo-library access. These permissions are not requested when the app opens.',
      ],
    },
    {
      h: '5. Sharing with third parties',
      body: [
        'We do not sell your personal data.',
        'Data may be processed by providers needed to run the service: Railway for hosting, database, and files; Kashier for payments; Resend for verification and service email; Expo, Apple, and Google for push delivery; Firebase/Google for optional sign-in; and Zoom links supplied by teachers.',
        'Approved public teacher profile fields are visible to students on the platform.',
      ],
    },
    {
      h: '6. Retention and security',
      body: [
        'We keep data while the account is active or as needed to provide the service and meet legal duties.',
        'We use HTTPS and JWT session tokens; the mobile app stores session tokens securely where supported.',
        'No online system is perfectly secure; we apply reasonable safeguards to reduce risk.',
      ],
    },
    {
      h: '7. Your rights and choices',
      body: [
        'You can update profile data inside the app.',
        'You may request correction or deletion by contacting us at the email below, subject to operational and legal limits.',
        'You can sign out at any time; push tokens are deactivated on logout when possible.',
      ],
    },
    {
      h: '8. Children',
      body: [
        'The platform serves school-age students, including children under 13. We use a neutral date-of-birth screen, require a guardian phone for every student, and require guardian-email verification and consent before an under-13 student finishes account setup. Birth date and guardian details are not shown to teachers. A guardian may request access, correction, or deletion through the contact email.',
      ],
    },
    {
      h: '9. Usage guarantees and teacher rules',
      body: [
        STUDENT_PLATFORM_GUARANTEES[0].en,
        STUDENT_PLATFORM_GUARANTEES[1].en,
        TEACHER_OFF_PLATFORM_RULE.en,
        'Refunds and bans are executed through admin review after a report or operational verification; continued use of the platform means you accept these rules.',
      ],
    },
    {
      h: '10. Changes to this policy',
      body: [
        'We may update this page from time to time. The last-updated date appears at the bottom. Continued use of the app after changes means you have reviewed the updated policy.',
      ],
    },
    {
      h: '11. Contact',
      body: [
        `Privacy questions: ${CONTACT_EMAIL}`,
        `Arabic version: ${PRIVACY_URL_AR}`,
        `English version: ${PRIVACY_URL_EN}`,
      ],
    },
  ];
}

export function PrivacyPolicyPage() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();

  // Canonical language URLs — redirect bare /privacy to Arabic
  useEffect(() => {
    if (path === '/privacy' || path === '/privacy-policy') {
      const embed = isEmbedMode() ? '?embed=1' : '';
      window.history.replaceState({}, '', `/privacy/ar${embed}`);
    }
  }, [path]);

  const lang = resolvePrivacyLang(window.location.pathname);
  const isAr = lang === 'ar';
  const embed = isEmbedMode();
  const sections = useMemo(() => sectionsFor(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.title = isAr
      ? `سياسة الخصوصية — ${APP_NAME_AR}`
      : `Privacy Policy — ${APP_NAME_EN}`;
  }, [lang, isAr]);

  return (
    <div className={`privacy-page${embed ? ' privacy-embed' : ''}`} dir={isAr ? 'rtl' : 'ltr'} lang={lang}>
      <header className="privacy-top">
        <div className="privacy-brand">
          <img src="/logo.jpg" alt={APP_NAME_AR} className="privacy-logo" />
          <div>
            <p className="privacy-kicker">{isAr ? 'مستند قانوني' : 'Legal'}</p>
            <h1>{isAr ? `سياسة الخصوصية` : `Privacy Policy`}</h1>
          </div>
        </div>
      </header>

      <main className="privacy-content">
        <p className="privacy-lead">
          {isAr
            ? 'توضح هذه السياسة كيف تجمع منصة يلا حصة البيانات الشخصية وتستخدمها وتحميها في تطبيق الموبايل ولوحة الإدارة.'
            : 'This policy explains how YallaHesa collects, uses, and protects personal data in the mobile app and admin console.'}
        </p>

        <div className="privacy-chips" aria-hidden>
          <span className="privacy-chip">{isAr ? 'تطبيق الموبايل' : 'Mobile app'}</span>
          <span className="privacy-chip">Android · iOS</span>
          <span className="privacy-chip">{isAr ? 'إشعارات' : 'Notifications'}</span>
          <span className="privacy-chip">{isAr ? 'صور الملف' : 'Profile photos'}</span>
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
          <a href="/refund/ar" className="privacy-home-link">
            {isAr ? 'الاسترجاع' : 'Refunds'}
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
