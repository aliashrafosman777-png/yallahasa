import { useEffect, useMemo } from 'react';

type Lang = 'ar' | 'en';

const UPDATED = '2026-10-04';
const CONTACT_EMAIL = 'ahmexhemdan@gmail.com';
const APP_NAME_AR = 'يلا حصة';
const APP_NAME_EN = 'YallaHesa';
const PACKAGE_ID = 'com.ahmedhemdan.yallahesa';
const ADMIN_URL = 'https://yallahesa-admin.vercel.app';

export const DELETE_ACCOUNT_URL = `${ADMIN_URL}/delete-account`;
export const DELETE_ACCOUNT_URL_AR = `${ADMIN_URL}/delete-account/ar`;
export const DELETE_ACCOUNT_URL_EN = `${ADMIN_URL}/delete-account/en`;

export function isDeleteAccountPath(pathname = window.location.pathname): boolean {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  return (
    p === '/delete-account' ||
    p === '/account-deletion' ||
    p === '/delete-account/ar' ||
    p === '/delete-account/en' ||
    p === '/account-deletion/ar' ||
    p === '/account-deletion/en'
  );
}

function resolveDeleteLang(pathname = window.location.pathname): Lang {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  if (p.endsWith('/en')) return 'en';
  if (p.endsWith('/ar')) return 'ar';
  return 'ar';
}

export function DeleteAccountPage() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();

  useEffect(() => {
    if (path === '/delete-account' || path === '/account-deletion') {
      window.history.replaceState({}, '', '/delete-account/ar');
    }
  }, [path]);

  const lang = resolveDeleteLang(window.location.pathname);
  const isAr = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.title = isAr
      ? `حذف الحساب — ${APP_NAME_AR}`
      : `Delete account — ${APP_NAME_EN}`;
  }, [lang, isAr]);

  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    isAr ? 'طلب حذف حساب — يلا حصة' : 'Account deletion request — YallaHesa'
  )}&body=${encodeURIComponent(
    isAr
      ? 'يرجى حذف حسابي في يلا حصة.\n\nالبريد المسجّل:\nنوع الحساب (طالب/معلّم):\nملاحظات:\n'
      : 'Please delete my YallaHesa account.\n\nRegistered email:\nRole (Student/Teacher):\nAdditional notes:\n'
  )}`;

  const sections = useMemo(() => {
    if (isAr) {
      return [
        {
          h: 'كيف تطلب حذف حسابك',
          body: [
            `أرسل بريدًا إلى ${CONTACT_EMAIL} من نفس البريد المسجّل في التطبيق.`,
            'اكتب في العنوان: طلب حذف حساب — يلا حصة.',
            'اذكر: البريد المسجّل، ونوع الحساب (طالب / معلّم)، وأي ملاحظة قصيرة.',
            'أو اضغط زر «إرسال طلب الحذف» أدناه لفتح رسالة جاهزة.',
          ],
        },
        {
          h: 'ماذا نحذف',
          body: [
            'بيانات الحساب (الاسم، البريد، الهاتف، صورة الملف إن وُجدت).',
            'رمز تسجيل الدخول وجلسات التطبيق المرتبطة بالحساب.',
            'رموز إشعارات الجهاز المرتبطة بالحساب.',
            'محتوى الملف الشخصي للمعلّم (إن وُجد) بعد اكتمال المعالجة.',
          ],
        },
        {
          h: 'ما قد نحتفظ به لفترة محدودة',
          body: [
            'سجلات مالية أو تشغيلية لازمة للامتثال القانوني أو تسوية الاشتراكات/المدفوعات.',
            'نحتفظ بها فقط للمدة اللازمة ثم نحذفها أو نجهّلها حيث أمكن.',
          ],
        },
        {
          h: 'المدة المتوقعة',
          body: [
            'نراجع الطلبات خلال مدة معقولة (عادة خلال 14 يوم عمل)، وقد نطلب تأكيد الهوية عبر البريد المسجّل.',
            `معرّف التطبيق: ${PACKAGE_ID}`,
            `هذه الصفحة: ${DELETE_ACCOUNT_URL}`,
          ],
        },
      ];
    }

    return [
      {
        h: 'How to request account deletion',
        body: [
          `Email ${CONTACT_EMAIL} from the same address registered in the app.`,
          'Subject: Account deletion request — YallaHesa.',
          'Include: registered email, account role (Student / Teacher), and any short note.',
          'Or tap “Send deletion request” below to open a ready email draft.',
        ],
      },
      {
        h: 'What we delete',
        body: [
          'Account data (name, email, phone, profile photo if any).',
          'Login credentials and app sessions tied to the account.',
          'Device push tokens linked to the account.',
          'Teacher profile content (if any) after processing is complete.',
        ],
      },
      {
        h: 'What we may keep for a limited time',
        body: [
          'Financial or operational records required for legal compliance or payment/subscription settlement.',
          'Kept only as long as needed, then deleted or anonymized where possible.',
        ],
      },
      {
        h: 'Expected timing',
        body: [
          'We review requests within a reasonable period (typically within 14 business days) and may verify identity via the registered email.',
          `Android package: ${PACKAGE_ID}`,
          `This page: ${DELETE_ACCOUNT_URL}`,
        ],
      },
    ];
  }, [isAr]);

  return (
    <div className="privacy-page" dir={isAr ? 'rtl' : 'ltr'} lang={lang}>
      <header className="privacy-top">
        <div className="privacy-brand">
          <img src="/logo.jpg" alt={APP_NAME_AR} className="privacy-logo" />
          <div>
            <p className="privacy-kicker">{isAr ? 'مستند قانوني' : 'Legal'}</p>
            <h1>{isAr ? 'حذف الحساب' : 'Delete account'}</h1>
          </div>
        </div>
      </header>

      <main className="privacy-content">
        <p className="privacy-lead">
          {isAr
            ? 'الأفضل: احذف حسابك من داخل التطبيق (الحساب → الإعدادات → حذف الحساب). يُغلق الحساب فوراً بدون موافقة الإدارة، ويمكنك التسجيل من جديد بنفس البريد كحساب جديد. إن تعذّر ذلك، أرسل طلباً عبر البريد أدناه.'
            : 'Preferred: delete your account inside the app (Profile → Settings → Delete account). The account is closed immediately without admin approval, and you can sign up again with the same email as a new account. If that fails, email a request below.'}
        </p>

        <div className="privacy-chips" aria-hidden>
          <span className="privacy-chip">{isAr ? 'طلب عبر البريد' : 'Email request'}</span>
          <span className="privacy-chip">{PACKAGE_ID}</span>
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

        <p style={{ marginTop: 24 }}>
          <a
            href={mailto}
            className="btn"
            style={{ display: 'inline-block', textDecoration: 'none', width: 'auto' }}
          >
            {isAr ? 'إرسال طلب الحذف بالبريد' : 'Send deletion request'}
          </a>
        </p>

        <p className="privacy-meta privacy-meta-end">
          {isAr ? `آخر تحديث: ${UPDATED}` : `Last updated: ${UPDATED}`}
          {' · '}
          {APP_NAME_EN}
        </p>
      </main>

      <footer className="privacy-foot">
        <a href="/privacy/ar" className="privacy-home-link">
          {isAr ? 'سياسة الخصوصية' : 'Privacy policy'}
        </a>
        <a href="/refund/ar" className="privacy-home-link">
          {isAr ? 'سياسة الاسترجاع' : 'Refund policy'}
        </a>
        <a href="/" className="privacy-home-link">
          {isAr ? 'الصفحة الرئيسية' : 'Home'}
        </a>
        <a href="/admin" className="privacy-home-link">
          {isAr ? 'دخول الإدارة' : 'Admin login'}
        </a>
      </footer>
    </div>
  );
}
