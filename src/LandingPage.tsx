import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  APP_STORE_BADGE_SRC,
  APP_STORE_URL,
  LANDING_CONTACT_EMAIL,
  LANDING_CONTACT_PHONE,
  LANDING_INTRO_VIDEO_SRC,
  PLAY_STORE_BADGE_SRC,
  PLAY_STORE_URL,
  gradeClassLabel,
  gradeStageLabel,
  landingContactMailtoHref,
  landingContactTelHref,
  landingContactWhatsAppHref,
  preferredMobileStoreUrl,
  studentAuthNotice,
  type LandingGrade,
  type StudentAuthMode,
} from './landingUi';
import {
  LANDING_TEACHERS_TAKE,
  fetchLandingTeachers,
  type LandingTeacherCard,
} from './landingTeachers';
import { LandingStatsSection } from './LandingStatsSection';
import { Aurora } from './components/Aurora';
import { FadeContent } from './components/FadeContent';
import { GlareHover } from './components/GlareHover';
import { GradientText } from './components/GradientText';
import { LiquidChrome } from './components/LiquidChrome';
import { Magnet } from './components/Magnet';
import { ShinyText } from './components/ShinyText';
import { LIQUID_CHROME_COOL, LIQUID_CHROME_METAL } from './liquidChrome';
import {
  LANDING_BENEFITS,
  LANDING_BENEFITS_SECTION,
} from './landingShowcase';
import {
  LANDING_GUARANTEES,
  LANDING_GUARANTEES_SECTION,
} from './platformPolicies';
import './LandingPage.css';

type ChatMsg = { who: string; text: string };

function useInViewOnce<T extends HTMLElement>(threshold = 0.18) {
  const ref = useRef<T | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setLive(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLive(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return { ref, live };
}

function onSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--lp-mx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
  e.currentTarget.style.setProperty('--lp-my', `${((e.clientY - rect.top) / rect.height) * 100}%`);
}

function BenefitIcon({ kind }: { kind: (typeof LANDING_BENEFITS)[number]['icon'] }) {
  if (kind === 'live') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden focusable="false">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M10 8.5v7l6-3.5-6-3.5z" fill="currentColor" />
      </svg>
    );
  }
  if (kind === 'ask') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden focusable="false">
        <path
          d="M7 18h-.5A4.5 4.5 0 0 1 2 13.5v-3A6.5 6.5 0 0 1 8.5 4h7A6.5 6.5 0 0 1 22 10.5v.5A6.5 6.5 0 0 1 15.5 17H12l-5 3v-2z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="9" cy="11" r="1" fill="currentColor" />
        <circle cx="12" cy="11" r="1" fill="currentColor" />
        <circle cx="15" cy="11" r="1" fill="currentColor" />
      </svg>
    );
  }
  if (kind === 'teachers') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden focusable="false">
        <path
          d="M12 3l9 4.5-9 4.5L3 7.5 12 3z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M5.5 10.5V15c0 2.2 3 4 6.5 4s6.5-1.8 6.5-4v-4.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }
  if (kind === 'stages') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden focusable="false">
        <path d="M4 18h16M6 14h12M8 10h8M10 6h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'mobile') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden focusable="false">
        <rect x="7" y="3" width="10" height="18" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M10 18.5h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden focusable="false">
      <path
        d="M12 3.5l1.8 4.7 5 .3-3.9 3.2 1.3 4.8L12 14.2 7.8 16.5l1.3-4.8L5.2 8.5l5-.3L12 3.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ContactIcon({ kind }: { kind: 'phone' | 'email' }) {
  if (kind === 'email') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden focusable="false">
        <rect x="3.5" y="5.5" width="17" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M4.5 7.5 12 13l7.5-5.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden focusable="false">
      <path
        d="M7.5 3.8h3.2l1.1 3.2-1.8 1.1a11.5 11.5 0 0 0 5.9 5.9l1.1-1.8 3.2 1.1v3.2c0 .8-.7 1.5-1.5 1.5C10.8 18 6 13.2 6 5.3c0-.8.7-1.5 1.5-1.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const INITIAL_CHAT: ChatMsg[] = [
  { who: 'سارة', text: 'ممكن إعادة الخطوة الأخيرة؟' },
  { who: 'أ. أحمد', text: 'أكيد — نعيد قانون كيرشوف خطوة بخطوة.' },
];

function StoreBadgeLinks({ className = 'lp-store-badges' }: { className?: string }) {
  return (
    <div className={className} dir="ltr">
      <a
        className="lp-store-badge"
        href={APP_STORE_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Download on the App Store"
      >
        <img src={APP_STORE_BADGE_SRC} alt="Download on the App Store" width={188} height={64} />
      </a>
      <a
        className="lp-store-badge"
        href={PLAY_STORE_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Get it on Google Play"
      >
        <img src={PLAY_STORE_BADGE_SRC} alt="Get it on Google Play" width={188} height={64} />
      </a>
    </div>
  );
}

export function LandingPage() {
  const titleId = useId();
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authMode, setAuthMode] = useState<StudentAuthMode | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [grade, setGrade] = useState<LandingGrade>('ثانوي');
  const [chat, setChat] = useState<ChatMsg[]>(INITIAL_CHAT);
  const [authNotice, setAuthNotice] = useState('');
  const [teachers, setTeachers] = useState<LandingTeacherCard[]>([]);
  const [teachersStatus, setTeachersStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');

  const overlayOpen = Boolean(authMode || demoOpen || downloadOpen || mobileOpen);

  const closeDemo = () => {
    const el = introVideoRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setDemoOpen(false);
  };

  const openDownload = () => {
    setAuthMode(null);
    closeDemo();
    setMobileOpen(false);
    setDownloadOpen(true);
  };

  const closeDownload = () => setDownloadOpen(false);

  const openDemo = () => {
    setDownloadOpen(false);
    setAuthMode(null);
    setMobileOpen(false);
    setDemoOpen(true);
  };

  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    document.title = 'يلا حصة | دروس مباشرة تفاعلية للطلاب';
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    let cancelled = false;
    setTeachersStatus('loading');
    fetchLandingTeachers({ take: LANDING_TEACHERS_TAKE, signal: ac.signal })
      .then((rows) => {
        if (cancelled) return;
        setTeachers(rows);
        setTeachersStatus(rows.length ? 'ready' : 'empty');
      })
      .catch(() => {
        if (cancelled || ac.signal.aborted) return;
        setTeachers([]);
        setTeachersStatus('error');
      });
    return () => {
      cancelled = true;
      ac.abort();
    };
  }, []);

  useEffect(() => {
    if (!overlayOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAuthMode(null);
      closeDemo();
      closeDownload();
      setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [overlayOpen]);

  const benefitsInView = useInViewOnce<HTMLElement>(0.16);

  const howSteps = useMemo(
    () => [
      {
        step: '01',
        title: 'اختر مرحلتك',
        desc: 'ابتدائي أو إعدادي أو ثانوي — المنصة ترتّب لك المسار المناسب.',
      },
      {
        step: '02',
        title: 'اختر معلمك',
        desc: 'تصفّح المعلمين المعتمدين حسب المادة والتقييم من التطبيق.',
      },
      {
        step: '03',
        title: 'احضر مباشرة',
        desc: 'انضم للحصص الحية، ارفع يدك، واسأل أثناء الشرح بدون انتظار.',
      },
      {
        step: '04',
        title: 'تابع وتفوّق',
        desc: 'راجع، تدرّب، واستمر عبر تطبيق الموبايل في أي وقت.',
      },
    ],
    []
  );

  const testimonials = useMemo(
    () => [
      {
        name: 'يوسف — ثالثة ثانوي',
        text: 'الحصة المباشرة فرقت معايا: بقدر أسأل في نفس اللحظة وأفهم المسألة صح.',
      },
      {
        name: 'سارة — ثانية إعدادي',
        text: 'التطبيق سهل، والمعلمون واضحين. بقيت أذاكر وأنظم وقتي أحسن.',
      },
      {
        name: 'مريم — ولي أمر',
        text: 'شايفة متابعة أفضل لابنتي، والحصص منظمة ومناسبة لمرحلتها.',
      },
    ],
    []
  );

  const liveClasses = useMemo(
    () => [
      { subject: 'الفيزياء', title: 'مراجعة قوانين كيرشوف', teacher: 'أ. أحمد صابر' },
      { subject: 'الرياضيات', title: 'تفاضل — تطبيقات عملية', teacher: 'أ. منى كمال' },
      { subject: 'الإنجليزية', title: 'Essay Writing Structure', teacher: 'Ms. Nour' },
    ],
    []
  );

  const openAuth = (mode: StudentAuthMode) => {
    setAuthMode(mode);
    setAuthNotice('');
    setMobileOpen(false);
    closeDemo();
    closeDownload();
  };

  const submitStudentAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authMode) return;
    setAuthNotice(studentAuthNotice(authMode));
  };

  const raiseHand = () => {
    setChat((prev) => {
      if (prev.some((m) => m.who === 'أنت')) return prev;
      return [...prev, { who: 'أنت', text: 'رفعت يدي — ممكن أسأل عن المثال؟' }];
    });
  };

  const closeMobile = () => setMobileOpen(false);
  const contactWhatsAppHref = landingContactWhatsAppHref();

  return (
    <div className="lp-root">
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <a href="/" className="lp-brand" aria-label="يلا حصة — الصفحة الرئيسية">
            <img src="/logo.jpg" alt="" className="lp-brand-mark" />
            <span className="lp-brand-text">
              <span className="lp-brand-title">يلا حصة</span>
            </span>
          </a>

          <nav className="lp-nav-links" aria-label="أقسام الصفحة">
            <a href="#how">كيف نعمل</a>
            <a href="#benefits">المميزات</a>
            <a href="#guarantees">الضمانات</a>
            <a href="#teachers">المعلمون</a>
            <a href="#contact">تواصل معنا</a>
            <a
              href="#app-download"
              onClick={(e) => {
                e.preventDefault();
                openDownload();
              }}
            >
              التطبيق
            </a>
          </nav>

          <div className="lp-nav-actions">
            <button
              type="button"
              className="lp-icon-btn lp-menu-toggle"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="lp-mobile-menu"
              aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            >
              <span className={mobileOpen ? 'lp-burger lp-burger-open' : 'lp-burger'} />
            </button>
          </div>
        </div>

        <div id="lp-mobile-menu" className={`lp-mobile-menu${mobileOpen ? ' lp-open' : ''}`}>
          <a href="#how" onClick={closeMobile}>
            كيف نعمل
          </a>
          <a href="#benefits" onClick={closeMobile}>
            المميزات
          </a>
          <a href="#guarantees" onClick={closeMobile}>
            الضمانات
          </a>
          <a href="#teachers" onClick={closeMobile}>
            المعلمون
          </a>
          <a href="#voices" onClick={closeMobile}>
            آراء الطلاب
          </a>
          <a href="#contact" onClick={closeMobile}>
            تواصل معنا
          </a>
          <a
            href="#app-download"
            onClick={(e) => {
              e.preventDefault();
              closeMobile();
              openDownload();
            }}
          >
            تحميل التطبيق
          </a>
        </div>
      </header>

      <main>
        <section id="home" className="lp-hero">
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="lp-kicker">
                <ShinyText text="يلا حصة" color="#0B4BB8" shineColor="#F0F5FB" speed={2.6} />
              </p>
              <h1>
                دروس مباشرة واضحة
                <span className="lp-hero-line">
                  <GradientText colors={['#0B4BB8', '#1A6FE5', '#0C9B84']} animationSpeed={7}>
                    مع معلمين تثق بهم
                  </GradientText>
                </span>
              </h1>
              <p className="lp-hero-lead">
                احضر حصصك التفاعلية، اسأل أثناء الشرح، وتابع مستواك من تطبيق الموبايل
              </p>

              <div className="lp-grade" role="group" aria-label="اختر المرحلة الدراسية">
                <span className="lp-grade-label">مرحلتك</span>
                <div className="lp-grade-grid">
                  {(['ابتدائي', 'إعدادي', 'ثانوي'] as LandingGrade[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`lp-grade-btn${grade === g ? ' lp-selected' : ''}`}
                      aria-pressed={grade === g}
                      onClick={() => setGrade(g)}
                    >
                      {gradeStageLabel(g)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lp-cta-row">
                <Magnet padding={48} magnetStrength={3.5} wrapperClassName="lp-magnet">
                  <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={openDownload}>
                    حمّل التطبيق
                  </button>
                </Magnet>
                <button type="button" className="lp-btn lp-btn-ghost lp-btn-lg" onClick={openDemo}>
                  شاهد كيف تعمل المنصة
                </button>
              </div>
            </div>

            <div className="lp-preview" aria-label="معاينة حصة مباشرة">
              <div className="lp-preview-frame">
                <div className="lp-stream">
                  <img
                    src="https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=900&q=80"
                    alt=""
                  />
                  <div className="lp-stream-fade" />
                  <span className="lp-live">مباشر الآن</span>
                  <button type="button" className="lp-play" onClick={openDemo} aria-label="تشغيل المعاينة">
                    تشغيل
                  </button>
                  <div className="lp-stream-caption">
                    <span>
                      الفيزياء · {gradeClassLabel(grade)}
                    </span>
                    <strong>مراجعة قوانين كيرشوف</strong>
                  </div>
                </div>

                <div className="lp-chat">
                  <div className="lp-chat-head">
                    <div className="lp-chat-teacher">
                      <span className="lp-avatar" aria-hidden>
                        أ
                      </span>
                      <div>
                        <strong>أ. أحمد صابر</strong>
                        <span>خبير فيزياء</span>
                      </div>
                    </div>
                    <button type="button" className="lp-raise" onClick={raiseHand}>
                      ارفع يدك
                    </button>
                  </div>
                  <div className="lp-chat-box" aria-live="polite">
                    {chat.map((m, i) => (
                      <p key={`${m.who}-${i}`} className="lp-bubble">
                        <strong>{m.who}</strong>
                        {m.text}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <LandingStatsSection />

        <section id="how" className="lp-section lp-section-soft lp-section-pro lp-aurora-stage">
          <Aurora colorStops={['#0B4BB8', '#3D8EF0', '#0C9B84']} amplitude={0.85} blend={0.6} speed={0.7} />
          <div className="lp-container">
            <FadeContent>
              <header className="lp-section-head lp-showcase-head">
                <p className="lp-showcase-kicker">البداية</p>
                <h2>كيف تعمل يلا حصة؟</h2>
                <p>أربع خطوات واضحة — من اختيار المرحلة إلى التفوق مع معلمك.</p>
              </header>
            </FadeContent>
            <ol className="lp-steps">
              {howSteps.map((s, i) => (
                <li key={s.step} className="lp-step lp-step-pro">
                  <FadeContent delayMs={i * 80} durationMs={650}>
                    <GlareHover
                      className="lp-glare-fill"
                      borderRadius="1.15rem"
                      glareColor="#A8C4E8"
                      glareOpacity={0.55}
                    >
                      <div className="lp-step-inner">
                        <span className="lp-step-num" aria-hidden>
                          {s.step}
                        </span>
                        <h3>{s.title}</h3>
                        <p>{s.desc}</p>
                      </div>
                    </GlareHover>
                  </FadeContent>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="live-classes" className="lp-section">
          <div className="lp-container">
            <header className="lp-section-head">
              <h2>حصص مباشرة</h2>
              <p>
                نماذج لحصص تناسب المرحلة {gradeStageLabel(grade)} — انضم عبر تطبيق يلا حصة من المتجر.
              </p>
            </header>
            <div className="lp-list">
              {liveClasses.map((c) => (
                <article key={c.title} className="lp-row">
                  <div className="lp-row-copy">
                    <span className="lp-row-meta">مباشر · {c.subject}</span>
                    <h3>{c.title}</h3>
                    <p>{c.teacher}</p>
                  </div>
                  <button type="button" className="lp-btn lp-btn-primary lp-row-cta" onClick={openDownload}>
                    تحميل
                  </button>
                </article>
              ))}
            </div>
            <p className="lp-teachers-footnote">
              حمّل التطبيق من{' '}
              <button type="button" className="lp-text-link" onClick={openDownload}>
                App Store أو Google Play
              </button>
              .
            </p>
          </div>
        </section>

        <section
          id="benefits"
          ref={benefitsInView.ref}
          className={`lp-section lp-showcase lp-showcase-benefits lp-chrome-stage${benefitsInView.live ? ' lp-showcase-live' : ''}`}
        >
          <div className="lp-chrome-bg" aria-hidden>
            <LiquidChrome
              baseColor={[...LIQUID_CHROME_METAL]}
              speed={0.22}
              amplitude={0.42}
              frequencyX={3}
              frequencyY={2.2}
              interactive
            />
          </div>
          <div className="lp-container lp-chrome-content">
            <header className="lp-section-head lp-showcase-head lp-on-chrome">
              <p className="lp-showcase-kicker">{LANDING_BENEFITS_SECTION.kicker}</p>
              <h2>{LANDING_BENEFITS_SECTION.title}</h2>
              <p>{LANDING_BENEFITS_SECTION.lead}</p>
            </header>
            <div className="lp-tiles lp-tiles-benefits">
              {LANDING_BENEFITS.map((b, i) => (
                <GlareHover
                  key={b.title}
                  className="lp-glare-fill"
                  borderRadius="1.25rem"
                  glareColor="#ffffff"
                  glareOpacity={0.5}
                >
                  <article
                    className={`lp-tile lp-benefit-card lp-benefit-${b.tone}`}
                    style={{ ['--lp-stagger' as string]: String(i) }}
                    onMouseMove={onSpotlightMove}
                  >
                    <span className="lp-benefit-shine" aria-hidden />
                    <span className="lp-benefit-glow" aria-hidden />
                    <div className="lp-benefit-top">
                      <span className="lp-benefit-icon" aria-hidden>
                        <BenefitIcon kind={b.icon} />
                      </span>
                      <span className="lp-benefit-index" aria-hidden>
                        {b.index}
                      </span>
                    </div>
                    <h3>{b.title}</h3>
                    <p>{b.desc}</p>
                  </article>
                </GlareHover>
              ))}
            </div>
          </div>
        </section>

        <section id="guarantees" className="lp-section lp-section-soft lp-guarantees">
          <div className="lp-container">
            <FadeContent>
              <header className="lp-section-head lp-showcase-head">
                <p className="lp-showcase-kicker">{LANDING_GUARANTEES_SECTION.kicker}</p>
                <h2>{LANDING_GUARANTEES_SECTION.title}</h2>
                <p>{LANDING_GUARANTEES_SECTION.lead}</p>
              </header>
            </FadeContent>
            <div className="lp-tiles lp-tiles-guarantees">
              {LANDING_GUARANTEES.map((g, i) => (
                <FadeContent key={g.title} delayMs={i * 80} durationMs={650}>
                  <GlareHover className="lp-glare-fill" borderRadius="1.15rem" glareColor="#DCE8F6" glareOpacity={0.4}>
                    <article className={`lp-tile lp-guarantee-card lp-benefit-${g.tone}`}>
                      <div className="lp-benefit-top">
                        <span className="lp-benefit-index" aria-hidden>
                          {g.index}
                        </span>
                      </div>
                      <h3>{g.title}</h3>
                      <p>{g.desc}</p>
                    </article>
                  </GlareHover>
                </FadeContent>
              ))}
            </div>
            <p className="lp-teachers-footnote">
              التفاصيل الكاملة في{' '}
              <a href="/privacy/ar" className="lp-text-link">
                سياسة الخصوصية وقواعد المنصة
              </a>
              .
            </p>
          </div>
        </section>

        <section id="teachers" className="lp-section lp-section-soft">
          <div className="lp-container">
            <FadeContent>
              <header className="lp-section-head">
                <h2>المعلمون</h2>
                <p>نفس المعلمون المعتمدون والمتاحون في تطبيق يلا حصة.</p>
              </header>
            </FadeContent>

            {teachersStatus === 'loading' && (
              <div className="lp-teachers-state" role="status">
                جاري تحميل المعلمين…
              </div>
            )}

            {teachersStatus === 'error' && (
              <div className="lp-teachers-state" role="alert">
                تعذر تحميل قائمة المعلمين الآن. جرّب لاحقاً أو من التطبيق.
              </div>
            )}

            {teachersStatus === 'empty' && (
              <div className="lp-teachers-state">لا يوجد معلمون متاحون للعرض حالياً.</div>
            )}

            {teachersStatus === 'ready' && (
              <div className="lp-tiles lp-tiles-teachers">
                {teachers.map((t, i) => (
                  <FadeContent key={t.id} delayMs={i * 70} durationMs={600}>
                    <GlareHover
                      className="lp-glare-fill"
                      borderRadius="1.15rem"
                      glareColor="#DCE8F6"
                      glareOpacity={0.45}
                    >
                      <article className="lp-tile lp-tile-center lp-teacher-card">
                        {t.avatarUrl ? (
                          <img src={t.avatarUrl} alt="" className="lp-avatar lp-avatar-lg lp-avatar-img" loading="lazy" />
                        ) : (
                          <span className="lp-avatar lp-avatar-lg" aria-hidden>
                            {t.initials}
                          </span>
                        )}
                        <h3>{t.fullName}</h3>
                        <p>{t.subjectLabel}</p>
                        <div className="lp-teacher-meta">
                          <span className="lp-teacher-rating">
                            {t.rating > 0 ? t.rating.toFixed(1) : '—'}
                          </span>
                          {t.reviewsCount > 0 && (
                            <span className="lp-teacher-reviews">({t.reviewsCount} تقييم)</span>
                          )}
                          {t.badge ? <span className="lp-teacher-badge">{t.badge}</span> : null}
                        </div>
                        {t.priceLabel ? (
                          <p className="lp-teacher-price">{t.priceLabel}</p>
                        ) : null}
                      </article>
                    </GlareHover>
                  </FadeContent>
                ))}
              </div>
            )}

            <p className="lp-teachers-footnote">
              التصفح الكامل والحجز من{' '}
              <button type="button" className="lp-text-link" onClick={openDownload}>
                تطبيق الموبايل
              </button>
              .
            </p>
          </div>
        </section>

        <section id="voices" className="lp-section">
          <div className="lp-container">
            <FadeContent>
              <header className="lp-section-head">
                <h2>آراء من المنصة</h2>
                <p>تجارب حقيقية بأسلوب الطلاب وأولياء الأمور.</p>
              </header>
            </FadeContent>
            <div className="lp-tiles lp-tiles-voices">
              {testimonials.map((t, i) => (
                <FadeContent key={t.name} delayMs={i * 90} durationMs={650}>
                  <GlareHover className="lp-glare-fill" borderRadius="1.15rem" glareColor="#ffffff" glareOpacity={0.4}>
                    <blockquote className="lp-quote">
                      <p>“{t.text}”</p>
                      <footer>{t.name}</footer>
                    </blockquote>
                  </GlareHover>
                </FadeContent>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="lp-section lp-section-soft">
          <div className="lp-container">
            <FadeContent>
              <header className="lp-section-head">
                <h2>تواصل معنا</h2>
                <p>للاستفسار والدعم — عبر الهاتف أو واتساب أو البريد الإلكتروني.</p>
              </header>
            </FadeContent>
            <div className="lp-tiles lp-tiles-contact">
              <FadeContent delayMs={40} durationMs={600}>
                <GlareHover className="lp-glare-fill" borderRadius="1.15rem" glareColor="#DCE8F6" glareOpacity={0.4}>
                  <article className="lp-tile lp-contact-card">
                    <span className="lp-contact-icon" aria-hidden>
                      <ContactIcon kind="phone" />
                    </span>
                    <h3>الهاتف وواتساب</h3>
                    <p className="lp-contact-value" dir="ltr">
                      {LANDING_CONTACT_PHONE}
                    </p>
                    <div className="lp-contact-actions">
                      <a className="lp-btn lp-btn-sm lp-btn-primary" href={landingContactTelHref()}>
                        اتصال
                      </a>
                      {contactWhatsAppHref ? (
                        <a
                          className="lp-btn lp-btn-sm lp-btn-ghost"
                          href={contactWhatsAppHref}
                          target="_blank"
                          rel="noreferrer"
                        >
                          واتساب
                        </a>
                      ) : null}
                    </div>
                  </article>
                </GlareHover>
              </FadeContent>
              <FadeContent delayMs={110} durationMs={600}>
                <GlareHover className="lp-glare-fill" borderRadius="1.15rem" glareColor="#DCE8F6" glareOpacity={0.4}>
                  <article className="lp-tile lp-contact-card">
                    <span className="lp-contact-icon" aria-hidden>
                      <ContactIcon kind="email" />
                    </span>
                    <h3>البريد الإلكتروني</h3>
                    <p className="lp-contact-value" dir="ltr">
                      {LANDING_CONTACT_EMAIL}
                    </p>
                    <div className="lp-contact-actions">
                      <a className="lp-btn lp-btn-sm lp-btn-primary" href={landingContactMailtoHref()}>
                        أرسل رسالة
                      </a>
                    </div>
                  </article>
                </GlareHover>
              </FadeContent>
            </div>
          </div>
        </section>

        <section id="app-download" className="lp-section lp-chrome-stage lp-chrome-cta">
          <div className="lp-chrome-bg" aria-hidden>
            <LiquidChrome
              baseColor={[...LIQUID_CHROME_COOL]}
              speed={0.2}
              amplitude={0.38}
              frequencyX={2.8}
              frequencyY={2}
              interactive
            />
          </div>
          <div className="lp-container lp-chrome-content">
            <div className="lp-app lp-app-on-chrome">
              <div>
                <p className="lp-showcase-kicker lp-kicker-on-chrome">التطبيق</p>
                <h2>التعلم من موبايلك</h2>
                <p>الحصص، الأسئلة، والاشتراكات في تطبيق واحد للطلاب والمعلمين.</p>
              </div>
              <div className="lp-app-actions">
                <StoreBadgeLinks className="lp-store-badges lp-store-badges-on-dark" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">
            <strong>يلا حصة</strong>
            <p>دروس مباشرة تربط الطلاب بنخبة المعلمين.</p>
          </div>
          <div className="lp-footer-links">
            <a href="#how">كيف نعمل</a>
            <a href="#benefits">المميزات</a>
            <a href="#guarantees">الضمانات</a>
            <a href="#teachers">المعلمون</a>
            <a href="#contact">تواصل معنا</a>
            <button type="button" className="lp-text-link lp-footer-download" onClick={openDownload}>
              التطبيق
            </button>
            <a href="/privacy/ar">الخصوصية</a>
            <a href="/refund/ar">الاسترجاع</a>
            <a href="/delete-account">حذف الحساب</a>
          </div>
          <p className="lp-footer-copy">© {new Date().getFullYear()} YallaHesa</p>
        </div>
      </footer>

      {demoOpen && (
        <div
          className="lp-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${titleId}-demo`}
          onClick={closeDemo}
        >
          <div className="lp-modal lp-modal-wide" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lp-modal-close" onClick={closeDemo} aria-label="إغلاق">
              إغلاق
            </button>
            <h3 id={`${titleId}-demo`}>كيف تعمل يلا حصة</h3>
            <div className="lp-video-frame">
              <video
                ref={introVideoRef}
                className="lp-video"
                controls
                playsInline
                preload="metadata"
                controlsList="nodownload"
              >
                <source src={LANDING_INTRO_VIDEO_SRC} type="video/mp4" />
                متصفحك لا يدعم تشغيل الفيديو.
              </video>
            </div>
            <p className="lp-modal-note">حمّل التطبيق من المتجر وابدأ حصصك المباشرة.</p>
            <StoreBadgeLinks />
          </div>
        </div>
      )}

      {downloadOpen && (
        <div
          className="lp-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${titleId}-download`}
          onClick={closeDownload}
        >
          <div className="lp-modal lp-download-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lp-modal-close" onClick={closeDownload} aria-label="إغلاق">
              إغلاق
            </button>
            <h3 id={`${titleId}-download`}>حمّل تطبيق يلا حصة</h3>
            <p className="lp-modal-note">اختر المتجر المناسب لجهازك للانضمام للحصص المباشرة.</p>
            <StoreBadgeLinks className="lp-store-badges lp-download-actions" />
            <a
              className="lp-download-preferred"
              href={typeof navigator !== 'undefined' ? preferredMobileStoreUrl(navigator.userAgent) : PLAY_STORE_URL}
              target="_blank"
              rel="noreferrer"
            >
              فتح المتجر المقترح لجهازك
            </a>
          </div>
        </div>
      )}

      {authMode && (
        <div
          className="lp-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${titleId}-auth`}
          onClick={() => setAuthMode(null)}
        >
          <div className="lp-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lp-modal-close" onClick={() => setAuthMode(null)} aria-label="إغلاق">
              إغلاق
            </button>
            <h3 id={`${titleId}-auth`}>{authMode === 'login' ? 'دخول الطالب' : 'ابدأ مجاناً'}</h3>
            <p className="lp-modal-note">
              حسابات الطلاب والمعلمين متاحة من تطبيق الموبايل.
            </p>
            <form onSubmit={submitStudentAuth}>
              <div className="lp-field">
                <label htmlFor="lp-email">البريد الإلكتروني</label>
                <input id="lp-email" type="email" dir="ltr" autoComplete="email" required placeholder="student@email.com" />
              </div>
              <div className="lp-field">
                <label htmlFor="lp-pass">كلمة المرور</label>
                <input
                  id="lp-pass"
                  type="password"
                  dir="ltr"
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  required
                  placeholder="••••••••"
                />
              </div>
              {authNotice && <p className="lp-notice">{authNotice}</p>}
              <button type="submit" className="lp-btn lp-btn-primary lp-btn-block">
                {authMode === 'login' ? 'متابعة' : 'متابعة التسجيل'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
