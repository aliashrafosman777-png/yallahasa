import { useEffect, useRef, useState } from 'react';
import {
  LANDING_STATS,
  formatLandingStatValue,
  interpolateStat,
  type LandingStatDef,
} from './landingStats';

const DURATION_MS = 1600;

function useCountUp(active: boolean, stat: LandingStatDef, delayMs: number) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }

    let raf = 0;
    let startAt = 0;
    const timeout = window.setTimeout(() => {
      startAt = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startAt) / DURATION_MS);
        setValue(interpolateStat(stat.target, progress, stat.decimals ?? 0));
        if (progress < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      window.clearTimeout(timeout);
      cancelAnimationFrame(raf);
    };
  }, [active, delayMs, stat.decimals, stat.target]);

  return value;
}

function StatCard({
  stat,
  active,
  delayMs,
  icon,
}: {
  stat: LandingStatDef;
  active: boolean;
  delayMs: number;
  icon: string;
}) {
  const value = useCountUp(active, stat, delayMs);
  const display = formatLandingStatValue(stat, value);

  return (
    <li className={`lp-stat-card${active ? ' lp-stat-card-live' : ''}`}>
      <span className="lp-stat-glow" aria-hidden />
      <span className="lp-stat-icon" aria-hidden>
        {icon}
      </span>
      <strong className="lp-stat-value">{display}</strong>
      <span className="lp-stat-label">{stat.label}</span>
    </li>
  );
}

const ICONS: Record<string, string> = {
  students: '👥',
  teachers: '🎓',
  rating: '★',
};

export function LandingStatsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setActive(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setActive(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="stats" className="lp-stats-section" aria-label="أرقام المنصة" ref={sectionRef}>
      <div className="lp-container">
        <ul className="lp-trust">
          {LANDING_STATS.map((stat, index) => (
            <StatCard
              key={stat.kind}
              stat={stat}
              active={active}
              delayMs={index * 140}
              icon={ICONS[stat.kind] || '•'}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
