import { useEffect, useMemo } from 'react';

type TermsLang = 'ar' | 'en';
type Section = { h: string; body: string[] };

const UPDATED = '2026-10-15';
const CONTACT_EMAIL = 'ahmexhemdan@gmail.com';
const APP_NAME_AR = 'يلا حصة';
const APP_NAME_EN = 'YallaHesa';

export function isTermsPath(pathname = window.location.pathname): boolean {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  return p === '/terms' || p === '/terms-of-service' || p === '/terms/ar' || p === '/terms/en';
}

export function resolveTermsLang(pathname = window.location.pathname): TermsLang {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  return p.endsWith('/en') ? 'en' : 'ar';
}

function isEmbedMode(): boolean {
  return new URLSearchParams(window.location.search).get('embed') === '1';
}

function sectionsFor(lang: TermsLang): Section[] {
  if (lang === 'ar') {
    return [
      { h: '1. قبول الشروط', body: ['باستخدام يلا حصة أو إنشاء حساب، فإنك توافق على هذه الشروط وسياسة الخصوصية وسياسة الاسترجاع.'] },
      { h: '2. الحسابات', body: ['يجب تقديم بيانات صحيحة وحماية بيانات الدخول.', 'لا يجوز انتحال شخصية الغير أو مشاركة الحساب أو استخدامه في نشاط غير قانوني.', 'حسابات المعلمين ومحتواها تخضع لمراجعة الإدارة قبل النشر.'] },
      { h: '3. الخدمة التعليمية', body: ['تربط المنصة الطلاب بالمعلمين وتدير الباقات والحصص والملازم.', 'المعلم مسؤول عن دقة ملفه ومحتواه ومواعيده وروابط الحصص.', 'قد تعتمد الحصص على خدمات خارجية مثل Zoom وتخضع أيضاً لشروط تلك الخدمات.'] },
      { h: '4. الدفع', body: ['تتم جميع المدفوعات داخل المنصة، بما في ذلك باقات الحصص والملازم الرقمية والظهور المميز، عبر صفحة كاشير الآمنة.', 'لا تُعد رسالة الجهاز أو المتصفح وحدها دليلاً نهائياً على الدفع؛ يعتمد التفعيل على تحقق خادم يلا حصة من كاشير.', 'الظهور المميز للمعلم سعره 100 جنيه مصري لمدة 30 يوماً لكل عملية شراء، وليس تجديداً تلقائياً ما لم يظهر ذلك صراحة قبل الدفع.'] },
      { h: '5. الإلغاء والاسترجاع', body: ['تخضع طلبات الإلغاء والاسترجاع لسياسة الاسترجاع المنشورة، وحالة الحصص أو المحتوى، والمراجعة التشغيلية.', 'لا تُسترجع الحصص المستهلكة عادة، وقد تُحفظ السجلات المالية اللازمة للتسوية أو الالتزام القانوني.'] },
      { h: '6. السلوك المحظور', body: ['يُمنع الاحتيال، إساءة استخدام الدفع أو الاسترجاع، نشر محتوى ضار، أو محاولة تجاوز أمن المنصة.', 'يُمنع على المعلم تحويل تعامل نشأ عبر المنصة إلى اتفاق خارجها بالمخالفة لقواعد المنصة.'] },
      { h: '7. التعليق والحذف', body: ['يمكن تعليق أو إنهاء الحساب عند مخالفة الشروط أو لحماية المستخدمين والمنصة.', 'يمكن للمستخدم حذف حسابه من داخل التطبيق؛ وقد نحتفظ بسجلات محدودة عندما يلزم ذلك للتسوية أو القانون.'] },
      { h: '8. التغييرات والتواصل', body: [`قد نحدّث هذه الشروط، وسيظهر تاريخ آخر تحديث في الصفحة. للاستفسار: ${CONTACT_EMAIL}`] },
    ];
  }
  return [
    { h: '1. Accepting these terms', body: ['By using YallaHesa or creating an account, you agree to these terms, the Privacy Policy, and the Refund Policy.'] },
    { h: '2. Accounts', body: ['Provide accurate information and protect your login credentials.', 'Do not impersonate others, share accounts, or use the service unlawfully.', 'Teacher accounts and content are reviewed by admin before publication.'] },
    { h: '3. Education service', body: ['The platform connects students and teachers and manages lesson packs, sessions, and books.', 'Teachers are responsible for the accuracy of their profiles, content, schedules, and lesson links.', 'Sessions may use third-party services such as Zoom and are also subject to those services’ terms.'] },
    { h: '4. Payments', body: ['All platform payments, including lesson packs, digital books, and teacher featured placement, use Kashier secure checkout.', 'A device or browser message is not final proof of payment; activation depends on YallaHesa server verification with Kashier.', 'Teacher featured placement costs EGP 100 for 30 days per purchase. It does not auto-renew unless clearly stated before payment.'] },
    { h: '5. Cancellation and refunds', body: ['Cancellation and refund requests follow the published Refund Policy, session or content status, and operational review.', 'Consumed sessions are generally non-refundable, and limited financial records may be retained for settlement or legal duties.'] },
    { h: '6. Prohibited conduct', body: ['Fraud, payment or refund abuse, harmful content, and attempts to bypass platform security are prohibited.', 'Teachers must not move a relationship created through the platform off-platform in violation of platform rules.'] },
    { h: '7. Suspension and deletion', body: ['Accounts may be suspended or terminated for violations or to protect users and the platform.', 'Users can delete their account in the app; limited records may remain where required for settlement or law.'] },
    { h: '8. Changes and contact', body: [`We may update these terms and will show the latest update date here. Questions: ${CONTACT_EMAIL}`] },
  ];
}

export function TermsPage() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  useEffect(() => {
    if (path === '/terms' || path === '/terms-of-service') {
      window.history.replaceState({}, '', `/terms/ar${isEmbedMode() ? '?embed=1' : ''}`);
    }
  }, [path]);

  const lang = resolveTermsLang(window.location.pathname);
  const isAr = lang === 'ar';
  const embed = isEmbedMode();
  const sections = useMemo(() => sectionsFor(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.title = isAr ? `شروط الاستخدام — ${APP_NAME_AR}` : `Terms of Service — ${APP_NAME_EN}`;
  }, [isAr, lang]);

  return (
    <div className={`privacy-page${embed ? ' privacy-embed' : ''}`} dir={isAr ? 'rtl' : 'ltr'} lang={lang}>
      <header className="privacy-top"><div className="privacy-brand">
        <img src="/logo.jpg" alt={APP_NAME_AR} className="privacy-logo" />
        <div><p className="privacy-kicker">{isAr ? 'مستند قانوني' : 'Legal'}</p><h1>{isAr ? 'شروط الاستخدام' : 'Terms of Service'}</h1></div>
      </div></header>
      <main className="privacy-content">
        <p className="privacy-lead">{isAr ? 'تنظم هذه الشروط استخدام تطبيق ومنصة يلا حصة.' : 'These terms govern use of the YallaHesa app and platform.'}</p>
        <div className="privacy-chips" aria-hidden><span className="privacy-chip">Android · iOS</span><span className="privacy-chip">Kashier · EGP</span><span className="privacy-chip">{isAr ? 'طلاب ومعلمون' : 'Students & teachers'}</span></div>
        {sections.map((section) => <section key={section.h} className="privacy-section"><h2>{section.h}</h2><ul>{section.body.map((line) => <li key={line}>{line}</li>)}</ul></section>)}
        <p className="privacy-meta privacy-meta-end">{isAr ? `آخر تحديث: ${UPDATED}` : `Last updated: ${UPDATED}`} · {APP_NAME_EN}</p>
      </main>
      {!embed ? <footer className="privacy-foot"><a href="/privacy/ar" className="privacy-home-link">{isAr ? 'الخصوصية' : 'Privacy'}</a><a href="/refund/ar" className="privacy-home-link">{isAr ? 'الاسترجاع' : 'Refunds'}</a><a href="/delete-account" className="privacy-home-link">{isAr ? 'حذف الحساب' : 'Delete account'}</a></footer> : null}
    </div>
  );
}
